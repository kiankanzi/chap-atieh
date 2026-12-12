/* چاپ آتیه — ابزارهای مشترک سرور: زمان، ارقام، پاک‌سازی ورودی، شناسه‌ها، سندهای محتوا */
import "server-only";
import crypto from "node:crypto";
import { q, val, exec } from "./db";

/* همه زمان‌ها به وقت جهانی (UTC) و به شکل «YYYY-MM-DD HH:MM:SS» ذخیره می‌شوند */
export function now(offset = 0): string {
  return new Date(Date.now() + offset * 1000).toISOString().slice(0, 19).replace("T", " ");
}
export const ts = (utc: string) => Math.floor(Date.parse(utc.replace(" ", "T") + "Z") / 1000);
export const iso = (utc: string | null | undefined): string | null => (utc ? utc.replace(" ", "T") + "Z" : null);

export function digitsEn(s: string): string {
  return s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}
export const faDigits = (v: unknown) => String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]);
export const faNum = (n: number) => faDigits(Math.round(n).toLocaleString("en-US")).replace(/,/g, "٬");

/** شماره موبایل ایران به شکل 09xxxxxxxxx؛ اگر درست نباشد null */
export function normPhone(v: unknown): string | null {
  if (typeof v !== "string" && typeof v !== "number") return null;
  let s = digitsEn(String(v)).replace(/[\s\-()]+/g, "");
  if (/^9\d{9}$/.test(s)) s = "0" + s;
  s = s.replace(/^(\+98|0098|98)(?=9\d{9}$)/, "0");
  return /^09\d{9}$/.test(s) ? s : null;
}

/* طول متن مثل mb_substr در PHP بر حسب نویسه شمرده می‌شود */
const cut = (s: string, max: number) => Array.from(s).slice(0, max).join("");
/** متن کوتاه پاک‌شده با سقف طول */
export function clean(v: unknown, max: number): string {
  return typeof v === "string" ? cut(v.replace(/[\x00-\x1F\x7F]+/g, " ").trim(), max) : "";
}
/** متن چندخطی پاک‌شده با سقف طول */
export function cleanText(v: unknown, max: number): string {
  return typeof v === "string" ? cut(v.replace(/\r/g, "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/g, " ").trim(), max) : "";
}

/** عدد صحیح نامنفی یا رشته خالی */
export function intOrBlank(v: unknown): number | "" {
  if (typeof v === "string") v = digitsEn(v).replace(/[,٬ ]/g, "");
  if (v === "" || v === null || v === undefined || typeof v === "boolean") return "";
  const n = Number(v);
  if (!Number.isFinite(n) || (typeof v === "string" && !/^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?\s*$/.test(v))) return "";
  return n >= 0 && n <= 1e13 ? Math.round(n) : "";
}

export const jenc = (v: unknown) => JSON.stringify(v);
export function jdec<T>(s: string | null | undefined, def: T): T {
  if (s === null || s === undefined || s === "") return def;
  try { const v = JSON.parse(s); return v === null ? def : v; } catch { return def; }
}

/** شناسه کوتاه و بی‌خطر؛ اگر مقدار داده‌شده درست نباشد یکی ساخته می‌شود */
export function safeId(v: unknown, prefix: string): string {
  return typeof v === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(v) ? v : prefix + crypto.randomBytes(5).toString("hex");
}
export const randHex = (bytes: number) => crypto.randomBytes(bytes).toString("hex");

/** نشانی تصویر فقط از پوشه‌های خود سایت پذیرفته می‌شود */
export function imagePath(v: unknown): string {
  if (typeof v !== "string" || v.includes("..")) return "";
  const s = v.replace(/^\//, "");
  return /^(assets|uploads)\/[A-Za-z0-9_\-./]{1,200}\.(webp|jpe?g|png|gif|svg)$/i.test(s) ? s : "";
}
export function webUrl(v: unknown): string {
  const s = clean(v, 200);
  return /^https?:\/\/[^\s<>"']+$/i.test(s) ? s : "";
}
export const validEmail = (s: string) => /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/.test(s) && s.length <= 120;

/** شماره بعدی برای شناسه محصول و مقاله */
export async function nextSeq(): Promise<number> {
  await q("INSERT IGNORE INTO meta (k, v) VALUES ('seq', '1003')");
  const r = await exec("UPDATE meta SET v = LAST_INSERT_ID(CAST(v AS UNSIGNED) + 1) WHERE k = 'seq'");
  return Number(r.insertId);
}

/** کلید محرمانه سرور برای درهم‌سازی کدها؛ یک بار ساخته و در پایگاه داده نگه داشته می‌شود */
let secretCache = "";
export async function secret(): Promise<string> {
  if (secretCache) return secretCache;
  let s = await val("SELECT v FROM meta WHERE k = 'secret'");
  if (!s) {
    await q("INSERT IGNORE INTO meta (k, v) VALUES ('secret', ?)", [randHex(32)]);
    s = await val("SELECT v FROM meta WHERE k = 'secret'");
  }
  return (secretCache = String(s));
}

export async function docGet<T>(k: string, def: T): Promise<T> {
  const v = await val("SELECT v FROM docs WHERE k = ?", [k]);
  return v === undefined ? def : jdec<T>(String(v), def);
}
export async function docSet(k: string, v: unknown, by: number | null = null) {
  await q("REPLACE INTO docs (k, v, updated_at, updated_by) VALUES (?, ?, ?, ?)", [k, jenc(v), now(), by]);
}
