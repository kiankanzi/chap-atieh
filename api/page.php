<?php
/* چاپ آتیه — رساندن هر نشانی سایت به صفحه ساخته‌شده Next.js.
   فایل‌های موجود (تصویرها، _next) را خود وب‌سرور می‌دهد؛ هر نشانی دیگری (مثل / یا /products یا
   /product/catalog) با قاعده .htaccess به این فایل می‌رسد و صفحه از پوشه _pages خوانده می‌شود. این‌جا:
   - صفحه درست پیدا می‌شود (صفحه‌های شناسه‌دار یک قالب «_» دارند)؛
   - محتوای سایت و کاربر واردشده درون صفحه گذاشته می‌شود تا صفحه بدون انتظار نمایش داده شود؛
   - عنوان، توضیح و تصویر هر محصول و مقاله برای موتورهای جستجو و پیش‌نمایش پیوندها نوشته می‌شود؛
   - sitemap.xml و robots.txt ساخته می‌شوند. */
declare(strict_types=1);

const ATIEH_API = true;
ini_set('display_errors', '0');
error_reporting(E_ALL);
foreach (['core', 'sms', 'auth', 'files', 'site'] as $lib) require __DIR__ . "/lib/$lib.php";

/* صفحه‌هایی که شناسه در نشانی دارند */
const DYNAMIC_PAGES = ['product', 'articles', 'panel/requests', 'admin/requests', 'admin/products', 'admin/users', 'admin/articles'];
const SITE_NAME = 'چاپ آتیه | چاپ افست و تبلیغات';

$pages = defined('ATIEH_PAGES') ? ATIEH_PAGES : dirname(__DIR__) . '/_pages';
$path = rawurldecode((string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH));
if ($path === '' || $path[0] !== '/' || strpos($path, "\0") !== false || preg_match('~(^|/)\.~', $path)) page_404($pages);
$path = rtrim($path, '/') ?: '/';

if ($path === '/robots.txt') robots();
if ($path === '/sitemap.xml') sitemap();

/* داده‌های جابه‌جایی بین صفحه‌ها (RSC) برای صفحه‌های شناسه‌دار: /product/catalog.txt ← product/_.txt */
if (preg_match('~\.txt$~', $path)) {
    $file = page_file($pages, $path, true);
    if (!$file) page_404($pages, true);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-cache');
    readfile($file);
    exit;
}

$file = page_file($pages, $path);
if (!$file) page_404($pages);
serve($file, $path);

/** فایل صفحه برای یک نشانی؛ شناسه صفحه‌های شناسه‌دار با «_» جایگزین می‌شود */
function page_file(string $pages, string $path, bool $txt = false): ?string
{
    $rel = ltrim($path, '/');
    if (!$txt) $rel = $rel === '' ? 'index.html' : $rel . '.html';
    if (!preg_match('~^[\w\-./$]+$~u', $rel) || strpos($rel, '..') !== false) return null;
    if (is_file("$pages/$rel")) return "$pages/$rel";
    foreach (DYNAMIC_PAGES as $p) {
        $q = preg_quote($p, '~');
        if (preg_match("~^$q/([^/]+?)(\.html|\.txt)?(/.*)?$~", $rel, $m) && $m[1] !== '_') {
            $alt = "$p/_" . ($m[2] ?? '') . ($m[3] ?? '');
            if (is_file("$pages/$alt")) return "$pages/$alt";
        }
    }
    return null;
}

function page_404(string $pages, bool $bare = false): void
{
    http_response_code(404);
    header('Cache-Control: no-store');
    if (!$bare && is_file("$pages/404.html")) { header('Content-Type: text/html; charset=utf-8'); readfile("$pages/404.html"); }
    exit;
}

