<?php
/* چاپ آتیه — ورود با کد یک‌بارمصرف: درخواست کد، تأیید کد، نشست کاربر، مشخصات */
declare(strict_types=1);
defined('ATIEH_API') || exit;

const SESSION_COOKIE = 'atieh_sid';
const GENDERS = ['زن', 'مرد', 'ترجیح می‌دهم نگویم'];

function otp_cfg(): array
{
    $o = (array) cfg('otp', []);
    return [
        'digits' => max(4, min(8, (int) ($o['digits'] ?? 5))),
        'ttl' => max(30, (int) ($o['ttl'] ?? 120)),
        'wait' => max(10, (int) ($o['wait'] ?? 60)),
        'max_attempts' => max(1, (int) ($o['max_attempts'] ?? 5)),
        'per_phone_hour' => max(1, (int) ($o['per_phone_hour'] ?? 5)),
        'per_phone_day' => max(1, (int) ($o['per_phone_day'] ?? 10)),
        'per_ip_hour' => max(1, (int) ($o['per_ip_hour'] ?? 30)),
        'per_day_total' => max(1, (int) ($o['per_day_total'] ?? 2000)),
    ];
}

/* کد هرگز خام ذخیره نمی‌شود؛ فقط اثر آن با کلید محرمانه سرور */
function code_hash(string $phone, string $code): string
{
    return hash_hmac('sha256', $phone . ':' . $code, secret());
}

/** نقشی که در فهرست staff تنظیمات برای این شماره نوشته شده؛ اگر نباشد null */
function staff_role(string $phone): ?string
{
    foreach ((array) cfg('staff', []) as $p => $role) {
        if (norm_phone((string) $p) === $phone && in_array($role, ROLES, true)) return $role;
    }
    return null;
}

/** نقش کاربر: اگر شماره در فهرست staff تنظیمات باشد همان، وگرنه نقش ثبت‌شده در پایگاه داده */
function role_of(array $u): string
{
    return staff_role($u['phone']) ?? (in_array($u['role'], ROLES, true) ? $u['role'] : 'customer');
}

function caps_of(?array $u): array
{
    return $u ? ROLE_CAPS[role_of($u)] : [];
}

function can(?array $u, string ...$caps): bool
{
    return (bool) array_intersect($caps, caps_of($u));
}

function user_name(array $u): string
{
    return trim($u['first_name'] . ' ' . $u['last_name']);
}

function user_public(array $u): array
{
    return [
        'id' => (int) $u['id'],
        'phone' => $u['phone'],
        'first' => $u['first_name'],
        'last' => $u['last_name'],
        'gender' => $u['gender'],
        'dob' => $u['dob'],
        'email' => $u['email'],
        'company' => $u['company'],
        'city' => $u['city'],
        'address' => $u['address'],
        'role' => role_of($u),
        'roleLocked' => staff_role($u['phone']) !== null,
        'profileDone' => (bool) $u['profile_done'],
        'createdAt' => iso($u['created_at']),
        'lastLoginAt' => iso($u['last_login_at']),
    ];
}

/** کاربر واردشده، با دسترسی‌ها و ورودهای اخیرش */
function me_public(array $u): array
{
    $logins = q('SELECT at FROM logins WHERE user_id = ? ORDER BY id DESC LIMIT 8', [$u['id']])->fetchAll(PDO::FETCH_COLUMN);
    return user_public($u) + ['caps' => caps_of($u), 'logins' => array_map('iso', $logins)];
}

function session_cookie(string $value, int $expires): void
{
    setcookie(SESSION_COOKIE, $value, [
        'expires' => $expires, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Lax',
    ]);
}

function session_token(): ?string
{
    $t = (string) ($_COOKIE[SESSION_COOKIE] ?? '');
    return preg_match('/^[a-f0-9]{64}$/', $t) ? $t : null;
}

function current_user(): ?array
{
    $t = session_token();
    if (!$t) return null;
    $u = q('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?', [hash('sha256', $t), now()])->fetch();
    return $u ?: null;
}

/** کاربر واردشده؛ اگر کسی وارد نشده باشد پاسخ 401 */
function need_user(): array
{
    static $u = false;
    if ($u === false) $u = configured() ? current_user() : null;
    if (!$u) fail('auth', 'ابتدا وارد حساب خود شوید.', 401);
    return $u;
}

