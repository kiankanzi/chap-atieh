<?php
/* چاپ آتیه — محتوای سایت: محصولات و فرم‌ها، فیلترها، مقاله‌ها، نمونه کارها و متن‌ها.
   خواندن برای همه آزاد است؛ هر تغییر به دسترسی نقش کاربر بستگی دارد و پیش از ذخیره پاک‌سازی می‌شود. */
declare(strict_types=1);
defined('ATIEH_API') || exit;

const FIELD_TYPES = ['text', 'textarea', 'number', 'select', 'radio', 'checks', 'check', 'date', 'file', 'size2', 'size3'];
const OPTION_TYPES = ['select', 'radio', 'checks'];
const SIZE_DIMS = ['size2' => ['طول', 'عرض'], 'size3' => ['طول', 'عرض', 'ارتفاع']];
const CONTENT_DOCS = ['settings', 'filters', 'samples', 'faqs', 'experts', 'clients'];

function invalid(string $message, string $field = ''): void
{
    fail('invalid', $message, 422, $field !== '' ? ['field' => $field] : []);
}

/** نشانی تصویر فقط از پوشه‌های خود سایت پذیرفته می‌شود */
function image_path($v): string
{
    if (!is_string($v) || strpos($v, '..') !== false) return '';
    return preg_match('~^(assets|uploads)/[A-Za-z0-9_\-./]{1,200}\.(webp|jpe?g|png|gif|svg)$~i', $v) ? $v : '';
}

function web_url($v): string
{
    $s = clean($v, 200);
    return preg_match('~^https?://[^\s<>"\']+$~i', $s) ? $s : '';
}

/** عدد صحیح نامنفی یا رشته خالی */
function int_or_blank($v)
{
    if (is_string($v)) $v = str_replace([',', '٬', ' '], '', digits_en($v));
    if ($v === '' || $v === null || !is_numeric($v)) return '';
    $n = (float) $v;
    return $n >= 0 && $n <= 1e13 ? (int) round($n) : '';
}

/* ── اولین اجرا: محتوای اولیه از seed.json، سپس افزوده‌های یک‌باره api/imports ── */
function seed_if_empty(): void
{
    static $done = false;
    if ($done) return;
    $done = true;
    seed_once();
    apply_imports();
}

function seed_once(): void
{
    $seeded = function (): bool { return q("SELECT v FROM meta WHERE k = 'seeded'")->fetchColumn() !== false; };
    if ($seeded()) return;
    if ((int) q("SELECT GET_LOCK('atieh_seed', 15)")->fetchColumn() !== 1) return;
    try {
        if ($seeded()) return;
        $seed = jdec((string) @file_get_contents(__DIR__ . '/../seed.json'), []);
        in_tx(function () use ($seed) {
            $blank = ['settings' => ['contact' => [], 'about' => ['title' => '', 'body' => ''], 'featuredProducts' => []]];
            foreach (CONTENT_DOCS as $k) doc_set($k, $seed[$k] ?? ($blank[$k] ?? []));
            $pos = 0;
            foreach ((array) ($seed['products'] ?? []) as $p) {
                $id = safe_id($p['id'] ?? null, 'p');
                $active = !isset($p['active']) || $p['active'];
                unset($p['id'], $p['active']);
                q('INSERT IGNORE INTO products (id, pos, active, data, updated_at) VALUES (?, ?, ?, ?, ?)', [$id, ++$pos, $active ? 1 : 0, jenc($p), now()]);
            }
            foreach ((array) ($seed['articles'] ?? []) as $a) {
                $id = safe_id($a['id'] ?? null, 'a');
                $at = isset($a['date']) && strtotime((string) $a['date']) ? gmdate('Y-m-d H:i:s', (int) strtotime((string) $a['date'])) : now();
                $pub = !empty($a['published']);
                unset($a['id'], $a['published'], $a['date']);
                q('INSERT IGNORE INTO articles (id, published, published_at, data, updated_at) VALUES (?, ?, ?, ?, ?)', [$id, $pub ? 1 : 0, $at, jenc($a), now()]);
            }
            q("INSERT INTO meta (k, v) VALUES ('seeded', ?)", [now()]);
        });
    } finally {
        q("SELECT RELEASE_LOCK('atieh_seed')");
    }
}

