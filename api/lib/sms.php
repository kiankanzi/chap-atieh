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
    if (!function_exists('curl_init')) return ['ok' => false, 'detail' => 'افزونه cURL در PHP فعال نیست'];

    $body = json_encode([
        'mobile' => $phone,
        'templateId' => (int) cfg('sms.template_id'),
        'parameters' => [['name' => (string) cfg('sms.parameter', 'CODE'), 'value' => $code]],
    ]);
    $ch = curl_init(rtrim((string) cfg('sms.base_url', 'https://api.sms.ir'), '/') . '/v1/send/verify');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT => 15,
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