/** کاربر واردشده با دست‌کم یکی از این دسترسی‌ها؛ وگرنه پاسخ 403 */
function need_cap(string ...$caps): array
{
    $u = need_user();
    if (!can($u, ...$caps)) fail('forbidden', 'نقش کاربری شما اجازه این کار را ندارد.', 403);
    return $u;
}

/* ── درخواست کد ── */
function auth_request(array $in): void
{
    $phone = norm_phone($in['phone'] ?? null);
    if (!$phone) fail('phone', 'شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.');
    if (!sms_ready()) fail('setup', 'ورود با پیامک هنوز راه‌اندازی نشده است.', 503);

    $o = otp_cfg();
    $ip = client_ip();
    /* قفل روی نشانی و شماره، تا درخواست‌های هم‌زمان از سقف‌ها رد نشوند */
    foreach (['atieh_ip_' . md5($ip), 'atieh_ph_' . $phone] as $name) {
        if ((int) q('SELECT GET_LOCK(?, 5)', [$name])->fetchColumn() !== 1) fail('busy', 'سامانه شلوغ است. چند لحظه دیگر دوباره تلاش کنید.', 503);
    }

    $last = q('SELECT created_at FROM otp_codes WHERE phone = ? ORDER BY id DESC LIMIT 1', [$phone])->fetchColumn();
    if ($last && ($left = $o['wait'] - (time() - ts((string) $last))) > 0) {
        fail('wait', 'کد قبلی تازه فرستاده شده است. کمی صبر کنید.', 429, ['wait' => $left, 'digits' => $o['digits']]);
    }
    $count = function (string $where, array $args): int {
        return (int) q("SELECT COUNT(*) FROM otp_codes WHERE $where", $args)->fetchColumn();
    };
    if ($count('phone = ? AND created_at > ?', [$phone, now(-3600)]) >= $o['per_phone_hour']
        || $count('phone = ? AND created_at > ?', [$phone, now(-86400)]) >= $o['per_phone_day']) {
        fail('limit', 'برای این شماره بیش از حد کد درخواست شده است. بعداً دوباره تلاش کنید.', 429);
    }
    if ($count('ip = ? AND created_at > ?', [$ip, now(-3600)]) >= $o['per_ip_hour']) {
        fail('limit', 'از این دستگاه بیش از حد کد درخواست شده است. ساعتی دیگر دوباره تلاش کنید.', 429);
    }
    if ($count('created_at > ?', [now(-86400)]) >= $o['per_day_total']) {
        error_log('[atieh] سقف روزانه پیامک پر شد (otp.per_day_total)');
        fail('busy', 'ورود موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.', 503);
    }

    $code = (string) random_int(10 ** ($o['digits'] - 1), 10 ** $o['digits'] - 1);
    q('INSERT INTO otp_codes (phone, code_hash, ip, created_at, expires_at) VALUES (?, ?, ?, ?, ?)', [$phone, code_hash($phone, $code), $ip, now(), now($o['ttl'])]);
    $id = (int) db()->lastInsertId();

    $sent = sms_send_code($phone, $code);
    if (!$sent['ok']) {
        q('DELETE FROM otp_codes WHERE id = ?', [$id]);
        error_log('[atieh] ارسال پیامک ناموفق: ' . ($sent['detail'] ?? ''));
        fail('sms', 'ارسال پیامک ممکن نشد. چند دقیقه دیگر دوباره تلاش کنید یا با ما تماس بگیرید.', 502);
    }

    /* پاک‌سازی گاه‌به‌گاه ردیف‌های کهنه */
    if (random_int(1, 40) === 1) {
        q('DELETE FROM otp_codes WHERE created_at < ?', [now(-3 * 86400)]);
        q('DELETE FROM sessions WHERE expires_at < ?', [now()]);
    }
    out(['ok' => true, 'wait' => $o['wait'], 'ttl' => $o['ttl'], 'digits' => $o['digits']]);
}