/**
 * افزوده‌های یک‌باره محتوا (api/imports/*.json)، هر فایل فقط یک بار روی هر نصب (کلید meta «import:نام فایل»).
 * فقط اضافه می‌کند: محصول تازه اگر شناسه‌اش نباشد، گزینه تازه در فیلدی که هنوز هست، گزینه تازه فیلترها.
 * چیزی را که مدیر ویرایش یا حذف کرده برنمی‌گرداند و بازنویسی نمی‌کند؛ محصولی که بعداً حذف شود هم دیگر اضافه نمی‌شود.
 */
function apply_imports(): void
{
    $files = glob(__DIR__ . '/../imports/*.json') ?: [];
    if (!$files) return;
    sort($files);
    $done = array_flip(q("SELECT k FROM meta WHERE k LIKE 'import:%'")->fetchAll(PDO::FETCH_COLUMN));
    foreach ($files as $file) {
        $name = basename($file, '.json');
        if (!preg_match('/^[a-z0-9-]{1,30}$/', $name) || isset($done['import:' . $name])) continue;
        if ((int) q("SELECT GET_LOCK('atieh_import', 15)")->fetchColumn() !== 1) return;
        try {
            if (q('SELECT 1 FROM meta WHERE k = ?', ['import:' . $name])->fetchColumn() !== false) continue;
            $imp = jdec((string) @file_get_contents($file), null);
            if (!is_array($imp)) { error_log('[atieh] import ' . $name . ': JSON درست نیست'); continue; }
            in_tx(function () use ($imp, $name) {
                import_apply($imp);
                q('INSERT INTO meta (k, v) VALUES (?, ?)', ['import:' . $name, now()]);
            });
        } finally {
            q("SELECT RELEASE_LOCK('atieh_import')");
        }
    }
}

