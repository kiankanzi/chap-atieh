<?php
/* چاپ آتیه — اجرای سرور PHP روی رایانه خودتان، بدون Apache (در پوشه اصلی پروژه):
     php -S localhost:8000 tools/dev-router.php
   - برای npm run dev: نشانی‌های /api و /uploads را پاسخ می‌دهد (Next.js آن‌ها را به این‌جا می‌فرستد).
   - برای دیدن نسخه ساخته‌شده (npm run build): http://localhost:8000 را باز کنید؛ صفحه‌ها از پوشه out
     خوانده می‌شوند، همان کاری که .htaccess روی هاست می‌کند. فقط برای توسعه است. */
$path = (string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
if (preg_match('~^/api/(?!(index|page)\.php$)~', $path) || preg_match('~(^|/)\.(?!well-known(/|$))~', $path) || preg_match('~^/(tools|docs|scripts|node_modules)/~', $path)) {
    http_response_code(403);
    echo 'Forbidden';
    return true;
}
if ($path === '/api/index.php') return false;
if (preg_match('~^/uploads/[\w.\-]+$~', $path) && is_file(__DIR__ . '/..' . $path)) return false;

$out = realpath(__DIR__ . '/../out');
$file = $out ? realpath($out . $path) : false;
if ($file && strpos($file, $out . DIRECTORY_SEPARATOR) === 0 && is_file($file)) {
    $types = ['html' => 'text/html; charset=utf-8', 'txt' => 'text/plain; charset=utf-8', 'js' => 'text/javascript', 'css' => 'text/css', 'json' => 'application/json',
        'woff2' => 'font/woff2', 'png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'webp' => 'image/webp', 'svg' => 'image/svg+xml', 'ico' => 'image/x-icon', 'gif' => 'image/gif'];
    header('Content-Type: ' . ($types[strtolower(pathinfo($file, PATHINFO_EXTENSION))] ?? 'application/octet-stream'));
    readfile($file);
    return true;
}
if ($out) define('ATIEH_PAGES', $out);
require __DIR__ . '/../api/page.php';
return true;
