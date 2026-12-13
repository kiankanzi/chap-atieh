/* چاپ آتیه — ارقام فارسی، پول، حجم فایل و تاریخ شمسی (با Intl خود مرورگر، بدون کتابخانه) */
import { VARIANTS } from "./variants";
export const fa = (v: unknown) => String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]);
export const en = (v: unknown) => String(v).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
export const num = (n: unknown) => fa(Number(n).toLocaleString("en-US")).replace(/,/g, "٬");
export const money = (n: unknown) => num(n) + " تومان";
export const size = (b: number) => (b >= 1048576 ? fa((b / 1048576).toFixed(1)).replace(".", "٫") + " مگابایت" : fa(Math.max(1, Math.round(b / 1024))) + " کیلوبایت");
export const dec = (n: unknown) => fa(String(n)).replace(".", "٫");
export const pad = (n: unknown) => String(n).padStart(2, "0");

const fmtD = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long", year: "numeric" });
const fmtT = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
const fmtP = new Intl.DateTimeFormat("en-US-u-ca-persian", { day: "numeric", month: "numeric", year: "numeric" });
const when = (iso: string | null | undefined) => new Date(iso || 0);
export const jdate = (iso: string | null | undefined) => (iso ? fmtD.format(when(iso)) : "—");
export const jtime = (iso: string | null | undefined) => (iso ? fmtT.format(when(iso)) : "—");
export function jparts(d = new Date()) {
  const o: Record<string, number> = {};
  fmtP.formatToParts(d).forEach((p) => { if (p.type !== "literal") o[p.type] = parseInt(p.value, 10); });
  return o as { year: number; month: number; day: number };
}
export function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 90) return "لحظاتی پیش";
  if (s < 3600) return fa(Math.floor(s / 60)) + " دقیقه پیش";
  if (s < 86400) return fa(Math.floor(s / 3600)) + " ساعت پیش";
  if (s < 86400 * 30) return fa(Math.floor(s / 86400)) + " روز پیش";
  return jdate(iso);
}
export const months = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

/** نشانی فایل‌های سایت (assets/… یا uploads/…) همیشه از ریشه سایت */
export const src = (p: string | undefined | null) => (!p ? "" : /^(https?:|\/|data:|blob:)/.test(p) ? p : "/" + p);
/* تصویرهای بارگذاری‌شده از پنل مدیریت: سرور نسخه‌های کوچک‌ترشان را می‌سازد و فهرستشان را با داده سایت می‌فرستد (site.imgs) */
let uploaded: Record<string, [number, number, number[]]> = {};
export const setUploadedImages = (m: Record<string, [number, number, number[]]> | undefined) => { if (m) uploaded = m; };
const imageInfo = (p: string | undefined | null) => (p ? VARIANTS[p.replace(/^\//, "")] || uploaded[p.replace(/^\//, "")] : undefined);
/** srcset برای تصویرهایی که نسخه کوچک‌تر دارند (assets: scripts/images.mjs و lib/variants.ts؛ uploads: سرور)؛ وگرنه undefined */
export const srcSet = (p: string | undefined | null) => {
  const v = imageInfo(p);
  if (!v || !v[2].length) return undefined;
  const full = src(p), base = full.replace(/\.[^.]+$/, "");
  return [...v[2].map((w) => `${base}-${w}.webp ${w}w`), `${full} ${v[0]}w`].join(", ");
};
/** پهنا و ارتفاع تصویرهای شناخته‌شده، تا جایشان پیش از دریافت نگه داشته شود و صفحه جابه‌جا نشود */
export const dims = (p: string | undefined | null): { width?: number; height?: number } => {
  const v = imageInfo(p);
  return v ? { width: v[0], height: v[1] } : {};
};
/** نام کامل کاربر؛ اگر نام نداشته باشد شماره او */
export const fullName = (u: { first?: string; last?: string; phone?: string } | null | undefined) =>
  u ? `${u.first || ""} ${u.last || ""}`.trim() || "کاربر " + fa(u.phone || "") : "کاربر حذف‌شده";
export const uid = (p: string) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** پیوند گفت‌وگو در تلگرام با شماره تلفن (t.me/+98…)؛ شماره در تنظیمات با نام قدیمی whatsapp ذخیره شده است */
export const tg = (num: string | number | undefined | null) => {
  const digits = String(num || "").replace(/\D/g, "");
  return "https://t.me/+" + (digits.startsWith("0") ? "98" + digits.slice(1) : digits);
};