function import_apply(array $imp): void
{
    /* گزینه‌های تازه فیلترها (اگر شناسه یا عنوانشان از قبل نباشد) */
    $filters = (array) doc_get('filters', []);
    $fchanged = false;
    foreach ((array) ($imp['filters'] ?? []) as $gid => $opts) {
        foreach ($filters as &$g) {
            if (($g['id'] ?? '') !== $gid) continue;
            $g['options'] = array_values((array) ($g['options'] ?? []));
            foreach ((array) $opts as $o) {
                $o = (array) $o;
                $oid = (string) ($o['id'] ?? '');
                $label = clean($o['label'] ?? '', 80);
                if ($oid === '' || $label === '' || in_array($oid, array_column($g['options'], 'id'), true) || in_array($label, array_column($g['options'], 'label'), true)) continue;
                $g['options'][] = ['id' => $oid, 'label' => $label, 'desc' => clean($o['desc'] ?? '', 300)];
                $fchanged = true;
            }
        }
        unset($g);
    }
    if ($fchanged) doc_set('filters', $filters);
    $valid = [];
    foreach ($filters as $g) $valid[(string) ($g['id'] ?? '')] = array_column((array) ($g['options'] ?? []), 'id');

    /* محصولات تازه، در انتهای فهرست */
    $pos = (int) q('SELECT COALESCE(MAX(pos), 0) FROM products')->fetchColumn();
    foreach ((array) ($imp['products'] ?? []) as $p) {
        $p = (array) $p;
        $id = (string) ($p['id'] ?? '');
        if (!preg_match('/^[A-Za-z0-9_-]{1,40}$/', $id) || product_row($id)) continue;
        $active = !isset($p['active']) || $p['active'];
        unset($p['id'], $p['active']);
        q('INSERT INTO products (id, pos, active, data, updated_at) VALUES (?, ?, ?, ?, ?)', [$id, ++$pos, $active ? 1 : 0, jenc($p), now()]);
    }

    /* گزینه‌ها و فیلترهای تازه برای محصولات موجود؛ فیلد گزینه‌ای بی‌گزینه حذف می‌شود (نه نمایش داده می‌شد و نه ذخیره) */
    foreach (q('SELECT id, data FROM products')->fetchAll() as $r) {
        $d = (array) jdec($r['data'], []);
        $before = $d;
        $form = array_values((array) ($d['form'] ?? []));
        foreach ((array) ($imp['options'][$r['id']] ?? []) as $fid => $add) {
            foreach ($form as &$f) {
                if (!is_array($f) || ($f['id'] ?? '') !== $fid || !in_array($f['type'] ?? '', OPTION_TYPES, true)) continue;
                $f['options'] = array_values((array) ($f['options'] ?? []));
                foreach ((array) $add as $o) {
                    $o = clean($o, 120);
                    if ($o !== '' && !in_array($o, $f['options'], true) && count($f['options']) < 60) $f['options'][] = $o;
                }
            }
            unset($f);
        }
        if (!empty($imp['dropEmptyOptionFields'])) {
            $form = array_values(array_filter($form, function ($f) {
                return !is_array($f) || !in_array($f['type'] ?? '', OPTION_TYPES, true) || !empty($f['options']);
            }));
        }
        $d['form'] = $form;
        foreach ((array) ($imp['productFilters'][$r['id']] ?? []) as $gid => $ids) {
            if (!isset($valid[$gid])) continue;
            $cur = array_values((array) (((array) ($d['filters'] ?? []))[$gid] ?? []));
            foreach ((array) $ids as $oid) if (in_array($oid, $valid[$gid], true) && !in_array($oid, $cur, true)) $cur[] = $oid;
            $d['filters'][$gid] = $cur;
        }
        if ($d !== $before) q('UPDATE products SET data = ?, updated_at = ? WHERE id = ?', [jenc($d), now(), $r['id']]);
    }

    /* لوگوی همکاران: اگر فهرست هنوز همان فهرست پیش‌فرض قبلی است (clients.ifLogos) با فهرست تازه جایگزین می‌شود؛
       وگرنه مدیر آن را تغییر داده و فقط لوگوهایی که در آن نیستند به انتهایش افزوده می‌شوند */
    if (isset($imp['clients']['list'])) {
        $cur = array_values(array_filter((array) doc_get('clients', []), 'is_array'));
        $have = array_column($cur, 'logo');
        $was = array_map('strval', (array) ($imp['clients']['ifLogos'] ?? []));
        $new = array_values(array_filter(array_map(function ($x) { return client_clean((array) $x); }, (array) $imp['clients']['list'])));
        $a = $have; $b = $was;
        sort($a); sort($b);
        if ($b && $a === $b) $out = $new;
        else {
            $out = $cur;
            foreach ($new as $n) if (!in_array($n['logo'], $have, true)) $out[] = $n;
        }
        $out = array_slice($out, 0, 60);
        if ($out !== $cur) doc_set('clients', $out);
    }
}

/** یک لوگوی همکار: مسیر تصویر سایت، نام و اندازه نسبی (۱ یعنی اندازه معمول)؛ بی‌لوگو null */
function client_clean(array $x): ?array
{
    $logo = image_path($x['logo'] ?? '');
    if ($logo === '') return null;
    $h = is_numeric($x['h'] ?? null) && (float) $x['h'] > 0 ? min(5, round((float) $x['h'], 2)) : 1;
    return ['id' => safe_id($x['id'] ?? null, 'k'), 'name' => clean($x['name'] ?? '', 80), 'logo' => $logo, 'h' => $h];
}

/* ── خواندن ── */
function product_out(array $row): array
{
    $p = (array) jdec($row['data'], []);
    return ['id' => $row['id'], 'active' => (bool) $row['active']] + $p;
}

function article_out(array $row): array
{
    $a = (array) jdec($row['data'], []);
    return ['id' => $row['id'], 'published' => (bool) $row['published'], 'date' => iso($row['published_at'])] + $a;
}

function product_row(string $id): ?array
{
    $r = q('SELECT * FROM products WHERE id = ?', [$id])->fetch();
    return $r ?: null;
}

