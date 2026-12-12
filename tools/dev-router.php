<?php
/* چاپ آتیه — اجرای سایت و سرور روی رایانه خودتان، بدون Apache:
     php -S localhost:8000 tools/dev-router.php        (در پوشه اصلی پروژه)
   همان کاری را می‌کند که ‎.htaccess‎ روی هاست می‌کند: js/config.js را از سرور می‌سازد
   و جلوی دیدن فایل‌های درون api و فایل‌های پنهان را می‌گیرد. فقط برای توسعه است. */
$path = (string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
if ($path === '/js/config.js') {
    $_GET['r'] = 'config';
    require __DIR__ . '/../api/index.php';
    return true;
}
if (preg_match('~^/api/(?!index\.php$)~', $path) || preg_match('~(^|/)\.(?!well-known(/|$))~', $path) || preg_match('~^/(tools|docs)/~', $path)) {
    http_response_code(403);
    echo 'Forbidden';
    return true;
}
return false;
