<?php
/* چاپ آتیه — فایل‌ها.
   فایل‌های مشتری تکه‌تکه بارگذاری می‌شوند تا به سقف‌های php.ini هاست وابسته نباشند، در پوشه‌ای
   خصوصی می‌مانند و فقط صاحب فایل و کارکنانی که درخواست را می‌بینند می‌توانند دریافتشان کنند.
   تصاویر سایت (محصول، نمونه کار، مقاله، لوگو) عمومی‌اند و در پوشه uploads کنار سایت ذخیره می‌شوند. */
declare(strict_types=1);
defined('ATIEH_API') || exit;

const MAX_FILES_PER_FIELD = 10;
const FILE_TYPES = ['pdf', 'tif', 'tiff', 'psd', 'psb', 'ai', 'eps', 'cdr', 'indd', 'idml', 'jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'zip', 'rar', '7z', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt'];

function upload_cfg(): array
{
    $c = (array) cfg('uploads', []);
    $types = [];
    foreach ((array) ($c['types'] ?? FILE_TYPES) as $t) {
        $t = strtolower(trim((string) $t, ". \t"));
        /* پسوندهای اجرایی هرگز پذیرفته نمی‌شوند، حتی اگر در تنظیمات نوشته شده باشند */
        if (preg_match('/^[a-z0-9]{1,8}$/', $t) && !preg_match('/^(php\d?|phtml|phar|cgi|pl|py|sh|exe|js|html?|htaccess)$/', $t)) $types[] = $t;
    }
    $um = ini_bytes('upload_max_filesize');
    $pm = ini_bytes('post_max_size');
    /* تکه‌های کوچک روی اینترنت کند هم می‌رسند و اگر یکی نرسد فقط همان دوباره فرستاده می‌شود */
    $chunk = 2 * 1048576;
    if ($um > 0) $chunk = min($chunk, $um);
    if ($pm > 0) $chunk = min($chunk, $pm - 262144);
    $imageMax = max(1, (int) ($c['image_max_mb'] ?? 5)) * 1048576;
    if ($um > 0) $imageMax = min($imageMax, $um);
    if ($pm > 0) $imageMax = min($imageMax, $pm - 262144);
    return [
        'maxBytes' => max(1, (int) ($c['max_mb'] ?? 200)) * 1048576,
        'dayBytes' => max(1, (int) ($c['per_user_day_mb'] ?? 3000)) * 1048576,
        'chunkBytes' => max(65536, $chunk),
        'imageMaxBytes' => max(65536, $imageMax),
        'types' => array_values(array_unique($types)),
        'dir' => rtrim((string) ($c['dir'] ?? (dirname(__DIR__) . '/storage')), '/\\'),
        'publicDir' => rtrim((string) ($c['public_dir'] ?? (dirname(__DIR__, 2) . '/uploads')), '/\\'),
    ];
}

/** پوشه خصوصی فایل‌ها؛ در اولین استفاده ساخته و از بیرون بسته می‌شود */
function storage_dir(): string
{
    $d = upload_cfg()['dir'];
    if (!is_dir($d)) {
        if (!@mkdir($d, 0700, true) && !is_dir($d)) throw new RuntimeException('پوشه فایل‌ها ساخته نشد: ' . $d);
        @file_put_contents($d . '/.htaccess', "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Order allow,deny\n  Deny from all\n</IfModule>\n");
        @file_put_contents($d . '/index.html', '');
    }
    return $d;
}

function file_path(string $id): string
{
    return storage_dir() . '/' . $id;
}

function own_file(string $id, array $u): array
{
    $f = preg_match('/^[a-f0-9]{32}$/', $id) ? q('SELECT * FROM files WHERE id = ? AND user_id = ?', [$id, $u['id']])->fetch() : false;
    if (!$f) fail('notfound', 'این فایل پیدا نشد.', 404);
    return $f;
}