/** محتوای سایت، آن‌طور که این بازدیدکننده باید ببیند */
function site_data(?array $me): array
{
    seed_if_empty();
    $docs = [];
    foreach (q('SELECT k, v FROM docs')->fetchAll() as $r) $docs[$r['k']] = jdec($r['v'], []);
    $settings = (array) ($docs['settings'] ?? []) + ['contact' => [], 'about' => ['title' => '', 'body' => ''], 'featuredProducts' => []];
    $pw = can($me, 'products') ? '' : 'WHERE active = 1';
    $aw = can($me, 'articles') ? '' : 'WHERE published = 1';
    $site = [
        'settings' => $settings,
        'filters' => array_values((array) ($docs['filters'] ?? [])),
        'products' => array_map('product_out', q("SELECT * FROM products $pw ORDER BY pos, id")->fetchAll()),
        'samples' => array_values((array) ($docs['samples'] ?? [])),
        'articles' => array_map('article_out', q("SELECT * FROM articles $aw ORDER BY published_at DESC, id")->fetchAll()),
        'faqs' => array_values((array) ($docs['faqs'] ?? [])),
        'experts' => array_values((array) ($docs['experts'] ?? [])),
        'clients' => array_values((array) ($docs['clients'] ?? [])),
    ];
    /* اندازه و نسخه‌های کوچک‌تر تصویرهای بارگذاری‌شده (برای srcset)؛ تصویرهای assets فهرست خود را در lib/variants.ts دارند */
    $site['imgs'] = (object) images_map($site);
    return $site;
}

/** فهرست‌های ثابت و محدودیت‌هایی که سایت باید بداند */
function site_meta(): array
{
    $statuses = $roles = [];
    foreach (STATUSES as $id => $label) $statuses[] = ['id' => $id, 'label' => $label];
    foreach (ROLE_CAPS as $id => $caps) $roles[] = ['id' => $id, 'label' => ROLE_LABELS[$id], 'caps' => $caps];
    $up = upload_cfg();
    return [
        'statuses' => $statuses,
        'roles' => $roles,
        'fieldTypes' => FIELD_TYPES,
        'otpDigits' => otp_cfg()['digits'],
        'upload' => ['maxBytes' => $up['maxBytes'], 'chunkBytes' => $up['chunkBytes'], 'types' => $up['types'], 'maxFilesPerField' => MAX_FILES_PER_FIELD, 'imageMaxBytes' => $up['imageMaxBytes']],
    ];
}

function site_route(): void
{
    $me = current_user();
    out(['ok' => true, 'site' => site_data($me), 'meta' => site_meta(), 'me' => $me ? me_public($me) : null]);
}

/** پاسخ مشترک همه تغییرهای محتوا: محتوای تازه سایت */
function site_saved(array $me, array $extra = []): void
{
    /* تصویرهای بارگذاری‌شده‌ای که هنوز نسخه کوچک ندارند (مثلاً پیش از این امکان بارگذاری شده‌اند) همین حالا ساخته می‌شوند */
    images_backfill(site_data($me));
    out(['ok' => true, 'site' => site_data($me)] + $extra);
}

/* ── محصولات ── */
function field_clean($f, int $n, array &$seen): array
{
    if (!is_array($f) || !in_array($f['type'] ?? '', FIELD_TYPES, true)) invalid('نوع فیلد شماره ' . fa_digits($n) . ' فرم درست نیست.');
    $type = $f['type'];
    $id = safe_id($f['id'] ?? null, 'f');
    if (isset($seen[$id])) $id = 'f' . bin2hex(random_bytes(5));
    $seen[$id] = true;
    $label = clean($f['label'] ?? '', 120);
    if ($label === '') invalid('فیلد شماره ' . fa_digits($n) . ' فرم عنوان ندارد.');
    $out = [
        'id' => $id, 'type' => $type, 'label' => $label, 'required' => !empty($f['required']), 'half' => !empty($f['half']),
        'help' => clean($f['help'] ?? '', 300), 'placeholder' => clean($f['placeholder'] ?? '', 150), 'options' => [],
    ];
    if (in_array($type, OPTION_TYPES, true)) {
        $opts = [];
        foreach (array_slice((array) ($f['options'] ?? []), 0, 60) as $o) {
            $o = clean($o, 120);
            if ($o !== '' && !in_array($o, $opts, true)) $opts[] = $o;
        }
        if (!$opts) invalid('فیلد شماره ' . fa_digits($n) . ' فرم گزینه ندارد.');
        $out['options'] = $opts;
    }
    if (isset(SIZE_DIMS[$type])) {
        $dims = [];
        foreach (SIZE_DIMS[$type] as $i => $def) {
            $d = clean(((array) ($f['dims'] ?? []))[$i] ?? '', 30);
            $dims[] = $d !== '' ? $d : $def;
        }
        $out['dims'] = $dims;
        $out['unit'] = clean($f['unit'] ?? '', 30);
    }
    return $out;
}

