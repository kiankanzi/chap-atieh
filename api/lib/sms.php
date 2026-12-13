<?php
/* چاپ آتیه — ارسال کد تأیید با «ارسال سریع» (Verify) پنل SMS.ir
   مستندات: POST https://api.sms.ir/v1/send/verify با سرتیتر X-API-KEY */
declare(strict_types=1);
defined('ATIEH_API') || exit;

function sms_ready(): bool
{
    if (cfg('sms.driver', 'smsir') === 'log') return true;
    return (string) cfg('sms.api_key', '') !== '' && (int) cfg('sms.template_id', 0) > 0;
}

/** @return array{ok: bool, detail?: string} */
function sms_send_code(string $phone, string $code): array
{
    if (cfg('sms.driver', 'smsir') === 'log') {
        error_log("[atieh] کد تأیید آزمایشی برای $phone: $code");
        return ['ok' => true];
    }
    if (!sms_ready()) return ['ok' => false, 'detail' => 'کلید API یا شناسه قالب در config.php خالی است'];
    return sms_template($phone, (int) cfg('sms.template_id'), [(string) cfg('sms.parameter', 'CODE') => $code], 15);
}

/**
 * ارسال یک قالب «ارسال سریع» با متغیرهایش.
 * @param array<string, string> $params نام متغیر (بدون #) => مقدار
 * @return array{ok: bool, detail?: string}
 */
function sms_template(string $phone, int $templateId, array $params, int $timeout = 15): array
{
    if (!function_exists('curl_init')) return ['ok' => false, 'detail' => 'افزونه cURL در PHP فعال نیست'];
    $list = [];
    foreach ($params as $name => $value) $list[] = ['name' => (string) $name, 'value' => (string) $value];
    $ch = curl_init(rtrim((string) cfg('sms.base_url', 'https://api.sms.ir'), '/') . '/v1/send/verify');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode(['mobile' => $phone, 'templateId' => $templateId, 'parameters' => $list]),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => min(8, $timeout),
        CURLOPT_TIMEOUT => $timeout,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Accept: application/json', 'X-API-KEY: ' . cfg('sms.api_key')],
    ]);
    $res = curl_exec($ch);
    $http = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);

    $j = is_string($res) ? json_decode($res, true) : null;
    if ($http === 200 && is_array($j) && (int) ($j['status'] ?? 0) === 1) return ['ok' => true];
    return ['ok' => false, 'detail' => 'HTTP ' . $http . ($err !== '' ? "; $err" : '') . (is_string($res) ? '; ' . mb_substr($res, 0, 300) : '')];
}

/* ── پیامک‌های خبری (اختیاری؛ بخش notify در config.php) ──
   پس از فرستادن پاسخ به مرورگر ارسال می‌شوند و خطای آن‌ها هیچ کاری را متوقف نمی‌کند.
   هر قالب هر کدام از متغیرهای زیر را که بخواهد دارد. سرور فهرست متغیرهای قالب را از SMS.ir می‌خواند
   (و چند ساعت نگه می‌دارد) و همان‌ها را پر می‌کند؛ پس نام و ترتیب متغیرها در متن قالب آزاد است:
     #CODE# یا #ORDERID#  شماره سفارش، مثل AT-1001
     #NAME#                نام مشتری (در پیامک مشتری نام کوچک، در پیامک کارکنان نام و نام خانوادگی)
     #PRODUCT#             نام محصول
     #STATUS#              وضعیت تازه یا کاری که کارشناس کرد (مثل «در حال چاپ» یا «پیش‌فاکتور ثبت شد»)
     #PHONE#               موبایل مشتری (برای پیامک کارکنان)
   مقدار هر متغیر حداکثر ۲۵ نویسه است. */
const SMS_VARS = [
    'CODE' => 'code', 'ORDERID' => 'code', 'ORDER_ID' => 'code', 'ORDER' => 'code', 'ORDERCODE' => 'code', 'ID' => 'code', 'NUMBER' => 'code',
    'NAME' => 'name', 'CUSTOMER' => 'name', 'FULLNAME' => 'name', 'USER' => 'name',
    'PRODUCT' => 'product', 'STATUS' => 'status', 'STATE' => 'status', 'PHONE' => 'phone', 'MOBILE' => 'phone',
];
const SMS_TEMPLATE_TTL = 6 * 3600;

/** یک درخواست خواندنی به API پیامک؛ پاسخ JSON یا null */
function sms_api_get(string $path, int $timeout = 6): ?array
{
    if (!function_exists('curl_init') || (string) cfg('sms.api_key', '') === '') return null;
    $ch = curl_init(rtrim((string) cfg('sms.base_url', 'https://api.sms.ir'), '/') . $path);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => min(5, $timeout), CURLOPT_TIMEOUT => $timeout,
        CURLOPT_HTTPHEADER => ['Accept: application/json', 'X-API-KEY: ' . cfg('sms.api_key')],
    ]);
    $res = curl_exec($ch);
    $http = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $j = is_string($res) ? json_decode($res, true) : null;
    return $http === 200 && is_array($j) && (int) ($j['status'] ?? 0) === 1 ? $j : null;
}

/**
 * مشخصات یک قالب «ارسال سریع» در SMS.ir: ['vars' => نام متغیرها، 'title', 'status' (۱ در انتظار تأیید، ۲ تأییدشده، ۳ ردشده)، 'reason']
 * چند ساعت در پایگاه داده نگه داشته می‌شود؛ $fresh یعنی همین حالا دوباره خوانده شود. اگر خوانده نشد null.
 */