/* ── تأیید کد و ساخت نشست ── */
function auth_verify(array $in): void
{
    $phone = norm_phone($in['phone'] ?? null);
    $code = is_string($in['code'] ?? null) || is_int($in['code'] ?? null) ? (string) preg_replace('/\s+/u', '', digits_en((string) $in['code'])) : '';
    if (!$phone || !preg_match('/^\d{4,8}$/', $code)) fail('code', 'کد وارد شده درست نیست.');

    $o = otp_cfg();
    $row = q('SELECT * FROM otp_codes WHERE phone = ? ORDER BY id DESC LIMIT 1', [$phone])->fetch();
    if (!$row || (int) $row['used'] === 1) fail('nocode', 'ابتدا کد تأیید بگیرید.');
    if (ts($row['expires_at']) < time()) fail('expired', 'این کد منقضی شده است. کد تازه بگیرید.');
    /* شمارش تلاش پیش از مقایسه و در یک گام، تا تلاش‌های هم‌زمان هم شمرده شوند */
    if (q('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ? AND attempts < ?', [$row['id'], $o['max_attempts']])->rowCount() === 0) {
        fail('locked', 'تعداد تلاش‌ها بیش از حد مجاز شد. کد تازه بگیرید.', 429);
    }
    if (!hash_equals($row['code_hash'], code_hash($phone, $code))) {
        fail('code', 'کد وارد شده درست نیست.', 400, ['left' => max(0, $o['max_attempts'] - (int) $row['attempts'] - 1)]);
    }
    q('UPDATE otp_codes SET used = 1 WHERE id = ?', [$row['id']]);

    q('INSERT IGNORE INTO users (phone, created_at) VALUES (?, ?)', [$phone, now()]);
    q('UPDATE users SET last_login_at = ? WHERE phone = ?', [now(), $phone]);
    $u = q('SELECT * FROM users WHERE phone = ?', [$phone])->fetch();
    q('INSERT INTO logins (user_id, at) VALUES (?, ?)', [$u['id'], now()]);

    $days = max(1, (int) cfg('session_days', 30));
    $token = bin2hex(random_bytes(32));
    q('INSERT INTO sessions (token_hash, user_id, created_at, expires_at, ip, agent) VALUES (?, ?, ?, ?, ?, ?)',
        [hash('sha256', $token), $u['id'], now(), now($days * 86400), client_ip(), mb_substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255)]);
    session_cookie($token, time() + $days * 86400);
    out(['ok' => true, 'user' => me_public($u)]);
}

function auth_me(): void
{
    $u = configured() ? current_user() : null;
    out(['ok' => true, 'user' => $u ? me_public($u) : null]);
}

/* ── تکمیل یا ویرایش مشخصات ── */
function auth_profile(array $in): void
{
    $u = need_user();

    $first = clean($in['first'] ?? '', 60);
    $last = clean($in['last'] ?? '', 60);
    $gender = clean($in['gender'] ?? '', 30);
    $dob = digits_en(clean($in['dob'] ?? '', 10));
    $email = clean($in['email'] ?? '', 120);
    if ($first === '' || $last === '') fail('profile', 'نام و نام خانوادگی را وارد کنید.');
    /* جنسیت و تاریخ تولد اختیاری‌اند؛ اگر داده شوند باید درست باشند */
    if ($gender !== '' && !in_array($gender, GENDERS, true)) fail('profile', 'جنسیت را از گزینه‌ها انتخاب کنید.');
    if ($dob !== '' && !preg_match('~^1[34]\d\d/(0[1-9]|1[0-2])/(0[1-9]|[12]\d|3[01])$~', $dob)) fail('profile', 'تاریخ تولد درست نیست.');
    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) fail('profile', 'نشانی ایمیل درست نیست.');

    q('UPDATE users SET first_name = ?, last_name = ?, gender = ?, dob = ?, email = ?, company = ?, city = ?, address = ?, profile_done = 1 WHERE id = ?',
        [$first, $last, $gender, $dob, $email, clean($in['company'] ?? '', 120), clean($in['city'] ?? '', 60), clean($in['address'] ?? '', 255), $u['id']]);
    out(['ok' => true, 'user' => me_public(q('SELECT * FROM users WHERE id = ?', [$u['id']])->fetch())]);
}

function auth_logout(): void
{
    if (configured() && ($t = session_token())) q('DELETE FROM sessions WHERE token_hash = ?', [hash('sha256', $t)]);
    session_cookie('', time() - 3600);
    out(['ok' => true]);
}