/** داده پاک‌شده یک محصول از ورودی مدیر */
function product_clean($in, array $filters): array
{
    if (!is_array($in)) invalid('اطلاعات محصول ناقص است.');
    $name = clean($in['name'] ?? '', 120);
    if ($name === '') invalid('نام محصول را وارد کنید.', 'name');

    $pr = (array) ($in['price'] ?? []);
    $mode = in_array($pr['mode'] ?? '', ['none', 'fixed', 'range'], true) ? $pr['mode'] : 'none';
    $from = int_or_blank($pr['from'] ?? '');
    $to = int_or_blank($pr['to'] ?? '');
    if ($mode !== 'none' && !($from > 0)) invalid('مبلغ قیمت را وارد کنید یا «بدون قیمت» را انتخاب کنید.', 'price');
    if ($mode === 'range' && $to !== '' && $to < $from) invalid('در بازه قیمت، «تا» باید بیشتر از «از» باشد.', 'price');
    if ($mode !== 'range') $to = '';
    if ($mode === 'none') $from = '';

    $images = [];
    foreach (array_slice((array) ($in['images'] ?? []), 0, 12) as $s) if (($s = image_path($s)) !== '') $images[] = $s;
    $specs = [];
    foreach (array_slice((array) ($in['specs'] ?? []), 0, 20) as $s) {
        $k = clean(((array) $s)['k'] ?? '', 80);
        $v = clean(((array) $s)['v'] ?? '', 200);
        if ($k !== '' && $v !== '') $specs[] = ['k' => $k, 'v' => $v];
    }
    $pf = (array) ($in['filters'] ?? []);
    $fl = [];
    foreach ($filters as $g) {
        $ids = array_column((array) ($g['options'] ?? []), 'id');
        $sel = $pf[$g['id']] ?? [];
        $fl[$g['id']] = array_values(array_intersect($ids, is_array($sel) ? array_filter($sel, 'is_string') : []));
    }
    $form = [];
    $seen = [];
    foreach (array_slice(array_values((array) ($in['form'] ?? [])), 0, 60) as $i => $f) $form[] = field_clean($f, $i + 1, $seen);

    $nt = (array) ($in['notice'] ?? []);
    $min = int_or_blank($in['min'] ?? '');
    return [
        'name' => $name,
        'summary' => clean($in['summary'] ?? '', 300),
        'about' => clean_text($in['about'] ?? '', 10000),
        'images' => $images,
        'min' => $min !== '' && $min > 0 ? $min : 1,
        'specs' => $specs,
        'filters' => $fl,
        'price' => ['mode' => $mode, 'from' => $from, 'to' => $to, 'note' => clean($pr['note'] ?? '', 200)],
        'notice' => ['on' => !empty($nt['on']), 'title' => clean($nt['title'] ?? '', 150), 'text' => clean_text($nt['text'] ?? '', 2000)],
        'design' => ['on' => !empty(((array) ($in['design'] ?? []))['on'])],
        'form' => $form,
    ];
}

/** صفحه اصلی حداکثر این تعداد محصول نشان می‌دهد (بخش «پرفروش‌ترین‌ها») */
const HOME_PRODUCTS_MAX = 9;

/** پیش از افزودن محصولی به صفحه اصلی: اگر فهرست پر است و این محصول در آن نیست، خطا */
function featured_room(string $id): void
{
    $list = (array) (((array) doc_get('settings', []))['featuredProducts'] ?? []);
    if (!in_array($id, $list, true) && count($list) >= HOME_PRODUCTS_MAX) {
        fail('featured_full', 'صفحه اصلی حداکثر ' . fa_digits(HOME_PRODUCTS_MAX) . ' محصول دارد. اول یکی از محصولات صفحه اصلی را بردارید.', 409);
    }
}

