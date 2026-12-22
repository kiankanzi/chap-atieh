<?php
/* چاپ آتیه — درخواست‌های چاپ: ثبت، فهرست، جزئیات، کارهای کارشناس و مشتری، اعلان‌ها.
   مشتری فقط درخواست‌های خودش را می‌بیند؛ طراح فقط درخواست‌های طراحی و بازطراحی را. */
declare(strict_types=1);
defined('ATIEH_API') || exit;

const CLOSED = ['cancelled', 'delivered'];

function request_row(int $id): ?array
{
    $r = $id > 0 ? q('SELECT * FROM requests WHERE id = ?', [$id])->fetch() : false;
    return $r ?: null;
}

function is_staff_view(array $u): bool
{
    return can($u, 'requests', 'requests.design');
}

function request_visible(array $r, array $u): bool
{
    if ((int) $r['user_id'] === (int) $u['id'] || can($u, 'requests')) return true;
    return can($u, 'requests.design') && (int) $r['for_designer'] === 1;
}

/** درخواستی که این کاربر اجازه دیدنش را دارد؛ وگرنه 404 */
function request_for(array $in, array $u): array
{
    $r = request_row((int) ($in['id'] ?? 0));
    if (!$r || !request_visible($r, $u)) fail('notfound', 'این درخواست پیدا نشد.', 404);
    return $r;
}

function users_by_id(array $ids): array
{
    $ids = array_values(array_unique(array_filter(array_map('intval', $ids))));
    if (!$ids) return [];
    $out = [];
    foreach (q('SELECT * FROM users WHERE id IN (' . implode(',', $ids) . ')')->fetchAll() as $u) $out[(int) $u['id']] = $u;
    return $out;
}

function customer_out(array $u): array
{
    return ['id' => (int) $u['id'], 'phone' => $u['phone'], 'first' => $u['first_name'], 'last' => $u['last_name'], 'company' => $u['company'], 'role' => role_of($u)];
}

/**
 * درخواست‌ها به شکل خروجی.
 * $full: با پاسخ‌های فرم و تاریخچه. $staff: با مشخصات مشتری.
 */
function requests_out(array $rows, bool $full, bool $staff): array
{
    if (!$rows) return [];
    $events = [];
    $uids = [];
    if ($staff) $uids = array_column($rows, 'user_id');
    if ($full) {
        $ids = implode(',', array_map('intval', array_column($rows, 'id')));
        foreach (q("SELECT * FROM request_events WHERE request_id IN ($ids) ORDER BY id")->fetchAll() as $e) {
            $events[(int) $e['request_id']][] = $e;
            $uids[] = $e['by_user'];
        }
    }
    $users = users_by_id($uids);
    $out = [];
    foreach ($rows as $r) {
        $id = (int) $r['id'];
        $design = (array) jdec($r['design'], []);
        $o = [
            'id' => $id, 'code' => 'AT-' . $id, 'userId' => (int) $r['user_id'], 'productId' => $r['product_id'], 'productName' => $r['product_name'],
            'status' => $r['status'], 'design' => ['wanted' => !empty($design['wanted'])], 'quote' => jdec($r['quote'], null),
            'createdAt' => iso($r['created_at']), 'updatedAt' => iso($r['updated_at']),
        ];
        if ($staff && isset($users[(int) $r['user_id']])) $o['customer'] = customer_out($users[(int) $r['user_id']]);
        if ($full) {
            $o['answers'] = (array) jdec($r['answers'], []);
            $o['design'] = ['wanted' => !empty($design['wanted']), 'note' => (string) ($design['note'] ?? ''), 'files' => (array) ($design['files'] ?? [])];
            $o['timeline'] = [];
            foreach ($events[$id] ?? [] as $e) {
                $by = $users[(int) $e['by_user']] ?? null;
                $ev = ['at' => iso($e['at']), 'type' => $e['type'], 'by' => $by ? ['id' => (int) $by['id'], 'role' => role_of($by), 'name' => user_name($by)] : null];
                if ($e['status'] !== null) $ev['status'] = $e['status'];
                if ((string) $e['body'] !== '') $ev['text'] = $e['body'];
                if ($e['files'] !== null) $ev['files'] = (array) jdec($e['files'], []);
                $o['timeline'][] = $ev;
            }
        }
        $out[] = $o;
    }
    return $out;
}