function base_url(): string
{
    $host = preg_replace('/[^A-Za-z0-9.\-:\[\]]/', '', (string) ($_SERVER['HTTP_HOST'] ?? 'localhost'));
    return (is_https() ? 'https' : 'http') . '://' . $host;
}
function attr(string $s): string { return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function short_text(string $s, int $n): string
{
    $s = trim(preg_replace('/\s+/u', ' ', $s));
    return mb_strlen($s) > $n ? rtrim(mb_substr($s, 0, $n - 1)) . '…' : $s;
}
function abs_url(string $p): string { return preg_match('~^https?://~', $p) ? $p : base_url() . '/' . ltrim($p, '/'); }

/* ── عکس‌های اول صفحه ──
   صفحه محصول و فهرست محصولات تا آماده شدن کامل، اسکلتی با جای خالی عکس (img[data-lcp]) دارند.
   این‌جا عکس‌ها در همان جاها گذاشته می‌شوند تا روی گوشی‌های کند زودتر دیده شوند.
   srcset و sizes همان است که صفحه می‌سازد (lib/format.ts و components/ui.tsx): نسخه‌های «نام-400.webp» و «نام-800.webp» کنار اصل
   (برای assets هنگام ساخت سایت و برای uploads هنگام بارگذاری ساخته می‌شوند؛ image_info در api/lib/files.php). */
/** [src، srcset یا ''] برای یک تصویر سایت؛ برای نشانی بیرونی null */
function image_set(string $img): ?array
{
    if ($img === '' || preg_match('~^(https?:|//|data:)~', $img)) return null;
    $rel = ltrim($img, '/');
    $info = image_info($rel);
    $set = [];
    if ($info && $info[2]) {
        $base = preg_replace('~\.[^./]+$~', '', $rel);
        foreach ($info[2] as $w) $set[] = "/$base-$w.webp {$w}w";
        $set[] = "/$rel {$info[0]}w";
    }
    return ['/' . $rel, implode(', ', $set)];
}

/** عکس‌های جاهای خالی اسکلت این صفحه: [شماره جا => [تصویر، sizes]] */
function lcp_images(string $path, array $site, ?array $me): array
{
    $main = '(max-width: 760px) 100vw, 45vw'; // عکس اصلی صفحه محصول
    $card = '(max-width: 760px) 50vw, 320px'; // کارت محصول (CARD_SIZES)
    if (preg_match('~^/product/([^/]+)$~', $path, $m)) {
        foreach ($site['products'] as $p) {
            if ($p['id'] === $m[1] && ($p['active'] || can($me, 'products')) && !empty($p['images'][0])) return [0 => [$p['images'][0], $main]];
        }
        return [];
    }
    /* فهرست بدون فیلتر و جستجو: چهار محصول اول به همان ترتیب صفحه */
    if ($path === '/products' && !isset($_GET['f']) && !isset($_GET['q'])) {
        $out = [];
        $active = array_values(array_filter($site['products'], fn($p) => $p['active']));
        foreach (array_slice($active, 0, 4) as $i => $p) if (!empty($p['images'][0])) $out[$i] = [$p['images'][0], $card];
        return $out;
    }
    return [];
}

/** گذاشتن عکس‌ها در img[data-lcp] و پیش‌بارگذاری عکس اول */
function fill_lcp(string $html, array $imgs): string
{
    $preload = '';
    foreach ($imgs as $i => [$img, $sizes]) {
        if (!($s = image_set($img))) continue;
        [$src, $set] = $s;
        $at = ' src="' . attr($src) . '"' . ($set ? ' srcset="' . attr($set) . '" sizes="' . attr($sizes) . '"' : '');
        $html = preg_replace_callback('~<img data-lcp="' . (int) $i . '"~', fn($m) => $m[0] . $at, $html, 1);
        if ($preload === '') {
            $preload = '<link rel="preload" as="image" fetchpriority="high" href="' . attr($src) . '"'
                . ($set ? ' imagesrcset="' . attr($set) . '" imagesizes="' . attr($sizes) . '"' : '') . '/>';
        }
    }
    if ($preload !== '') $html = preg_replace_callback('~<meta charSet="utf-8"\s*/?>~i', fn($m) => $m[0] . $preload, $html, 1);
    return $html;
}

/** صفحه با داده‌های همین بازدیدکننده و برچسب‌های جستجو */
function serve(string $file, string $path): void
{
    $html = (string) file_get_contents($file);
    $status = 200;
    $seo = null;
    $data = null;
    try {
        if (configured()) {
            $me = current_user();
            $site = site_data($me);
            $data = ['site' => $site, 'meta' => site_meta(), 'me' => $me ? me_public($me) : null];
            [$seo, $status] = seo_for($path, $site, $me);
            $html = fill_lcp($html, lcp_images($path, $site, $me));
        }
    } catch (Throwable $e) {
        /* بدون داده هم صفحه باز می‌شود و خودش از سرور می‌خواند */
        error_log('[atieh] page: ' . $e->getMessage());
        $data = null;
    }
    $head = '';
    if ($seo) {
        $html = preg_replace('~<title>.*?</title>~s', '<title>' . attr($seo['title']) . '</title>', $html, 1);
        $html = preg_replace('~<meta name="description" content="[^"]*"\s*/?>~', '<meta name="description" content="' . attr($seo['description']) . '"/>', $html, 1);
        $head .= '<link rel="canonical" href="' . attr($seo['url']) . '"/>'
            . '<meta property="og:type" content="' . ($seo['type'] === 'Article' ? 'article' : 'website') . '"/>'
            . '<meta property="og:title" content="' . attr($seo['title']) . '"/>'
            . '<meta property="og:description" content="' . attr($seo['description']) . '"/>'
            . '<meta property="og:url" content="' . attr($seo['url']) . '"/>'
            . '<meta property="og:site_name" content="' . attr(SITE_NAME) . '"/>'
            . ($seo['image'] ? '<meta property="og:image" content="' . attr($seo['image']) . '"/>' : '');
        if ($seo['ld']) $head .= '<script type="application/ld+json">' . json_encode($seo['ld'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) . '</script>';
    }
    if ($data) $head .= '<script id="atieh-data" type="application/json">' . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) . '</script>';
    if ($head !== '') $html = preg_replace('~</head>~', $head . '</head>', $html, 1);

    http_response_code($status);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('X-Frame-Options: SAMEORIGIN');
    echo $html;
    exit;
}

/** برچسب‌های جستجو برای صفحه محصول و مقاله؛ برای شناسه ناموجود وضعیت 404 */
function seo_for(string $path, array $site, ?array $me): array
{
    if (preg_match('~^/product/([^/]+)$~', $path, $m)) {
        foreach ($site['products'] as $p) {
            if ($p['id'] !== $m[1] || (!$p['active'] && !can($me, 'products'))) continue;
            $img = $p['images'][0] ?? '';
            $desc = short_text((string) ($p['summary'] ?: $p['about']), 160);
            $ld = ['@context' => 'https://schema.org', '@type' => 'Product', 'name' => $p['name'], 'description' => $desc,
                'brand' => ['@type' => 'Brand', 'name' => 'چاپ آتیه'], 'url' => base_url() . '/product/' . rawurlencode($p['id'])];
            if ($img) $ld['image'] = abs_url($img);
            $pr = $p['price'] ?? [];
            if (($pr['mode'] ?? 'none') !== 'none' && ($pr['from'] ?? '') !== '') {
                $ld['offers'] = ['@type' => 'Offer', 'priceCurrency' => 'IRR', 'price' => (int) $pr['from'] * 10, 'availability' => 'https://schema.org/InStock'];
            }
            return [['title' => $p['name'] . ' | ' . SITE_NAME, 'description' => $desc, 'url' => $ld['url'], 'image' => $img ? abs_url($img) : '', 'type' => 'Product', 'ld' => $ld], 200];
        }
        return [null, 404];
    }
    if (preg_match('~^/articles/([^/]+)$~', $path, $m)) {
        foreach ($site['articles'] as $a) {
            if ($a['id'] !== $m[1] || (!$a['published'] && !can($me, 'articles'))) continue;
            $desc = short_text((string) ($a['excerpt'] ?: $a['body']), 160);
            $url = base_url() . '/articles/' . rawurlencode($a['id']);
            $ld = ['@context' => 'https://schema.org', '@type' => 'Article', 'headline' => $a['title'], 'description' => $desc, 'datePublished' => $a['date'],
                'publisher' => ['@type' => 'Organization', 'name' => 'چاپ آتیه'], 'mainEntityOfPage' => $url];
            if ($a['img']) $ld['image'] = abs_url($a['img']);
            return [['title' => $a['title'] . ' | ' . SITE_NAME, 'description' => $desc, 'url' => $url, 'image' => $a['img'] ? abs_url($a['img']) : '', 'type' => 'Article', 'ld' => $ld], 200];
        }
        return [null, 404];
    }
    foreach (DYNAMIC_PAGES as $p) {
        /* درخواست‌ها و کاربران با شماره‌اند؛ «new» برای محصول و مقاله تازه */
        if (preg_match('~^/' . preg_quote($p, '~') . '/([^/]+)$~', $path, $m) && !preg_match('~^(\d+|new|[\w\-]{1,40})$~', $m[1])) return [null, 404];
    }
    return [null, 200];
}

function robots(): void
{
    header('Content-Type: text/plain; charset=utf-8');
    echo "User-agent: *\nDisallow: /api/\nDisallow: /panel\nDisallow: /admin\nDisallow: /login\n\nSitemap: " . base_url() . "/sitemap.xml\n";
    exit;
}

function sitemap(): void
{
    $urls = ['/', '/products', '/samples', '/articles', '/faq', '/about', '/contact'];
    $dates = [];
    try {
        if (configured()) {
            foreach (q('SELECT id, updated_at FROM products WHERE active = 1 ORDER BY pos, id')->fetchAll() as $r) { $u = '/product/' . rawurlencode($r['id']); $urls[] = $u; $dates[$u] = $r['updated_at']; }
            foreach (q('SELECT id, updated_at FROM articles WHERE published = 1 ORDER BY published_at DESC')->fetchAll() as $r) { $u = '/articles/' . rawurlencode($r['id']); $urls[] = $u; $dates[$u] = $r['updated_at']; }
        }
    } catch (Throwable $e) {
        error_log('[atieh] sitemap: ' . $e->getMessage());
    }
    header('Content-Type: application/xml; charset=utf-8');
    echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
    foreach ($urls as $u) {
        echo '  <url><loc>' . attr(base_url() . $u) . '</loc>' . (isset($dates[$u]) ? '<lastmod>' . substr((string) iso($dates[$u]), 0, 10) . '</lastmod>' : '') . "</url>\n";
    }
    echo "</urlset>\n";
    exit;
}