function set_featured(string $id, bool $on, array $me): void
{
    $s = (array) doc_get('settings', []);
    $list = array_values((array) ($s['featuredProducts'] ?? []));
    /* محصولی که از قبل در صفحه اصلی است جای خود را نگه می‌دارد؛ محصول تازه به آخر فهرست می‌رود */
    if ($on) { if (!in_array($id, $list, true)) $list[] = $id; }
    else $list = array_values(array_filter($list, function ($x) use ($id) { return $x !== $id; }));
    $s['featuredProducts'] = $list;
    doc_set('settings', $s, (int) $me['id']);
}

function products_save(array $in): void
{
    $me = need_cap('products');
    $raw = $in['product'] ?? null;
    $data = product_clean($raw, (array) doc_get('filters', []));
    $id = is_string($raw['id'] ?? null) ? $raw['id'] : '';
    $active = !array_key_exists('active', $raw) || !empty($raw['active']);
    if (!empty($in['featured'])) featured_room($id);
    in_tx(function () use (&$id, $data, $active, $in, $me) {
        if ($id === '') {
            $id = 'p' . next_seq();
            $pos = (int) q('SELECT COALESCE(MAX(pos), 0) + 1 FROM products')->fetchColumn();
            q('INSERT INTO products (id, pos, active, data, updated_at) VALUES (?, ?, ?, ?, ?)', [$id, $pos, $active ? 1 : 0, jenc($data), now()]);
        } else {
            if (!product_row($id)) fail('notfound', 'این محصول پیدا نشد.', 404);
            q('UPDATE products SET active = ?, data = ?, updated_at = ? WHERE id = ?', [$active ? 1 : 0, jenc($data), now(), $id]);
        }
        if (array_key_exists('featured', $in)) set_featured($id, !empty($in['featured']), $me);
    });
    site_saved($me, ['id' => $id]);
}

/** کلیدهای فهرست محصولات: نمایش در سایت و نمایش در صفحه اصلی */
function products_flags(array $in): void
{
    $me = need_cap('products');
    $id = is_string($in['id'] ?? null) ? $in['id'] : '';
    if (!product_row($id)) fail('notfound', 'این محصول پیدا نشد.', 404);
    if (!empty($in['featured'])) featured_room($id);
    if (array_key_exists('active', $in)) q('UPDATE products SET active = ?, updated_at = ? WHERE id = ?', [!empty($in['active']) ? 1 : 0, now(), $id]);
    if (array_key_exists('featured', $in)) set_featured($id, !empty($in['featured']), $me);
    site_saved($me);
}

function products_delete(array $in): void
{
    $me = need_cap('products');
    $id = is_string($in['id'] ?? null) ? $in['id'] : '';
    if (!product_row($id)) fail('notfound', 'این محصول پیدا نشد.', 404);
    q('DELETE FROM products WHERE id = ?', [$id]);
    set_featured($id, false, $me);
    site_saved($me);
}

/* ── فیلترها ── */
function filters_save(array $in): void
{
    $me = need_cap('filters');
    $groups = [];
    $gseen = $oseen = [];
    foreach (array_slice(array_values((array) ($in['filters'] ?? [])), 0, 12) as $g) {
        $g = (array) $g;
        $name = clean($g['name'] ?? '', 60);
        if ($name === '') invalid('برای همه گروه‌ها نام بنویسید یا گروه خالی را حذف کنید.');
        $gid = safe_id($g['id'] ?? null, 'g');
        if (isset($gseen[$gid])) $gid = 'g' . bin2hex(random_bytes(5));
        $gseen[$gid] = true;
        $options = [];
        foreach (array_slice(array_values((array) ($g['options'] ?? [])), 0, 40) as $o) {
            $o = (array) $o;
            $label = clean($o['label'] ?? '', 80);
            if ($label === '') continue;
            $oid = safe_id($o['id'] ?? null, 'o');
            if (isset($oseen[$oid])) $oid = 'o' . bin2hex(random_bytes(5));
            $oseen[$oid] = true;
            $options[] = ['id' => $oid, 'label' => $label, 'desc' => clean_text($o['desc'] ?? '', 500)];
        }
        $groups[] = ['id' => $gid, 'name' => $name, 'options' => $options];
    }
    in_tx(function () use ($groups, $me) {
        doc_set('filters', $groups, (int) $me['id']);
        /* گزینه‌ها و گروه‌های حذف‌شده از محصولات هم برداشته می‌شوند */
        foreach (q('SELECT id, data FROM products')->fetchAll() as $row) {
            $p = (array) jdec($row['data'], []);
            $old = (array) ($p['filters'] ?? []);
            $new = [];
            foreach ($groups as $g) $new[$g['id']] = array_values(array_intersect(array_column($g['options'], 'id'), (array) ($old[$g['id']] ?? [])));
            if ($new !== $old) {
                $p['filters'] = $new;
                q('UPDATE products SET data = ? WHERE id = ?', [jenc($p), $row['id']]);
            }
        }
    });
    site_saved($me);
}

