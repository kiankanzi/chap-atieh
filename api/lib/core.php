<?php
/* چاپ آتیه — هسته سرور: تنظیمات، پایگاه داده، ورودی و خروجی */
declare(strict_types=1);
defined('ATIEH_API') || exit;

const SCHEMA_VERSION = 1;
const ROLES = ['admin', 'sales', 'designer', 'content', 'customer'];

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

/** بدنه JSON درخواست‌های POST. درخواست باید از خود سایت آمده باشد. */
function input(): array
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail('method', 'این نشانی فقط درخواست POST می‌پذیرد.', 405);
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'atieh') fail('origin', 'درخواست نامعتبر است.', 403);
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== preg_replace('/:\d+$/', '', (string) ($_SERVER['HTTP_HOST'] ?? ''))) {
        fail('origin', 'درخواست نامعتبر است.', 403);
    }
    $raw = (string) file_get_contents('php://input');
    if (strlen($raw) > 20000) fail('size', 'درخواست بیش از اندازه بزرگ است.', 413);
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
