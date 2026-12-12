<?php
/* چاپ آتیه — هسته سرور: تنظیمات، پایگاه داده، ورودی و خروجی */
declare(strict_types=1);
defined('ATIEH_API') || exit;

const SCHEMA_VERSION = 2;
const ROLES = ['admin', 'sales', 'designer', 'content', 'customer'];
/* دسترسی هر نقش؛ همین فهرست در پاسخ site هم به سایت داده می‌شود */
const ROLE_CAPS = [
    'admin' => ['requests', 'products', 'filters', 'users', 'users.edit', 'articles', 'samples', 'content'],
    'sales' => ['requests', 'users'],
    'designer' => ['requests.design'],
    'content' => ['products', 'filters', 'articles', 'samples', 'content'],
    'customer' => [],
];
const ROLE_LABELS = ['admin' => 'مدیر کل', 'sales' => 'کارشناس فروش', 'designer' => 'طراح', 'content' => 'مدیر محتوا', 'customer' => 'مشتری'];
const STATUSES = [
    'pending' => 'در انتظار بررسی', 'reviewing' => 'در حال بررسی', 'revision' => 'نیاز به بازطراحی', 'approved' => 'تأیید شده',
    'printing' => 'در حال چاپ', 'delivered' => 'تحویل شده', 'cancelled' => 'لغو شده',
];

/** مقدار یک تنظیم از config.php؛ کلید تودرتو با نقطه نوشته می‌شود: cfg('otp.ttl', 120) */
function cfg(string $key, $default = null)
{
    static $c = null;
    if ($c === null) {
        $file = __DIR__ . '/../config.php';
        $c = is_file($file) ? require $file : [];
        if (!is_array($c)) $c = [];
    }
    $v = $c;
    foreach (explode('.', $key) as $k) {
        if (!is_array($v) || !array_key_exists($k, $v)) return $default;
        $v = $v[$k];
    }
    return $v;
}

function configured(): bool
{
    return is_file(__DIR__ . '/../config.php');
}

/* همه زمان‌ها به وقت جهانی (UTC) ذخیره می‌شوند */
function now(int $offset = 0): string
{
    return gmdate('Y-m-d H:i:s', time() + $offset);
}

function ts(string $utc): int
{
    return (int) strtotime($utc . ' UTC');
}

function iso(?string $utc): ?string
{
    return $utc ? gmdate('Y-m-d\TH:i:s\Z', ts($utc)) : null;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $d = (array) cfg('db', []);
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $d['host'] ?? 'localhost', (int) ($d['port'] ?? 3306), $d['name'] ?? '');
    $pdo = new PDO($dsn, (string) ($d['user'] ?? ''), (string) ($d['pass'] ?? ''), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    migrate($pdo);
    return $pdo;
}

/** ساخت جدول‌ها در اولین اجرا */
function migrate(PDO $pdo): void
{
    try {
        $v = $pdo->query("SELECT v FROM meta WHERE k = 'schema'")->fetchColumn();
    } catch (PDOException $e) {
        $v = false;
    }
    if ($v !== false && (int) $v >= SCHEMA_VERSION) return;
    $sql = preg_replace('/^\s*--.*$/m', '', (string) file_get_contents(__DIR__ . '/../schema.sql'));
    foreach (array_filter(array_map('trim', explode(';', $sql))) as $one) $pdo->exec($one);
    $pdo->prepare("REPLACE INTO meta (k, v) VALUES ('schema', ?)")->execute([(string) SCHEMA_VERSION]);
}

function q(string $sql, array $args = []): PDOStatement
{
    $st = db()->prepare($sql);
    $st->execute($args);
    return $st;
}

/** کلید محرمانه سرور برای درهم‌سازی کدها؛ یک بار ساخته و در پایگاه داده نگه داشته می‌شود */
function secret(): string
{
    static $s = null;
    if ($s) return $s;
    q("INSERT IGNORE INTO meta (k, v) VALUES ('secret', ?)", [bin2hex(random_bytes(32))]);
    return $s = (string) q("SELECT v FROM meta WHERE k = 'secret'")->fetchColumn();
}

function out(array $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $error, string $message, int $status = 400, array $extra = []): void
{
    out(['ok' => false, 'error' => $error, 'message' => $message] + $extra, $status);
}

function is_https(): bool
{
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') return true;
    return cfg('trust_proxy', false) && strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
}

function client_ip(): string
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
    if (cfg('trust_proxy', false)) {
        foreach (['HTTP_CF_CONNECTING_IP', 'HTTP_AR_REAL_IP', 'HTTP_X_REAL_IP', 'HTTP_X_FORWARDED_FOR'] as $h) {
            if (empty($_SERVER[$h])) continue;
            $c = trim(explode(',', (string) $_SERVER[$h])[0]);
            if (filter_var($c, FILTER_VALIDATE_IP)) return $c;
        }
    }
    return $ip;
}