/** فایل‌های نیمه‌کاره یا بی‌صاحب پس از دو روز پاک می‌شوند */
function files_cleanup(): void
{
    $old = q('SELECT f.id FROM files f LEFT JOIN request_files rf ON rf.file_id = f.id WHERE rf.file_id IS NULL AND f.created_at < ? LIMIT 50', [now(-2 * 86400)])->fetchAll(PDO::FETCH_COLUMN);
    foreach ($old as $id) {
        @unlink(file_path($id));
        q('DELETE FROM files WHERE id = ?', [$id]);
    }
}

/* ── گام ۱: اعلام نام و حجم فایل ── */
function files_start(array $in): void
{
    $u = need_user();
    $c = upload_cfg();
    $name = clean(basename(str_replace('\\', '/', is_string($in['name'] ?? null) ? $in['name'] : '')), 200);
    $size = is_int($in['size'] ?? null) || is_float($in['size'] ?? null) ? (int) $in['size'] : 0;
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    if ($name === '' || $ext === '' || !in_array($ext, $c['types'], true)) {
        fail('type', 'این نوع فایل پذیرفته نمی‌شود. فایل PDF، TIFF، PSD، AI، تصویر یا فشرده بفرستید.', 415);
    }
    if ($size < 1) fail('size', 'فایل خالی است.', 422);
    if ($size > $c['maxBytes']) fail('size', 'حجم فایل بیش از ' . fa_digits((int) ($c['maxBytes'] / 1048576)) . ' مگابایت است. فایل را فشرده کنید یا پیوند دانلود آن را در توضیحات بنویسید.', 413);
    $day = q('SELECT COUNT(*) n, COALESCE(SUM(size), 0) s FROM files WHERE user_id = ? AND created_at > ?', [$u['id'], now(-86400)])->fetch();
    if ((int) $day['n'] >= 200 || (int) $day['s'] + $size > $c['dayBytes']) fail('limit', 'امروز بیش از حد فایل بارگذاری کرده‌اید. فردا دوباره تلاش کنید یا با ما تماس بگیرید.', 429);
    $free = @disk_free_space(storage_dir());
    if (is_float($free) && $free < $size + 100 * 1048576) {
        error_log('[atieh] فضای هاست برای بارگذاری فایل کافی نیست');
        fail('busy', 'بارگذاری فایل موقتاً ممکن نیست. با ما تماس بگیرید.', 507);
    }
    if (random_int(1, 20) === 1) files_cleanup();

    $id = bin2hex(random_bytes(16));
    if (@file_put_contents(file_path($id), '') === false) throw new RuntimeException('نوشتن در پوشه فایل‌ها ممکن نیست');
    q('INSERT INTO files (id, user_id, name, size, created_at) VALUES (?, ?, ?, ?, ?)', [$id, $u['id'], $name, $size, now()]);
    out(['ok' => true, 'file' => ['id' => $id, 'name' => $name, 'size' => $size], 'chunkBytes' => $c['chunkBytes'], 'received' => 0]);
}