function sms_template_info(int $id, bool $fresh = false): ?array
{
    if ($id < 1) return null;
    $cache = (array) doc_get('sms_templates', []);
    $c = $cache[(string) $id] ?? null;
    if (!$fresh && is_array($c) && time() - (int) ($c['at'] ?? 0) < SMS_TEMPLATE_TTL) return $c;
    $j = sms_api_get('/v1/templates/' . $id);
    $d = $j['data'] ?? null;
    if (!is_array($d)) return is_array($c) ? $c : null;
    $vars = [];
    foreach ((array) ($d['parameters'] ?? []) as $p) if (is_array($p) && is_string($p['name'] ?? null) && $p['name'] !== '') $vars[] = $p['name'];
    $c = ['vars' => $vars, 'title' => (string) ($d['title'] ?? ''), 'status' => (int) ($d['status'] ?? 0), 'reason' => (string) ($d['rejectionReason'] ?? ''), 'at' => time()];
    $cache[(string) $id] = $c;
    try { doc_set('sms_templates', $cache); } catch (Throwable $e) { /* فقط حافظه کمکی است */ }
    return $c;
}

/** متغیرهای قالب که سایت نمی‌شناسد */
function sms_unknown_vars(array $vars): array
{
    return array_values(array_filter($vars, fn($v) => !isset(SMS_VARS[strtoupper((string) $v)])));
}

/** پر کردن متغیرهای قالب از مقدارها؛ اگر فهرست متغیرها در دست نباشد، همان نام‌های پیش‌فرض ($fallback) */
function sms_fill(?array $vars, array $values, array $fallback): array
{
    $out = [];
    foreach ($vars ?? $fallback as $v) {
        $key = SMS_VARS[strtoupper((string) $v)] ?? null;
        $val = trim((string) ($key !== null ? ($values[$key] ?? '') : ''));
        $out[(string) $v] = mb_substr($val !== '' ? $val : '-', 0, 25);
    }
    return $out;
}

/** $values: code، name، product، status، phone. $fallback: نام متغیرها وقتی فهرست قالب از SMS.ir خوانده نشد */
function sms_later(string $phone, int $templateId, array $values, array $fallback): void
{
    static $queue = null;
    if ($templateId < 1 || !norm_phone($phone)) return;
    if ($queue === null) {
        $queue = new ArrayObject();
        register_shutdown_function(function () use ($queue) {
            if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
            elseif (function_exists('litespeed_finish_request')) litespeed_finish_request();
            foreach ($queue as [$phone, $tpl, $values, $fallback]) {
                try {
                    if (cfg('sms.driver', 'smsir') === 'log') {
                        error_log("[atieh] پیامک خبری آزمایشی برای {$phone}، قالب {$tpl}: " . json_encode(sms_fill(null, $values, $fallback), JSON_UNESCAPED_UNICODE));
                        continue;
                    }
                    if ((string) cfg('sms.api_key', '') === '') continue;
                    $info = sms_template_info($tpl);
                    if ($info && ($bad = sms_unknown_vars($info['vars']))) error_log("[atieh] قالب پیامک $tpl متغیری دارد که سایت پر نمی‌کند: #" . implode('#، #', $bad) . '#');
                    $r = sms_template($phone, $tpl, sms_fill($info['vars'] ?? null, $values, $fallback), 6);
                    if (!$r['ok']) error_log('[atieh] پیامک خبری فرستاده نشد: ' . ($r['detail'] ?? ''));
                } catch (Throwable $e) {
                    error_log('[atieh] پیامک خبری: ' . $e->getMessage());
                }
            }
        });
    }
    $queue[] = [(string) norm_phone($phone), $templateId, $values, $fallback];
}

/** نام کوچک مشتری برای پیامک خودش؛ اگر نبود «مشتری» */
function sms_first_name(array $u): string
{
    $n = trim((string) ($u['first_name'] ?? ''));
    return $n !== '' ? $n : 'مشتری';
}

/** خبر سفارش تازه برای کارکنان (گیرندگان: staff_alert_phones در users.php) */
function sms_notify_staff(array $phones, string $code, string $product, array $customer): void
{
    $tpl = (int) cfg('notify.new_request_template', 0);
    $name = trim(($customer['first_name'] ?? '') . ' ' . ($customer['last_name'] ?? ''));
    foreach ($phones as $phone) {
        sms_later((string) $phone, $tpl, ['code' => $code, 'product' => $product, 'name' => $name !== '' ? $name : 'مشتری', 'phone' => (string) ($customer['phone'] ?? '')], ['CODE', 'PRODUCT']);
    }
}

/** تأیید ثبت سفارش برای خود مشتری */
function sms_notify_submitted(array $customer, string $code, string $product): void
{
    sms_later((string) $customer['phone'], (int) cfg('notify.submitted_template', 0),
        ['code' => $code, 'product' => $product, 'name' => sms_first_name($customer), 'status' => STATUSES['pending']], ['CODE', 'PRODUCT']);
}

/** کارهایی که برای مشتری پیامک دارند (notify.customer_events)؛ پیش‌فرض همه */
const CUSTOMER_SMS_EVENTS = ['status', 'revision', 'quote', 'note'];
function customer_sms_events(): array
{
    $list = cfg('notify.customer_events', CUSTOMER_SMS_EVENTS);
    return array_values(array_intersect(CUSTOMER_SMS_EVENTS, is_array($list) ? $list : CUSTOMER_SMS_EVENTS));
}

/** خبر تغییر درخواست برای مشتری؛ $kind: status، revision، quote یا note */
function sms_notify_customer(array $customer, string $code, string $product, string $status, string $kind = 'status'): void
{
    if (!in_array($kind, customer_sms_events(), true)) return;
    sms_later((string) $customer['phone'], (int) cfg('notify.customer_template', 0),
        ['code' => $code, 'product' => $product, 'name' => sms_first_name($customer), 'status' => $status], ['CODE', 'STATUS']);
}