/** درخواست‌های تغییردهنده باید POST باشند و از خود سایت آمده باشند */
function guard_post(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail('method', 'این نشانی فقط درخواست POST می‌پذیرد.', 405);
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'atieh') fail('origin', 'درخواست نامعتبر است.', 403);
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== preg_replace('/:\d+$/', '', (string) ($_SERVER['HTTP_HOST'] ?? ''))) {
        fail('origin', 'درخواست نامعتبر است.', 403);
    }
}

/** بدنه JSON درخواست‌های POST */
function input(int $max = 20000): array
{
    guard_post();
    $raw = (string) file_get_contents('php://input', false, null, 0, $max + 1);
    if (strlen($raw) > $max) fail('size', 'درخواست بیش از اندازه بزرگ است.', 413);
    $j = json_decode($raw !== '' ? $raw : '{}', true);
    return is_array($j) ? $j : [];
}

function digits_en(string $s): string
{
    return strtr($s, [
        '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4', '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
        '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4', '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
    ]);
}

/** شماره موبایل ایران به شکل 09xxxxxxxxx؛ اگر درست نباشد null */
function norm_phone($v): ?string
{
    if (!is_string($v) && !is_int($v)) return null;
    $s = (string) preg_replace('/[\s\-()]+/u', '', digits_en((string) $v));
    if (preg_match('/^9\d{9}$/', $s)) $s = '0' . $s;
    $s = (string) preg_replace('/^(\+98|0098|98)(?=9\d{9}$)/', '0', $s);
    return preg_match('/^09\d{9}$/', $s) ? $s : null;
}

/** متن کوتاه پاک‌شده با سقف طول */
function clean($v, int $max): string
{
    $s = is_string($v) ? trim((string) preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v)) : '';
    return mb_substr($s, 0, $max);
}

/** متن چندخطی پاک‌شده با سقف طول */
function clean_text($v, int $max): string
{
    $s = is_string($v) ? trim((string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/u', ' ', str_replace("\r", '', $v))) : '';
    return mb_substr($s, 0, $max);
}

function fa_digits($v): string
{
    return strtr((string) $v, ['0' => '۰', '1' => '۱', '2' => '۲', '3' => '۳', '4' => '۴', '5' => '۵', '6' => '۶', '7' => '۷', '8' => '۸', '9' => '۹']);
}

/** عدد با جداکننده هزارگان فارسی */
function fa_num($n): string
{
    return fa_digits(number_format((float) $n, 0, '.', '٬'));
}

function jenc($v): string
{
    return (string) json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

function jdec(?string $s, $default = [])
{
    $v = $s === null || $s === '' ? null : json_decode($s, true);
    return $v === null ? $default : $v;
}

/** شناسه کوتاه و بی‌خطر؛ اگر مقدار داده‌شده درست نباشد یکی ساخته می‌شود */
function safe_id($v, string $prefix): string
{
    return is_string($v) && preg_match('/^[A-Za-z0-9_-]{1,40}$/', $v) ? $v : $prefix . bin2hex(random_bytes(5));
}

/** شماره بعدی برای شناسه محصول و مقاله */
function next_seq(): int
{
    q("INSERT IGNORE INTO meta (k, v) VALUES ('seq', '1003')");
    q("UPDATE meta SET v = LAST_INSERT_ID(CAST(v AS UNSIGNED) + 1) WHERE k = 'seq'");
    return (int) db()->lastInsertId();
}

function doc_get(string $k, $default = [])
{
    $v = q('SELECT v FROM docs WHERE k = ?', [$k])->fetchColumn();
    return $v === false ? $default : jdec((string) $v, $default);
}

function doc_set(string $k, $v, ?int $by = null): void
{
    q('REPLACE INTO docs (k, v, updated_at, updated_by) VALUES (?, ?, ?, ?)', [$k, jenc($v), now(), $by]);
}

function in_tx(callable $fn)
{
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $r = $fn();
        $pdo->commit();
        return $r;
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}

/** اندازه‌های php.ini مثل 8M به بایت */
function ini_bytes(string $key): int
{
    $v = trim((string) ini_get($key));
    if ($v === '' || $v === '-1') return 0;
    $n = (float) $v;
    $u = strtolower(substr($v, -1));
    if ($u === 'g') $n *= 1073741824; elseif ($u === 'm') $n *= 1048576; elseif ($u === 'k') $n *= 1024;
    return (int) $n;
}
