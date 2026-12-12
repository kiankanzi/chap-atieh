/* چاپ آتیه — پیامک با «ارسال سریع» (Verify) پنل SMS.ir
   POST https://api.sms.ir/v1/send/verify با سرتیتر X-API-KEY */
import "server-only";
import { after } from "next/server";
import { cfg } from "./config";
import { normPhone } from "./core";

export function smsReady(): boolean {
  if (cfg("sms.driver", "smsir") === "log") return true;
  return String(cfg("sms.api_key", "")) !== "" && Number(cfg("sms.template_id", 0)) > 0;
}

type Sent = { ok: boolean; detail?: string };

/** ارسال یک قالب «ارسال سریع» با متغیرهایش: نام متغیر (بدون #) ← مقدار */
export async function smsTemplate(phone: string, templateId: number, params: Record<string, string>, timeout = 15): Promise<Sent> {
  const base = String(cfg("sms.base_url", "https://api.sms.ir")).replace(/\/+$/, "");
  try {
    const res = await fetch(base + "/v1/send/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "X-API-KEY": String(cfg("sms.api_key", "")) },
      body: JSON.stringify({ mobile: phone, templateId, parameters: Object.entries(params).map(([name, value]) => ({ name, value: String(value) })) }),
      signal: AbortSignal.timeout(timeout * 1000),
    });
    const text = await res.text();
    let j: { status?: unknown } | null = null;
    try { j = JSON.parse(text); } catch { /* پاسخ JSON نیست */ }
    if (res.status === 200 && j && Number(j.status) === 1) return { ok: true };
    return { ok: false, detail: `HTTP ${res.status}; ${text.slice(0, 300)}` };
  } catch (e) {
    return { ok: false, detail: (e as Error).message };
  }
}

export async function smsSendCode(phone: string, code: string): Promise<Sent> {
  if (cfg("sms.driver", "smsir") === "log") {
    console.error(`[atieh] کد تأیید آزمایشی برای ${phone}: ${code}`);
    return { ok: true };
  }
  if (!smsReady()) return { ok: false, detail: "کلید API یا شناسه قالب در تنظیمات خالی است" };
  return smsTemplate(phone, Number(cfg("sms.template_id", 0)), { [String(cfg("sms.parameter", "CODE"))]: code }, 15);
}

/* ── پیامک‌های خبری (اختیاری؛ بخش notify تنظیمات): پس از فرستادن پاسخ ارسال می‌شوند ── */
function smsLater(phone: string, templateId: number, params: Record<string, string>) {
  const to = normPhone(phone);
  if (templateId < 1 || !to) return;
  after(async () => {
    if (cfg("sms.driver", "smsir") === "log") {
      console.error(`[atieh] پیامک خبری آزمایشی برای ${to}، قالب ${templateId}: ${JSON.stringify(params)}`);
      return;
    }
    if (String(cfg("sms.api_key", "")) === "") return;
    const r = await smsTemplate(to, templateId, params, 6);
    if (!r.ok) console.error("[atieh] پیامک خبری فرستاده نشد: " + (r.detail || ""));
  });
}
const short = (s: string) => Array.from(s).slice(0, 25).join("");

/** خبر درخواست تازه برای کارکنان. قالب با دو متغیر #CODE# و #PRODUCT# */
export function notifyStaff(code: string, product: string) {
  const tpl = Number(cfg("notify.new_request_template", 0));
  for (const phone of (cfg<unknown[]>("notify.staff_phones", []) || []).slice(0, 5)) smsLater(String(phone), tpl, { CODE: code, PRODUCT: short(product) });
}
/** خبر تغییر درخواست برای مشتری. قالب با دو متغیر #CODE# و #STATUS# */
export function notifyCustomer(phone: string, code: string, status: string) {
  smsLater(phone, Number(cfg("notify.customer_template", 0)), { CODE: code, STATUS: short(status) });
}
