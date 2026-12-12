<?php
/* چاپ آتیه — ورودی سرور. نشانی‌ها: api/index.php?r=<مسیر>
   status | config | check | auth/request | auth/verify | auth/me | auth/profile | auth/logout */
declare(strict_types=1);

const ATIEH_API = true;
/* خطاها در error_log هاست نوشته می‌شوند، نه در پاسخ */
ini_set('display_errors', '0');
error_reporting(E_ALL);
require __DIR__ . '/lib/core.php';
require __DIR__ . '/lib/sms.php';
require __DIR__ . '/lib/auth.php';

$r = is_string($_GET['r'] ?? null) ? $_GET['r'] : 'status';

/* روی هاست واقعی، js/config.js از همین‌جا ساخته می‌شود (قاعده .htaccess) تا سایت به سرور وصل شود */
if ($r === 'config') {
    header('Content-Type: text/javascript; charset=utf-8');
    header('Cache-Control: no-cache');
    echo 'window.ATIEH_CONFIG=' . json_encode(['api' => 'api/index.php', 'digits' => otp_cfg()['digits']]) . ';';
    exit;
}

try {
    if ($r === 'check') check_page();
    if ($r === 'status') out(['ok' => true, 'live' => true, 'ready' => configured() && sms_ready()]);
    if ($r === 'auth/me') auth_me();
    if ($r === 'auth/logout') { input(); auth_logout(); }
    if (in_array($r, ['auth/request', 'auth/verify', 'auth/profile'], true)) {
        $in = input();
        if (!configured()) fail('setup', 'ورود با پیامک هنوز راه‌اندازی نشده است.', 503);
        if ($r === 'auth/request') auth_request($in);
        if ($r === 'auth/verify') auth_verify($in);
        auth_profile($in);
    }
    fail('route', 'این نشانی پیدا نشد.', 404);
} catch (PDOException $e) {
    error_log('[atieh] پایگاه داده: ' . $e->getMessage());
    fail('server', 'اتصال به پایگاه داده برقرار نشد. کمی بعد دوباره تلاش کنید.', 500);
} catch (Throwable $e) {
    error_log('[atieh] ' . get_class($e) . ': ' . $e->getMessage() . ' @ ' . basename($e->getFile()) . ':' . $e->getLine());
    fail('server', 'خطای سرور. کمی بعد دوباره تلاش کنید.', 500);
}

/* ── صفحه بررسی نصب: api/index.php?r=check&key=<setup_key> ── */
function check_page(): void
{
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    $line = function (bool $ok, string $text): void { echo ($ok ? '[ درست ] ' : '[ ایراد ] ') . $text . "\n"; };

    echo "چاپ آتیه — بررسی نصب سرور\n\n";
    if (!configured()) {
        $line(false, 'فایل api/config.php پیدا نشد. از config.sample.php یک کپی با نام config.php بسازید و آن را پر کنید.');
        exit;
    }
    $key = (string) cfg('setup_key', '');
    if ($key === '' || !hash_equals($key, is_string($_GET['key'] ?? null) ? $_GET['key'] : '')) {
        http_response_code(403);
        echo "برای دیدن این صفحه، مقدار setup_key را در config.php بنویسید و همان را در نشانی بگذارید:\napi/index.php?r=check&key=...\n";
        exit;
    }

    $line(PHP_VERSION_ID >= 70400, 'نسخه PHP: ' . PHP_VERSION . ' (دست‌کم 7.4)');
    foreach (['pdo_mysql', 'curl', 'mbstring', 'json'] as $ext) $line(extension_loaded($ext), "افزونه $ext");
    $line(is_https(), 'اتصال امن HTTPS (برای ورود کاربران لازم است)');
    $line(!empty($_SERVER['ATIEH_HTACCESS']) || !empty($_SERVER['REDIRECT_ATIEH_HTACCESS']), 'فایل ‎.htaccess‎ ریشه سایت خوانده می‌شود (بدون آن، سایت در حالت نمایشی می‌ماند)');

    try {
        db();
        $tables = q('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
        $missing = array_diff(['meta', 'users', 'otp_codes', 'sessions'], $tables);
        $line(!$missing, 'پایگاه داده و جدول‌ها' . ($missing ? ' — جدول‌های ساخته‌نشده: ' . implode(', ', $missing) : ''));
        echo '          کاربران ثبت‌شده: ' . (int) q('SELECT COUNT(*) FROM users')->fetchColumn() . "\n";
    } catch (Throwable $e) {
        $line(false, 'اتصال به پایگاه داده — بخش db در config.php را بررسی کنید. پیام: ' . $e->getMessage());
    }

    $driver = (string) cfg('sms.driver', 'smsir');
    if ($driver === 'log') {
        $line(false, 'حالت آزمایشی پیامک (driver = log) روشن است: پیامکی فرستاده نمی‌شود و کد در error_log هاست نوشته می‌شود. پیش از راه‌اندازی آن را smsir کنید.');
    } else {
        $line((string) cfg('sms.api_key', '') !== '', 'کلید API پنل SMS.ir');
        $line((int) cfg('sms.template_id', 0) > 0, 'شناسه قالب تأیید SMS.ir');
        echo '          نام متغیر کد در قالب: ' . cfg('sms.parameter', 'CODE') . "\n";
    }

    $staff = (array) cfg('staff', []);
    $bad = [];
    foreach ($staff as $phone => $role) {
        if (!norm_phone((string) $phone) || !in_array($role, ROLES, true) || $role === 'customer') $bad[] = (string) $phone;
    }
    $admins = count(array_filter($staff, function ($role) { return $role === 'admin'; }));
    $line($admins > 0, "شماره مدیر کل در بخش staff ($admins شماره)");
    if ($bad) $line(false, 'این ردیف‌های staff شماره یا نقش نادرست دارند: ' . implode(', ', $bad));

    $o = otp_cfg();
    echo "\nکد {$o['digits']} رقمی، اعتبار {$o['ttl']} ثانیه، فاصله ارسال دوباره {$o['wait']} ثانیه، {$o['max_attempts']} تلاش برای هر کد.\n";
    echo "\nبررسی آخر: صفحه ورود سایت را باز کنید. «حساب‌های نمایشی» نباید دیده شود. اگر دیده می‌شود، فایل ‎.htaccess‎ ریشه سایت بارگذاری نشده یا هاست آن را نمی‌خواند؛ در این صورت در js/config.js مقدار api را \"api/index.php\" بگذارید.\n";
    exit;
}