function add_event(int $rid, string $type, int $by, array $x = []): void
{
    q('INSERT INTO request_events (request_id, at, type, by_user, status, body, files) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [$rid, now(), $type, $by, $x['status'] ?? null, $x['text'] ?? null, isset($x['files']) ? jenc($x['files']) : null]);
    q('UPDATE requests SET updated_at = ? WHERE id = ?', [now(), $rid]);
}

function add_notice(int $uid, int $rid, string $text): void
{
    q('INSERT INTO notices (user_id, request_id, body, created_at) VALUES (?, ?, ?, ?)', [$uid, $rid, mb_substr($text, 0, 255), now()]);
}

/** فایل‌های بارگذاری‌شده خود کاربر، از فهرست شناسه‌ها؛ هر مورد نادرست خطاست */
function own_files($v, array $u, int $max = MAX_FILES_PER_FIELD): array
{
    if ($v === '' || $v === null) return [];
    if (!is_array($v)) invalid('فهرست فایل‌ها درست نیست.');
    if (count($v) > $max) invalid('حداکثر ' . fa_digits($max) . ' فایل برای هر مورد پذیرفته می‌شود.');
    $out = [];
    foreach ($v as $x) {
        $id = is_array($x) ? ($x['id'] ?? '') : $x;
        if (!is_string($id) || !preg_match('/^[a-f0-9]{32}$/', $id)) invalid('یکی از فایل‌ها بارگذاری نشده است. آن را دوباره انتخاب کنید.');
        $f = q('SELECT id, name, size FROM files WHERE id = ? AND user_id = ? AND done = 1', [$id, $u['id']])->fetch();
        if (!$f) invalid('یکی از فایل‌ها بارگذاری نشده است. آن را دوباره انتخاب کنید.');
        $out[$id] = ['id' => $f['id'], 'name' => $f['name'], 'size' => (int) $f['size']];
    }
    return array_values($out);
}

function link_files(int $rid, array $files): void
{
    foreach ($files as $f) q('INSERT IGNORE INTO request_files (request_id, file_id) VALUES (?, ?)', [$rid, $f['id']]);
}

/** پاسخ‌های مشتری بر اساس فرم همان محصول بررسی و پاک‌سازی می‌شود */
function answers_clean(array $form, $vals, array $u, array &$files): array
{
    if (!is_array($vals)) $vals = [];
    $out = [];
    foreach ($form as $f) {
        $id = $f['id'];
        $type = $f['type'];
        if (in_array($type, OPTION_TYPES, true) && empty($f['options'])) continue; /* فیلد انتخابی بی‌گزینه در فرم نشان داده نمی‌شود */
        $v = $vals[$id] ?? null;
        $bad = function (string $msg) use ($id) { invalid($msg, $id); };
        $need = !empty($f['required']);
        $a = ['id' => $id, 'label' => $f['label'], 'type' => $type];
        switch ($type) {
            case 'number':
                if (is_string($v)) $v = str_replace([',', '٬', ' '], '', digits_en($v));
                if ($v === '' || $v === null) { $v = ''; break; }
                if (!is_numeric($v) || abs((float) $v) > 1e12) $bad('فقط عدد وارد کنید.');
                $v = (float) $v == (int) $v ? (int) $v : (float) $v;
                break;
            case 'select': case 'radio':
                $v = is_string($v) ? $v : '';
                if ($v !== '' && !in_array($v, (array) ($f['options'] ?? []), true)) $bad('یکی از گزینه‌های فهرست را انتخاب کنید.');
                break;
            case 'checks':
                $v = array_values(array_intersect((array) ($f['options'] ?? []), is_array($v) ? array_filter($v, 'is_string') : []));
                break;
            case 'check':
                $v = $v === true || $v === 1 || $v === '1';
                break;
            case 'date':
                $v = is_string($v) ? digits_en(trim($v)) : '';
                if ($v !== '' && !preg_match('~^1[34]\d\d/(0[1-9]|1[0-2])/(0[1-9]|[12]\d|3[01])$~', $v)) $bad('روز، ماه و سال را کامل انتخاب کنید.');
                break;
            case 'file':
                $v = own_files($v, $u);
                foreach ($v as $x) $files[] = $x;
                break;
            case 'size2': case 'size3':
                $n = count(SIZE_DIMS[$type]);
                if ($v === '' || $v === null || $v === []) { $v = ''; }
                else {
                    if (!is_array($v) || count($v) !== $n) $bad('همه بُعدها را با عدد بزرگ‌تر از صفر وارد کنید.');
                    $nums = [];
                    foreach (array_values($v) as $x) {
                        if (is_string($x)) $x = str_replace(['٫', '/'], '.', digits_en($x));
                        if (!is_numeric($x) || (float) $x <= 0 || (float) $x > 1e7) $bad('همه بُعدها را با عدد بزرگ‌تر از صفر وارد کنید.');
                        $nums[] = round((float) $x, 3) == (int) $x ? (int) $x : round((float) $x, 3);
                    }
                    $v = $nums;
                }
                $a['dims'] = (array) ($f['dims'] ?? SIZE_DIMS[$type]);
                $a['unit'] = (string) ($f['unit'] ?? '');
                break;
            case 'textarea':
                $v = clean_text($v, 5000);
                break;
            default:
                $v = clean($v, 500);
        }
        $empty = $v === '' || $v === false || $v === [];
        if ($need && $empty) $bad($type === 'check' ? 'تأیید این گزینه الزامی است.' : 'پر کردن «' . $f['label'] . '» الزامی است.');
        $a['value'] = $v;
        $out[] = $a;
    }
    return $out;
}

/* ── مشتری ── */
function requests_create(array $in): void
{
    $u = need_user();
    if (!$u['profile_done']) fail('profile', 'ابتدا مشخصات حساب خود را کامل کنید.', 403);
    $row = product_row(is_string($in['productId'] ?? null) ? $in['productId'] : '');
    if (!$row || !$row['active']) fail('notfound', 'این محصول دیگر در فهرست نیست.', 404);
    $p = product_out($row);

    $cap = max(1, (int) cfg('limits.requests_per_day', 30));
    if ((int) q('SELECT COUNT(*) FROM requests WHERE user_id = ? AND created_at > ?', [$u['id'], now(-86400)])->fetchColumn() >= $cap) {
        fail('limit', 'امروز بیش از حد درخواست ثبت کرده‌اید. فردا دوباره تلاش کنید یا با ما تماس بگیرید.', 429);
    }

    $files = [];
    $answers = answers_clean((array) ($p['form'] ?? []), $in['answers'] ?? [], $u, $files);
    $design = ['wanted' => false, 'note' => '', 'files' => []];
    $d = (array) ($in['design'] ?? []);
    if (!empty($p['design']['on']) && !empty($d['wanted'])) {
        $note = clean_text($d['note'] ?? '', 3000);
        if ($note === '') invalid('بنویسید چه طرحی می‌خواهید.', 'd-note');
        $design = ['wanted' => true, 'note' => $note, 'files' => own_files($d['files'] ?? [], $u)];
        foreach ($design['files'] as $x) $files[] = $x;
    }

    $rid = in_tx(function () use ($u, $row, $p, $answers, $design, $files) {
        q('INSERT INTO requests (user_id, product_id, product_name, status, for_designer, answers, design, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [$u['id'], $row['id'], $p['name'], 'pending', $design['wanted'] ? 1 : 0, jenc($answers), jenc($design), now(), now()]);
        $rid = (int) db()->lastInsertId();
        link_files($rid, $files);
        add_event($rid, 'created', (int) $u['id']);
        return $rid;
    });
    sms_notify_staff(staff_alert_phones($design['wanted']), 'AT-' . $rid, $p['name'], $u);
    sms_notify_submitted($u, 'AT-' . $rid, $p['name']);
    out(['ok' => true, 'request' => requests_out([request_row($rid)], true, false)[0]]);
}

/** درخواست خود کاربر؛ وگرنه 404 */
function own_request(array $in, array $u): array
{
    $r = request_row((int) ($in['id'] ?? 0));
    if (!$r || (int) $r['user_id'] !== (int) $u['id']) fail('notfound', 'این درخواست پیدا نشد.', 404);
    return $r;
}

function requests_resubmit(array $in): void
{
    $u = need_user();
    $r = own_request($in, $u);
    if ($r['status'] !== 'revision') fail('state', 'این درخواست در انتظار فایل اصلاح‌شده نیست.', 409);
    $files = own_files($in['files'] ?? [], $u);
    if (!$files) invalid('فایل اصلاح‌شده را بارگذاری کنید.', 'fix');
    in_tx(function () use ($r, $u, $files) {
        q("UPDATE requests SET status = 'reviewing' WHERE id = ?", [$r['id']]);
        link_files((int) $r['id'], $files);
        add_event((int) $r['id'], 'resubmit', (int) $u['id'], ['status' => 'reviewing', 'files' => $files]);
    });
    out(['ok' => true, 'request' => requests_out([request_row((int) $r['id'])], true, false)[0]]);
}

function requests_cancel(array $in): void
{
    $u = need_user();
    $r = own_request($in, $u);
    if ($r['status'] !== 'pending') fail('state', 'فقط درخواستی که هنوز بررسی نشده قابل لغو است.', 409);
    in_tx(function () use ($r, $u) {
        q("UPDATE requests SET status = 'cancelled' WHERE id = ?", [$r['id']]);
        add_event((int) $r['id'], 'cancel', (int) $u['id'], ['status' => 'cancelled']);
    });
    out(['ok' => true, 'request' => requests_out([request_row((int) $r['id'])], true, false)[0]]);
}

/** همه درخواست‌ها و اعلان‌های خود کاربر */
function my_route(): void
{
    $u = need_user();
    $rows = q('SELECT * FROM requests WHERE user_id = ? ORDER BY id DESC LIMIT 300', [$u['id']])->fetchAll();
    $notices = [];
    foreach (q('SELECT * FROM notices WHERE user_id = ? ORDER BY id DESC LIMIT 100', [$u['id']])->fetchAll() as $n) {
        $notices[] = ['id' => (int) $n['id'], 'requestId' => $n['request_id'] === null ? null : (int) $n['request_id'], 'text' => $n['body'], 'at' => iso($n['created_at']), 'read' => (bool) $n['is_read']];
    }
    out(['ok' => true, 'requests' => requests_out($rows, true, false), 'notices' => $notices]);
}

function request_route(): void
{
    $u = need_user();
    $r = request_for($_GET, $u);
    out(['ok' => true, 'request' => requests_out([$r], true, is_staff_view($u))[0]]);
}

function notices_read(array $in): void
{
    $u = need_user();
    if (!empty($in['all'])) q('UPDATE notices SET is_read = 1 WHERE user_id = ?', [$u['id']]);
    else q('UPDATE notices SET is_read = 1 WHERE user_id = ? AND id = ?', [$u['id'], (int) ($in['id'] ?? 0)]);
    out(['ok' => true]);
}

/* ── کارشناس ── */
/** پس از هر کار کارشناس: اعلان در پنل مشتری و پیامک (اگر برای این نوع کار روشن باشد). $kind: status، revision، quote یا note */
function staff_done(array $r, array $u, string $notice, string $smsStatus, string $kind): void
{
    add_notice((int) $r['user_id'], (int) $r['id'], $notice);
    $c = users_by_id([$r['user_id']])[(int) $r['user_id']] ?? null;
    if ($c) sms_notify_customer($c, 'AT-' . $r['id'], (string) $r['product_name'], $smsStatus, $kind);
    out(['ok' => true, 'request' => requests_out([request_row((int) $r['id'])], true, true)[0]]);
}

function requests_status(array $in): void
{
    $u = need_cap('requests');
    $r = request_for($in, $u);
    $st = is_string($in['status'] ?? null) ? $in['status'] : '';
    $text = clean_text($in['text'] ?? '', 2000);
    if (!isset(STATUSES[$st])) invalid('وضعیت تازه را انتخاب کنید.', 'status');
    if ($st === $r['status'] && $text === '') fail('same', 'وضعیت تغییری نکرده است.', 409);
    if ($st === 'revision' && $text === '') invalid('برای بازطراحی بنویسید چه چیزی باید اصلاح شود.', 'text');
    in_tx(function () use ($r, $u, $st, $text) {
        q('UPDATE requests SET status = ?, for_designer = GREATEST(for_designer, ?) WHERE id = ?', [$st, $st === 'revision' ? 1 : 0, $r['id']]);
        add_event((int) $r['id'], $st === 'revision' ? 'revision' : 'status', (int) $u['id'], ['status' => $st, 'text' => $text]);
    });
    if ($st === $r['status']) {
        /* وضعیت همان ماند و فقط پیامی نوشته شد: برای مشتری مثل یادداشت است */
        staff_done($r, $u, 'یادداشت تازه‌ای برای درخواست AT-' . $r['id'] . ' ثبت شد.', 'یادداشت تازه کارشناس', 'note');
    } else {
        staff_done($r, $u, 'وضعیت درخواست AT-' . $r['id'] . ' به «' . STATUSES[$st] . '» تغییر کرد.', STATUSES[$st], $st === 'revision' ? 'revision' : 'status');
    }
}

function requests_quote(array $in): void
{
    $u = need_cap('requests');
    $r = request_for($in, $u);
    $amount = int_or_blank($in['amount'] ?? '');
    $days = int_or_blank($in['days'] ?? '');
    if (!($amount > 0)) invalid('مبلغ را به تومان وارد کنید.', 'amount');
    if ($days !== '' && $days > 3650) $days = '';
    $quote = ['amount' => $amount, 'days' => $days === 0 ? '' : $days, 'note' => clean_text($in['note'] ?? '', 1000), 'at' => iso(now())];
    $text = 'مبلغ ' . fa_num($amount) . ' تومان' . ($quote['days'] !== '' ? '، تحویل ' . fa_digits($quote['days']) . ' روز کاری' : '');
    in_tx(function () use ($r, $u, $quote, $text) {
        q('UPDATE requests SET quote = ? WHERE id = ?', [jenc($quote), $r['id']]);
        add_event((int) $r['id'], 'quote', (int) $u['id'], ['text' => $text]);
    });
    staff_done($r, $u, 'پیش‌فاکتور درخواست AT-' . $r['id'] . ' ثبت شد.', 'پیش‌فاکتور ثبت شد', 'quote');
}

function requests_revision(array $in): void
{
    $u = need_cap('requests', 'requests.design');
    $r = request_for($in, $u);
    if (in_array($r['status'], CLOSED, true)) fail('state', 'این درخواست بسته شده است.', 409);
    $text = clean_text($in['text'] ?? '', 2000);
    if ($text === '') invalid('بنویسید چه چیزی باید اصلاح شود.', 'text');
    in_tx(function () use ($r, $u, $text) {
        q("UPDATE requests SET status = 'revision', for_designer = 1 WHERE id = ?", [$r['id']]);
        add_event((int) $r['id'], 'revision', (int) $u['id'], ['status' => 'revision', 'text' => $text]);
    });
    staff_done($r, $u, 'برای درخواست AT-' . $r['id'] . ' بازطراحی خواسته شده است.', STATUSES['revision'], 'revision');
}

function requests_note(array $in): void
{
    $u = need_cap('requests', 'requests.design');
    $r = request_for($in, $u);
    $text = clean_text($in['text'] ?? '', 2000);
    if ($text === '') invalid('متن یادداشت را بنویسید.', 'text');
    add_event((int) $r['id'], 'note', (int) $u['id'], ['text' => $text]);
    staff_done($r, $u, 'یادداشت تازه‌ای برای درخواست AT-' . $r['id'] . ' ثبت شد.', 'یادداشت تازه کارشناس', 'note');
}

/** شرط دیده‌شدن درخواست‌ها برای این کارمند */
function staff_scope(array $u): string
{
    return can($u, 'requests') ? '1' : 'r.for_designer = 1';
}

function status_counts(array $u): array
{
    $counts = array_fill_keys(array_keys(STATUSES), 0);
    foreach (q('SELECT r.status, COUNT(*) n FROM requests r WHERE ' . staff_scope($u) . ' GROUP BY r.status')->fetchAll() as $c) {
        if (isset($counts[$c['status']])) $counts[$c['status']] = (int) $c['n'];
    }
    return $counts;
}

/** فهرست درخواست‌ها برای کارکنان: ?status=&q=&limit=&offset= */
function admin_requests(): void
{
    $u = need_cap('requests', 'requests.design');
    $where = [staff_scope($u)];
    $args = [];
    $st = is_string($_GET['status'] ?? null) ? $_GET['status'] : '';
    if (isset(STATUSES[$st])) { $where[] = 'r.status = ?'; $args[] = $st; }
    $term = clean(digits_en(is_string($_GET['q'] ?? null) ? $_GET['q'] : ''), 60);
    if ($term !== '') {
        $like = '%' . addcslashes($term, '%_\\') . '%';
        $where[] = "(r.product_name LIKE ? OR u.phone LIKE ? OR CONCAT(u.first_name, ' ', u.last_name) LIKE ? OR u.company LIKE ? OR CONCAT('AT-', r.id) LIKE ?)";
        array_push($args, $like, $like, $like, $like, $like);
    }
    $limit = max(1, min(500, (int) ($_GET['limit'] ?? 200)));
    $offset = max(0, (int) ($_GET['offset'] ?? 0));
    $sql = ' FROM requests r JOIN users u ON u.id = r.user_id WHERE ' . implode(' AND ', $where);
    $total = (int) q('SELECT COUNT(*)' . $sql, $args)->fetchColumn();
    $rows = q('SELECT r.*' . $sql . " ORDER BY r.updated_at DESC, r.id DESC LIMIT $limit OFFSET $offset", $args)->fetchAll();
    out(['ok' => true, 'requests' => requests_out($rows, false, true), 'total' => $total, 'counts' => status_counts($u)]);
}

/** خلاصه داشبورد مدیریت */
function admin_summary(): void
{
    $u = need_cap('requests', 'requests.design', 'products', 'filters', 'users', 'articles', 'samples', 'content');
    $o = ['ok' => true];
    if (is_staff_view($u)) {
        $o['counts'] = status_counts($u);
        $rows = q('SELECT r.* FROM requests r WHERE ' . staff_scope($u) . ' ORDER BY r.updated_at DESC, r.id DESC LIMIT 5')->fetchAll();
        $o['recent'] = requests_out($rows, false, true);
    }
    if (can($u, 'users')) {
        $customers = 0;
        foreach (q('SELECT phone, role FROM users')->fetchAll() as $x) if (role_of($x) === 'customer') $customers++;
        $o['customers'] = $customers;
    }
    out($o);
}
