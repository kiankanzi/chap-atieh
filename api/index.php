<?php
/* چاپ آتیه — ورودی سرور. نشانی‌ها: api/index.php?r=<مسیر>
   فهرست کامل مسیرها و شکل پاسخ‌ها در docs/API.md آمده است. */
declare(strict_types=1);

const ATIEH_API = true;
/* خطاها در error_log هاست نوشته می‌شوند، نه در پاسخ */
ini_set('display_errors', '0');
error_reporting(E_ALL);
foreach (['core', 'sms', 'auth', 'files', 'site', 'requests', 'users'] as $lib) require __DIR__ . "/lib/$lib.php";

$r = is_string($_GET['r'] ?? null) ? $_GET['r'] : 'status';

/* مسیرهای خواندنی (GET) و تغییردهنده (POST با بدنه JSON) */
const GET_ROUTES = [
    'site' => 'site_route', 'auth/me' => 'auth_me', 'my' => 'my_route', 'request' => 'request_route', 'files/get' => 'files_get',
    'admin/summary' => 'admin_summary', 'admin/requests' => 'admin_requests', 'admin/users' => 'admin_users', 'admin/user' => 'admin_user',
];
const POST_ROUTES = [
    'auth/request' => 'auth_request', 'auth/verify' => 'auth_verify', 'auth/profile' => 'auth_profile',
    'requests/create' => 'requests_create', 'requests/resubmit' => 'requests_resubmit', 'requests/cancel' => 'requests_cancel',
    'requests/status' => 'requests_status', 'requests/quote' => 'requests_quote', 'requests/revision' => 'requests_revision', 'requests/note' => 'requests_note',
    'notices/read' => 'notices_read',
    'files/start' => 'files_start', 'files/finish' => 'files_finish', 'files/delete' => 'files_delete',
    'admin/users/create' => 'admin_users_create', 'admin/users/role' => 'admin_users_role', 'admin/users/alerts' => 'admin_users_alerts',
    'admin/products/save' => 'products_save', 'admin/products/flags' => 'products_flags', 'admin/products/delete' => 'products_delete',
    'admin/filters/save' => 'filters_save', 'admin/samples/save' => 'samples_save', 'admin/content/save' => 'content_save',
    'admin/articles/save' => 'articles_save', 'admin/articles/flags' => 'articles_flags', 'admin/articles/delete' => 'articles_delete',
];
/* مسیرهایی که فایل می‌گیرند (POST چندبخشی) */
const UPLOAD_ROUTES = ['files/chunk' => 'files_chunk', 'admin/images/upload' => 'images_upload'];