/* ── مقاله‌ها ── */
function articles_save(array $in): void
{
    $me = need_cap('articles');
    $a = $in['article'] ?? null;
    if (!is_array($a)) invalid('اطلاعات مقاله ناقص است.');
    $title = clean($a['title'] ?? '', 200);
    $body = clean_text($a['body'] ?? '', 60000);
    if ($title === '' || $body === '') invalid('عنوان و متن مقاله را بنویسید.');
    $mins = int_or_blank($a['mins'] ?? '');
    $data = [
        'title' => $title, 'tag' => clean($a['tag'] ?? '', 60), 'img' => image_path($a['img'] ?? ''),
        'mins' => $mins !== '' && $mins > 0 ? min($mins, 600) : 1, 'excerpt' => clean_text($a['excerpt'] ?? '', 500), 'body' => $body,
    ];
    $id = is_string($a['id'] ?? null) ? $a['id'] : '';
    $pub = !empty($a['published']) ? 1 : 0;
    $date = is_string($a['date'] ?? null) && strtotime($a['date']) ? gmdate('Y-m-d H:i:s', (int) strtotime($a['date'])) : null;
    if ($id === '') {
        $id = 'a' . next_seq();
        q('INSERT INTO articles (id, published, published_at, data, updated_at) VALUES (?, ?, ?, ?, ?)', [$id, $pub, $date ?? now(), jenc($data), now()]);
    } else {
        $row = q('SELECT published_at FROM articles WHERE id = ?', [$id])->fetch();
        if (!$row) fail('notfound', 'این مقاله پیدا نشد.', 404);
        q('UPDATE articles SET published = ?, published_at = ?, data = ?, updated_at = ? WHERE id = ?', [$pub, $date ?? $row['published_at'], jenc($data), now(), $id]);
    }
    site_saved($me, ['id' => $id]);
}

function articles_flags(array $in): void
{
    $me = need_cap('articles');
    $id = is_string($in['id'] ?? null) ? $in['id'] : '';
    if (q('UPDATE articles SET published = ?, updated_at = ? WHERE id = ?', [!empty($in['published']) ? 1 : 0, now(), $id])->rowCount() === 0
        && !q('SELECT 1 FROM articles WHERE id = ?', [$id])->fetchColumn()) fail('notfound', 'این مقاله پیدا نشد.', 404);
    site_saved($me);
}

function articles_delete(array $in): void
{
    $me = need_cap('articles');
    $id = is_string($in['id'] ?? null) ? $in['id'] : '';
    if (q('DELETE FROM articles WHERE id = ?', [$id])->rowCount() === 0) fail('notfound', 'این مقاله پیدا نشد.', 404);
    site_saved($me);
}

/* ── نمونه کارها ── */
function samples_save(array $in): void
{
    $me = need_cap('samples');
    $list = [];
    $seen = [];
    foreach (array_slice(array_values((array) ($in['samples'] ?? [])), 0, 200) as $s) {
        $s = (array) $s;
        $title = clean($s['title'] ?? '', 120);
        $img = image_path($s['img'] ?? '');
        if ($title === '' || $img === '') invalid('هر نمونه کار باید عنوان و تصویر داشته باشد.');
        $id = safe_id($s['id'] ?? null, 's');
        if (isset($seen[$id])) $id = 's' . bin2hex(random_bytes(5));
        $seen[$id] = true;
        $list[] = ['id' => $id, 'title' => $title, 'tag' => clean($s['tag'] ?? '', 60), 'img' => $img, 'featured' => !empty($s['featured'])];
    }
    doc_set('samples', $list, (int) $me['id']);
    site_saved($me);
}