/* ── گام ۲: تکه‌ها به ترتیب. POST چندبخشی با فیلد chunk و نشانی ‎&id=…&offset=… ── */
function files_chunk(): void
{
    guard_post();
    $u = need_user();
    $f = own_file(is_string($_GET['id'] ?? null) ? $_GET['id'] : '', $u);
    if ($f['done']) fail('state', 'این فایل قبلاً کامل شده است.', 409);
    $up = $_FILES['chunk'] ?? null;
    if (!is_array($up) || !is_string($up['tmp_name'] ?? null) || ($up['error'] ?? 1) !== UPLOAD_ERR_OK || !is_uploaded_file($up['tmp_name'])) {
        fail('chunk', 'این تکه از فایل نرسید. دوباره تلاش کنید.', 400);
    }
    $len = (int) filesize($up['tmp_name']);
    if ($len < 1 || $len > upload_cfg()['chunkBytes']) fail('chunk', 'اندازه این تکه درست نیست.', 400);

    $fh = fopen(file_path($f['id']), 'c+b');
    if (!$fh || !flock($fh, LOCK_EX)) throw new RuntimeException('باز کردن فایل ممکن نشد');
    $have = (int) fstat($fh)['size'];
    $offset = (int) ($_GET['offset'] ?? -1);
    if ($offset !== $have) {
        fclose($fh);
        fail('offset', 'این تکه در جای درست نیست.', 409, ['received' => $have]);
    }
    if ($have + $len > (int) $f['size']) {
        fclose($fh);
        fail('size', 'حجم فایل از مقدار اعلام‌شده بیشتر است.', 400, ['received' => $have]);
    }
    fseek($fh, 0, SEEK_END);
    $src = fopen($up['tmp_name'], 'rb');
    $copied = (int) stream_copy_to_stream($src, $fh);
    fclose($src);
    fflush($fh);
    if ($copied !== $len) {
        ftruncate($fh, $have);
        fclose($fh);
        throw new RuntimeException('نوشتن تکه فایل کامل نشد');
    }
    flock($fh, LOCK_UN);
    fclose($fh);
    q('UPDATE files SET received = ? WHERE id = ?', [$have + $len, $f['id']]);
    out(['ok' => true, 'received' => $have + $len]);
}

/* ── گام ۳: پایان ── */
function files_finish(array $in): void
{
    $u = need_user();
    $f = own_file(is_string($in['id'] ?? null) ? $in['id'] : '', $u);
    clearstatcache();
    $have = (int) @filesize(file_path($f['id']));
    if ($have !== (int) $f['size']) fail('incomplete', 'بارگذاری فایل کامل نشده است.', 409, ['received' => $have]);
    q('UPDATE files SET done = 1, received = ? WHERE id = ?', [$have, $f['id']]);
    out(['ok' => true, 'file' => ['id' => $f['id'], 'name' => $f['name'], 'size' => (int) $f['size']]]);
}

/** حذف فایلی که هنوز به هیچ درخواستی وصل نشده */
function files_delete(array $in): void
{
    $u = need_user();
    $f = own_file(is_string($in['id'] ?? null) ? $in['id'] : '', $u);
    if (q('SELECT 1 FROM request_files WHERE file_id = ? LIMIT 1', [$f['id']])->fetchColumn()) fail('state', 'این فایل به یک درخواست پیوست شده و حذف نمی‌شود.', 409);
    @unlink(file_path($f['id']));
    q('DELETE FROM files WHERE id = ?', [$f['id']]);
    out(['ok' => true]);
}

/* ── دریافت فایل: ‎?r=files/get&id=… ── */
function files_get(): void
{
    $u = need_user();
    $id = is_string($_GET['id'] ?? null) ? $_GET['id'] : '';
    $f = preg_match('/^[a-f0-9]{32}$/', $id) ? q('SELECT * FROM files WHERE id = ? AND done = 1', [$id])->fetch() : false;
    $ok = $f && (int) $f['user_id'] === (int) $u['id'];
    if ($f && !$ok && is_staff_view($u)) {
        $scope = can($u, 'requests') ? '' : ' AND r.for_designer = 1';
        $ok = (bool) q("SELECT 1 FROM request_files rf JOIN requests r ON r.id = rf.request_id WHERE rf.file_id = ?$scope LIMIT 1", [$id])->fetchColumn();
    }
    $path = $ok ? file_path($id) : '';
    if (!$ok || !is_file($path)) fail('notfound', 'این فایل پیدا نشد.', 404);

    while (ob_get_level() > 0) ob_end_clean();
    @set_time_limit(0);
    $ascii = preg_replace('/[^A-Za-z0-9._-]+/', '_', $f['name']);
    header('Content-Type: application/octet-stream');
    header('Content-Length: ' . filesize($path));
    header('Content-Disposition: attachment; filename="' . ($ascii !== '' ? $ascii : 'file') . '"; filename*=UTF-8\'\'' . rawurlencode($f['name']));
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: private, no-store');
    readfile($path);
    exit;
}

