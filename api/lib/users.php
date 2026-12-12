<?php
/* چاپ آتیه — کاربران در پنل مدیریت: فهرست، مشخصات، ثبت کاربر و تعیین نقش */
declare(strict_types=1);
defined('ATIEH_API') || exit;

/** فهرست کاربران: ?q=&role=&limit=&offset= */
function admin_users(): void
{
    need_cap('users');
    $args = [];
    $where = '1';
    $term = clean(digits_en(is_string($_GET['q'] ?? null) ? $_GET['q'] : ''), 60);
    if ($term !== '') {
        $like = '%' . addcslashes($term, '%_\\') . '%';
        $where = "(phone LIKE ? OR CONCAT(first_name, ' ', last_name) LIKE ? OR company LIKE ?)";
        $args = [$like, $like, $like];
    }
    $role = is_string($_GET['role'] ?? null) ? $_GET['role'] : '';
    $reqs = [];
    foreach (q('SELECT user_id, COUNT(*) n FROM requests GROUP BY user_id')->fetchAll() as $r) $reqs[(int) $r['user_id']] = (int) $r['n'];

    /* نقش ممکن است از تنظیمات سرور بیاید، پس شمارش و فیلتر نقش این‌جا انجام می‌شود */
    $counts = array_fill_keys(ROLES, 0);
    $list = [];
    foreach (q("SELECT * FROM users WHERE $where ORDER BY id DESC LIMIT 5000", $args)->fetchAll() as $u) {
        $o = user_public($u) + ['requests' => $reqs[(int) $u['id']] ?? 0];
        $counts[$o['role']]++;
        if ($role === '' || $o['role'] === $role) $list[] = $o;
    }
    $limit = max(1, min(1000, (int) ($_GET['limit'] ?? 500)));
    $offset = max(0, (int) ($_GET['offset'] ?? 0));
    out(['ok' => true, 'users' => array_slice($list, $offset, $limit), 'total' => count($list), 'counts' => $counts]);
}

function admin_user(): void
{
    $me = need_cap('users');
    $u = q('SELECT * FROM users WHERE id = ?', [(int) ($_GET['id'] ?? 0)])->fetch();
    if (!$u) fail('notfound', 'این کاربر پیدا نشد.', 404);
    $rows = can($me, 'requests') ? q('SELECT * FROM requests WHERE user_id = ? ORDER BY updated_at DESC, id DESC LIMIT 300', [$u['id']])->fetchAll() : [];
    $n = (int) q('SELECT COUNT(*) FROM requests WHERE user_id = ?', [$u['id']])->fetchColumn();
    out(['ok' => true, 'user' => user_public($u) + ['requests' => $n], 'requests' => requests_out($rows, false, true)]);
}

function admin_users_create(array $in): void
{
    $me = need_cap('users');
    $phone = norm_phone($in['phone'] ?? null);
    if (!$phone) invalid('شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.', 'phone');
    $first = clean($in['first'] ?? '', 60);
    $last = clean($in['last'] ?? '', 60);
    if ($first === '' || $last === '') invalid('نام و نام خانوادگی را وارد کنید.', 'first');
    $role = 'customer';
    if (can($me, 'users.edit') && in_array($in['role'] ?? '', ROLES, true)) $role = $in['role'];
    if (q('SELECT 1 FROM users WHERE phone = ?', [$phone])->fetchColumn()) fail('exists', 'کاربری با این شماره قبلاً ثبت شده است.', 409, ['field' => 'phone']);
    q('INSERT INTO users (phone, first_name, last_name, role, created_at) VALUES (?, ?, ?, ?, ?)', [$phone, $first, $last, $role, now()]);
    out(['ok' => true, 'user' => user_public(q('SELECT * FROM users WHERE phone = ?', [$phone])->fetch()) + ['requests' => 0]]);
}

function admin_users_role(array $in): void
{
    $me = need_cap('users.edit');
    $u = q('SELECT * FROM users WHERE id = ?', [(int) ($in['id'] ?? 0)])->fetch();
    if (!$u) fail('notfound', 'این کاربر پیدا نشد.', 404);
    if ((int) $u['id'] === (int) $me['id']) fail('self', 'نقش خودتان را نمی‌توانید تغییر دهید.', 409);
    if (staff_role($u['phone']) !== null) fail('locked', 'نقش این کاربر در فایل تنظیمات سرور تعیین شده است و از این‌جا تغییر نمی‌کند.', 409);
    if (!in_array($in['role'] ?? '', ROLES, true)) invalid('نقش را انتخاب کنید.', 'role');
    q('UPDATE users SET role = ? WHERE id = ?', [$in['role'], $u['id']]);
    out(['ok' => true, 'user' => user_public(q('SELECT * FROM users WHERE id = ?', [$u['id']])->fetch())]);
}