/* ── متن‌ها و فهرست‌های سایت ── key: featured | faqs | about | contact | experts | clients */
function content_save(array $in): void
{
    $me = need_cap('content');
    $key = is_string($in['key'] ?? null) ? $in['key'] : '';
    $v = $in['value'] ?? null;
    if (!is_array($v)) invalid('اطلاعات این بخش ناقص است.');
    $by = (int) $me['id'];
    $rows = function (array $v, int $max, callable $one): array {
        $out = [];
        $seen = [];
        foreach (array_slice(array_values($v), 0, $max) as $x) {
            $r = $one((array) $x);
            if ($r === null) continue;
            if (isset($seen[$r['id']])) $r['id'] .= bin2hex(random_bytes(3));
            $seen[$r['id']] = true;
            $out[] = $r;
        }
        return $out;
    };
    $settings = (array) doc_get('settings', []);

    if ($key === 'featured') {
        $ids = q('SELECT id FROM products')->fetchAll(PDO::FETCH_COLUMN);
        $list = array_values(array_unique(array_intersect(array_filter($v, 'is_string'), $ids)));
        if (count($list) > HOME_PRODUCTS_MAX) invalid('صفحه اصلی حداکثر ' . fa_digits(HOME_PRODUCTS_MAX) . ' محصول دارد.', 'featured');
        $settings['featuredProducts'] = $list;
        doc_set('settings', $settings, $by);
    } elseif ($key === 'steps') {
        /* توضیح هر کدام از هفت گام سفارش در صفحه اصلی (عنوان گام‌ها ثابت است)؛ خالی یعنی متن پیش‌فرض */
        $steps = [];
        foreach (array_slice(array_values($v), 0, 7) as $x) $steps[] = clean(is_string($x) ? $x : '', 220);
        $settings['steps'] = array_pad($steps, 7, '');
        doc_set('settings', $settings, $by);
    } elseif ($key === 'about') {
        $settings['about'] = ['title' => clean($v['title'] ?? '', 200), 'body' => clean_text($v['body'] ?? '', 10000)];
        doc_set('settings', $settings, $by);
    } elseif ($key === 'contact') {
        $tel = preg_replace('/[^\d+]/', '', digits_en(clean($v['tel'] ?? '', 30)));
        $email = clean($v['email'] ?? '', 120);
        $c = [
            'phone' => clean($v['phone'] ?? '', 40),
            'tel' => preg_match('/^\+?\d{5,15}$/', (string) $tel) ? $tel : '',
            'whatsapp' => (string) preg_replace('/\D/', '', digits_en(clean($v['whatsapp'] ?? '', 30))),
            'email' => $email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : '',
            'address' => clean($v['address'] ?? '', 300),
            'workshop' => clean($v['workshop'] ?? '', 300),
            'hours' => clean_text($v['hours'] ?? '', 500),
        ];
        foreach (['instagram', 'telegram', 'bale', 'eitaa'] as $k) $c[$k] = web_url($v[$k] ?? '');
        $settings['contact'] = $c;
        doc_set('settings', $settings, $by);
    } elseif ($key === 'faqs') {
        doc_set('faqs', $rows($v, 100, function (array $x) {
            $q = clean($x['q'] ?? '', 300);
            $a = clean_text($x['a'] ?? '', 3000);
            return $q === '' || $a === '' ? null : ['id' => safe_id($x['id'] ?? null, 'q'), 'q' => $q, 'a' => $a];
        }), $by);
    } elseif ($key === 'experts') {
        doc_set('experts', $rows($v, 30, function (array $x) {
            $name = clean($x['name'] ?? '', 80);
            if ($name === '') return null;
            $tel = (string) preg_replace('/[^\d+]/', '', digits_en(clean($x['phone'] ?? '', 30)));
            return [
                'id' => safe_id($x['id'] ?? null, 'e'), 'name' => $name, 'role' => clean($x['role'] ?? '', 120), 'scope' => clean($x['scope'] ?? '', 200),
                'phone' => $tel, 'whatsapp' => (string) preg_replace('/\D/', '', digits_en(clean($x['whatsapp'] ?? '', 30))),
            ];
        }), $by);
    } elseif ($key === 'clients') {
        doc_set('clients', $rows($v, 60, 'client_clean'), $by);
    } else {
        invalid('این بخش محتوا شناخته نشد.');
    }
    site_saved($me);
}