/* ── تصویر سایت: POST چندبخشی با فیلد image ── */
function images_upload(): void
{
    guard_post();
    need_cap('products', 'articles', 'samples', 'content');
    $c = upload_cfg();
    $up = $_FILES['image'] ?? null;
    if (!is_array($up) || !is_string($up['tmp_name'] ?? null) || ($up['error'] ?? 1) !== UPLOAD_ERR_OK || !is_uploaded_file($up['tmp_name'])) {
        fail('image', 'تصویر نرسید. حجم آن را کمتر کنید و دوباره تلاش کنید.', 400);
    }
    if (filesize($up['tmp_name']) > $c['imageMaxBytes']) fail('size', 'حجم تصویر زیاد است.', 413);
    $info = @getimagesize($up['tmp_name']);
    $ext = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp', IMAGETYPE_GIF => 'gif'][$info[2] ?? 0] ?? '';
    if ($ext === '') fail('type', 'فقط تصویر JPG، PNG، WebP یا GIF پذیرفته می‌شود.', 415);
    $dir = $c['publicDir'];
    if (!is_dir($dir)) {
        if (!@mkdir($dir, 0755, true) && !is_dir($dir)) throw new RuntimeException('پوشه تصاویر ساخته نشد: ' . $dir);
        @file_put_contents($dir . '/index.html', '');
    }
    $name = bin2hex(random_bytes(8)) . '.' . $ext;
    if (!move_uploaded_file($up['tmp_name'], $dir . '/' . $name)) throw new RuntimeException('ذخیره تصویر ممکن نشد');
    @chmod($dir . '/' . $name, 0644);
    image_make_variants($dir . '/' . $name);
    out(['ok' => true, 'url' => 'uploads/' . $name]);
}

/* ── نسخه‌های کوچک‌تر تصویرهای سایت (برای گوشی) ──
   کنار هر تصویر، نسخه‌های «نام-400.webp» و «نام-800.webp» (فقط اگر تصویر پهن‌تر باشد).
   برای تصویرهای public/assets هنگام ساخت سایت (scripts/images.mjs) ساخته می‌شوند؛ برای تصویرهایی که مدیر
   بارگذاری می‌کند همین‌جا با GD خود PHP، هنگام بارگذاری و هنگام ذخیره محتوا (برای تصویرهای قدیمی‌تر).
   صفحه‌ها فهرستشان را از داده سایت (site.imgs) می‌گیرند. اگر GD یا WebP روی هاست نباشد، همان تصویر اصل به کار می‌رود. */
const IMAGE_WIDTHS = [400, 800];

/** جای فایل روی دیسک برای مسیر تصویر سایت (assets/… یا uploads/…)؛ برای مسیر نادرست null */
function image_file(string $rel): ?string
{
    $rel = ltrim($rel, '/');
    if (image_path($rel) === '') return null;
    if (strncmp($rel, 'uploads/', 8) === 0) return upload_cfg()['publicDir'] . '/' . substr($rel, 8);
    return dirname(__DIR__, 2) . '/' . $rel;
}

/** [پهنا، ارتفاع، پهنای نسخه‌های کوچک‌ترِ موجود] یا null */
function image_info(string $rel): ?array
{
    $f = image_file($rel);
    if (!$f || !is_file($f) || !($s = @getimagesize($f)) || $s[0] < 1) return null;
    $base = preg_replace('~\.[^./]+$~', '', $f);
    $ws = [];
    foreach (IMAGE_WIDTHS as $w) if ($w < $s[0] && is_file("$base-$w.webp")) $ws[] = $w;
    return [(int) $s[0], (int) $s[1], $ws];
}

function image_gd_ready(): bool
{
    return function_exists('imagewebp') && function_exists('imagecreatetruecolor') && function_exists('imagecopyresampled');
}