try {
    if ($r === 'check') check_page();
    if ($r === 'status') out(['ok' => true, 'live' => true, 'ready' => configured() && sms_ready()]);
    if ($r === 'auth/logout') { input(); auth_logout(); }
    $known = isset(GET_ROUTES[$r]) || isset(POST_ROUTES[$r]) || isset(UPLOAD_ROUTES[$r]);
    if (!$known) fail('route', 'این نشانی پیدا نشد.', 404);
    if ($r === 'auth/me' && !configured()) auth_me();
    if (isset(POST_ROUTES[$r])) {
        $in = input(strpos($r, 'admin/') === 0 ? 2000000 : 200000);
        if (!configured()) fail('setup', 'سرور سایت هنوز راه‌اندازی نشده است.', 503);
        (POST_ROUTES[$r])($in);
    }
    if (!configured()) fail('setup', 'سرور سایت هنوز راه‌اندازی نشده است.', 503);
    if (isset(UPLOAD_ROUTES[$r])) (UPLOAD_ROUTES[$r])();
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') fail('method', 'این نشانی فقط درخواست GET می‌پذیرد.', 405);
    (GET_ROUTES[$r])();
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
    /* اختیاری: بدون آن سایت کار می‌کند، فقط تصویرهای بارگذاری‌شده نسخه کوچک برای گوشی نمی‌گیرند */
    echo (image_gd_ready() ? '[ درست ] ' : '[ اختیاری ] ') . 'ساخت نسخه کوچک تصویرها با GD و WebP' . (image_gd_ready() ? '' : ' (روی هاست نیست؛ تصویرهای بارگذاری‌شده با اندازه اصل نمایش داده می‌شوند)') . "\n";
    $line(is_https(), 'اتصال امن HTTPS (برای ورود کاربران لازم است)');
    $line(!empty($_SERVER['ATIEH_HTACCESS']) || !empty($_SERVER['REDIRECT_ATIEH_HTACCESS']), 'فایل ‎.htaccess‎ ریشه سایت خوانده می‌شود (بدون آن نشانی صفحه‌ها مثل /products باز نمی‌شود)');
    $line(is_file(dirname(__DIR__) . '/_pages/index.html') && is_dir(dirname(__DIR__) . '/_next'), 'صفحه‌های ساخته‌شده سایت (پوشه‌های _pages و _next) کنار پوشه api هستند');

    try {
        db();
        $tables = q('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
        $missing = array_diff(['meta', 'users', 'otp_codes', 'sessions', 'logins', 'docs', 'products', 'articles', 'requests', 'request_events', 'notices', 'files', 'request_files'], $tables);
        $line(!$missing, 'پایگاه داده و جدول‌ها' . ($missing ? ' — جدول‌های ساخته‌نشده: ' . implode(', ', $missing) : ''));
        echo '          کاربران ثبت‌شده: ' . (int) q('SELECT COUNT(*) FROM users')->fetchColumn() . "\n";
        seed_if_empty();
        $np = (int) q('SELECT COUNT(*) FROM products')->fetchColumn();
        $line($np > 0, 'محتوای اولیه سایت (محصولات: ' . $np . '، درخواست‌ها: ' . (int) q('SELECT COUNT(*) FROM requests')->fetchColumn() . ')' . ($np ? '' : ' — فایل api/seed.json بارگذاری نشده است'));
    } catch (Throwable $e) {
        $line(false, 'اتصال به پایگاه داده — بخش db در config.php را بررسی کنید. پیام: ' . $e->getMessage());
    }

    $up = upload_cfg();
    try {
        $dir = storage_dir();
        $line(is_writable($dir), 'پوشه خصوصی فایل‌های مشتریان قابل نوشتن است: ' . $dir);
    } catch (Throwable $e) {
        $line(false, 'پوشه خصوصی فایل‌های مشتریان ساخته نشد — ' . $e->getMessage());
    }
    $pub = $up['publicDir'];
    $line(is_dir($pub) ? is_writable($pub) : is_writable(dirname($pub)), 'پوشه تصاویر سایت قابل نوشتن است: ' . $pub);
    echo '          سقف هر فایل مشتری: ' . (int) ($up['maxBytes'] / 1048576) . ' مگابایت، در تکه‌های ' . round($up['chunkBytes'] / 1048576, 1) . " مگابایتی\n";
    echo '          php.ini: upload_max_filesize = ' . ini_get('upload_max_filesize') . '، post_max_size = ' . ini_get('post_max_size') . "\n";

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

    /* قالب‌های پیامک: هر کدام در SMS.ir چه وضعی دارد و چه متغیرهایی می‌خواهد */
    echo "\nقالب‌های پیامک (از SMS.ir خوانده می‌شود):\n";
    $live = $driver !== 'log' && (string) cfg('sms.api_key', '') !== '';
    $tpl = function (string $label, int $id, ?string $only = null) use ($line, $live): void {
        if ($id < 1) { echo "          $label: خاموش (شناسه قالب نوشته نشده)\n"; return; }
        $i = $live ? sms_template_info($id, true) : null;
        if (!$i) {
            if ($live) $line(false, "$label: قالب $id از SMS.ir خوانده نشد؛ شناسه قالب و کلید API را بررسی کنید");
            else echo "          $label: قالب $id\n";
            return;
        }
        $state = [1 => 'در انتظار تأیید', 2 => 'تأیید شده', 3 => 'رد شده'][$i['status']] ?? ('وضعیت ' . $i['status']);
        $bad = $only !== null ? array_values(array_diff($i['vars'], [$only])) : sms_unknown_vars($i['vars']);
        $text = "{$label}: قالب {$id} «{$i['title']}»، {$state}، متغیرها: " . ($i['vars'] ? '#' . implode('#، #', $i['vars']) . '#' : 'ندارد')
            . ($i['reason'] !== '' ? '، دلیل رد: ' . $i['reason'] : '')
            . ($bad ? '؛ این متغیرها را سایت پر نمی‌کند: #' . implode('#، #', $bad) . '#' : '');
        $line($i['status'] === 2 && !$bad && ($only === null || in_array($only, $i['vars'], true)), $text);
    };
    $tpl('کد ورود', (int) cfg('sms.template_id', 0), (string) cfg('sms.parameter', 'CODE'));
    $tpl('ثبت سفارش برای مشتری', (int) cfg('notify.submitted_template', 0));
    $tpl('تغییر سفارش برای مشتری', (int) cfg('notify.customer_template', 0));
    if ((int) cfg('notify.customer_template', 0) > 0) {
        echo '          کارهایی که پیامک تغییر سفارش دارند: ' . implode('، ', array_map(fn($k) => ['status' => 'تغییر وضعیت', 'revision' => 'بازطراحی', 'quote' => 'پیش‌فاکتور', 'note' => 'یادداشت'][$k], customer_sms_events())) . "\n";
    }
    $tpl('سفارش تازه برای کارکنان', (int) cfg('notify.new_request_template', 0));
    if ((int) cfg('notify.new_request_template', 0) > 0) {
        $rec = staff_alert_phones(true);
        $chosen = alert_staff() || fixed_alert_phones();
        echo '          گیرندگان سفارش تازه: ' . count($rec) . ' شماره (' . implode('، ', array_map(fn($p) => '…' . substr($p, -4), $rec)) . ')'
            . ($chosen ? '' : '؛ کسی در پنل مدیریت انتخاب نشده، پس مدیران کل') . "\n";
    }
    echo "          متغیرهایی که سایت پر می‌کند: #CODE# یا #ORDERID# (شماره سفارش)، #NAME#، #PRODUCT#، #STATUS#، #PHONE#\n";

    $o = otp_cfg();
    echo "\nکد {$o['digits']} رقمی، اعتبار {$o['ttl']} ثانیه، فاصله ارسال دوباره {$o['wait']} ثانیه، {$o['max_attempts']} تلاش برای هر کد.\n";
    echo "\nبررسی آخر: نشانی /products سایت را باز کنید؛ باید فهرست محصولات دیده شود. اگر خطای «پیدا نشد» دیدید، فایل ‎.htaccess‎ ریشه سایت بارگذاری نشده یا هاست آن را نمی‌خواند.\n";
    exit;
}
