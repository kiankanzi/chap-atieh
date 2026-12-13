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
   پس از فرستادن پاسخ به مرورگر ارسال می‌شوند و خطای آن‌ها هیچ کاری را متوقف نمی‌کند. */
function sms_later(string $phone, int $templateId, array $params): void
{
    static $queue = null;
    if ($templateId < 1 || !norm_phone($phone)) return;
    if ($queue === null) {
        $queue = new ArrayObject();
        register_shutdown_function(function () use ($queue) {
            if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
            elseif (function_exists('litespeed_finish_request')) litespeed_finish_request();
            foreach ($queue as [$phone, $tpl, $params]) {
                try {
                    if (cfg('sms.driver', 'smsir') === 'log') {
                        error_log("[atieh] پیامک خبری آزمایشی برای $phone، قالب $tpl: " . json_encode($params, JSON_UNESCAPED_UNICODE));
                        continue;
                    }
                    if ((string) cfg('sms.api_key', '') === '') continue;
                    $r = sms_template($phone, $tpl, $params, 6);
                    if (!$r['ok']) error_log('[atieh] پیامک خبری فرستاده نشد: ' . ($r['detail'] ?? ''));
                } catch (Throwable $e) {
                    error_log('[atieh] پیامک خبری: ' . $e->getMessage());
                }
            }
        });
    }
    $queue[] = [(string) norm_phone($phone), $templateId, $params];
}

/** خبر درخواست تازه برای کارکنان. قالب با دو متغیر #CODE# و #PRODUCT# */
function sms_notify_staff(string $code, string $product): void
{
    $tpl = (int) cfg('notify.new_request_template', 0);
    foreach (array_slice((array) cfg('notify.staff_phones', []), 0, 5) as $phone) {
        sms_later((string) $phone, $tpl, ['CODE' => $code, 'PRODUCT' => mb_substr($product, 0, 25)]);
    }
}

/** تأیید ثبت سفارش برای خود مشتری. قالب با دو متغیر #CODE# و #PRODUCT# */
function sms_notify_submitted(string $phone, string $code, string $product): void
{
    sms_later($phone, (int) cfg('notify.submitted_template', 0), ['CODE' => $code, 'PRODUCT' => mb_substr($product, 0, 25)]);
}

/** کارهایی که برای مشتری پیامک دارند (notify.customer_events)؛ پیش‌فرض همه */
const CUSTOMER_SMS_EVENTS = ['status', 'revision', 'quote', 'note'];
function customer_sms_events(): array
{
    $list = cfg('notify.customer_events', CUSTOMER_SMS_EVENTS);
    return array_values(array_intersect(CUSTOMER_SMS_EVENTS, is_array($list) ? $list : CUSTOMER_SMS_EVENTS));
}

/** خبر تغییر درخواست برای مشتری. قالب با دو متغیر #CODE# و #STATUS#؛ $kind: status، revision، quote یا note */
function sms_notify_customer(string $phone, string $code, string $status, string $kind = 'status'): void
{
    if (!in_array($kind, customer_sms_events(), true)) return;
    sms_later($phone, (int) cfg('notify.customer_template', 0), ['CODE' => $code, 'STATUS' => mb_substr($status, 0, 25)]);
}