/** ساخت نسخه‌های کوچک‌ترِ نبودنی یک تصویر (JPG، PNG یا WebP)؛ شمار نسخه‌های ساخته‌شده. خطا هیچ کاری را متوقف نمی‌کند. */
function image_make_variants(string $file): int
{
    if (!image_gd_ready() || !is_file($file)) return 0;
    $s = @getimagesize($file);
    /* تصویرهای خیلی بزرگ حافظه هاست را پر می‌کنند؛ تصویرهای سایت پیش از بارگذاری در مرورگر کوچک شده‌اند */
    if (!$s || $s[0] < 1 || $s[1] < 1 || $s[0] * $s[1] > 16000000) return 0;
    $base = preg_replace('~\.[^./]+$~', '', $file);
    $need = [];
    foreach (IMAGE_WIDTHS as $w) if ($w < $s[0] && !is_file("$base-$w.webp")) $need[] = $w;
    if (!$need) return 0;
    try {
        $src = null;
        if ($s[2] === IMAGETYPE_JPEG && function_exists('imagecreatefromjpeg')) $src = @imagecreatefromjpeg($file);
        elseif ($s[2] === IMAGETYPE_PNG && function_exists('imagecreatefrompng')) $src = @imagecreatefrompng($file);
        elseif ($s[2] === IMAGETYPE_WEBP && function_exists('imagecreatefromwebp')) $src = @imagecreatefromwebp($file);
        if (!$src) return 0;
        $made = 0;
        foreach ($need as $w) {
            $h = max(1, (int) round($s[1] * $w / $s[0]));
            $dst = imagecreatetruecolor($w, $h);
            imagealphablending($dst, false);
            imagesavealpha($dst, true);
            imagefill($dst, 0, 0, imagecolorallocatealpha($dst, 0, 0, 0, 127));
            imagecopyresampled($dst, $src, 0, 0, 0, 0, $w, $h, $s[0], $s[1]);
            $out = "$base-$w.webp";
            $tmp = $out . '.' . bin2hex(random_bytes(4)) . '.tmp';
            if (@imagewebp($dst, $tmp, 74) && @rename($tmp, $out)) { @chmod($out, 0644); $made++; }
            else @unlink($tmp);
            unset($dst);
        }
        return $made;
    } catch (Throwable $e) {
        error_log('[atieh] نسخه کوچک تصویر ساخته نشد: ' . $e->getMessage());
        return 0;
    }
}

/** همه مسیرهای تصویرِ بارگذاری‌شده (uploads/…) که در محتوای سایت به کار رفته‌اند */
function site_upload_images(array $site): array
{
    $all = [];
    foreach ($site['products'] ?? [] as $p) foreach ((array) ($p['images'] ?? []) as $i) $all[] = $i;
    foreach ($site['samples'] ?? [] as $x) $all[] = $x['img'] ?? '';
    foreach ($site['articles'] ?? [] as $x) $all[] = $x['img'] ?? '';
    foreach ($site['clients'] ?? [] as $x) $all[] = $x['logo'] ?? '';
    return array_values(array_unique(array_filter($all, fn($i) => is_string($i) && strncmp($i, 'uploads/', 8) === 0)));
}

/** اندازه و نسخه‌های کوچک‌تر تصویرهای بارگذاری‌شده، برای srcset صفحه‌ها: مسیر => [پهنا، ارتفاع، [پهناها]] */
function images_map(array $site): array
{
    $map = [];
    foreach (site_upload_images($site) as $i) if ($info = image_info($i)) $map[$i] = $info;
    return $map;
}

/** ساخت نسخه‌های کوچکِ تصویرهای قدیمی‌تری که هنوز ندارند (هنگام ذخیره محتوا، با سقف زمان) */
function images_backfill(array $site): void
{
    if (!image_gd_ready()) return;
    $t0 = microtime(true);
    foreach (site_upload_images($site) as $i) {
        if (microtime(true) - $t0 > 8) break;
        if ($f = image_file($i)) image_make_variants($f);
    }
}
