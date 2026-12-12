/* چاپ آتیه — تنظیمات سرور.
   از فایل atieh.config.json در پوشه برنامه (یا نشانی متغیر ATIEH_CONFIG) خوانده می‌شود؛ نمونه آن
   atieh.config.example.json است. خط‌هایی که با // شروع شوند توضیح‌اند و نادیده گرفته می‌شوند.
   چند مقدار را می‌توان با متغیر محیطی هم داد (برای «Setup Node.js App» در cPanel):
   DB_HOST، DB_PORT، DB_NAME، DB_USER، DB_PASSWORD، SMS_API_KEY، SMS_TEMPLATE_ID، SETUP_KEY.
   تغییر فایل بدون راه‌اندازی دوباره برنامه اثر می‌کند (حداکثر پس از چند ثانیه). */
import "server-only";
import fs from "node:fs";
import path from "node:path";

type Obj = Record<string, unknown>;
let cache: { cfg: Obj; file: boolean; mtime: number; checked: number; error: string } | null = null;

export function configPath(): string {
  return process.env.ATIEH_CONFIG || path.join(process.cwd(), "atieh.config.json");
}

/** JSON با توضیح (خط‌های //) و ویرگول اضافه پیش از } یا ] هم پذیرفته می‌شود */
export function parseLenient(text: string): unknown {
  const noComments = text.replace(/^﻿/, "").split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
  return JSON.parse(noComments.replace(/,(\s*[}\]])/g, "$1"));
}

function fromEnv(c: Obj): Obj {
  const e = process.env, db = { ...((c.db as Obj) || {}) }, sms = { ...((c.sms as Obj) || {}) };
  if (e.DB_HOST) db.host = e.DB_HOST;
  if (e.DB_PORT) db.port = Number(e.DB_PORT);
  if (e.DB_NAME) db.name = e.DB_NAME;
  if (e.DB_USER) db.user = e.DB_USER;
  if (e.DB_PASSWORD) db.pass = e.DB_PASSWORD;
  if (e.SMS_API_KEY) sms.api_key = e.SMS_API_KEY;
  if (e.SMS_TEMPLATE_ID) sms.template_id = Number(e.SMS_TEMPLATE_ID);
  const out: Obj = { ...c, db, sms };
  if (e.SETUP_KEY) out.setup_key = e.SETUP_KEY;
  return out;
}

function load() {
  const now = Date.now();
  if (cache && now - cache.checked < 3000) return cache;
  const p = configPath();
  let mtime = -1;
  try { mtime = fs.statSync(p).mtimeMs; } catch { /* فایل نیست */ }
  if (cache && cache.mtime === mtime) { cache.checked = now; return cache; }
  let cfg: Obj = {}, error = "";
  if (mtime >= 0) {
    try {
      const v = parseLenient(fs.readFileSync(p, "utf8"));
      if (v && typeof v === "object" && !Array.isArray(v)) cfg = v as Obj; else error = "محتوای فایل تنظیمات یک شیء JSON نیست.";
    } catch (e) {
      error = "فایل تنظیمات خوانده نشد: " + (e as Error).message;
      console.error("[atieh] " + error);
    }
  }
  cache = { cfg: fromEnv(cfg), file: mtime >= 0, mtime, checked: now, error };
  return cache;
}

/** مقدار یک تنظیم؛ کلید تودرتو با نقطه: cfg("otp.ttl", 120) */
export function cfg<T>(key: string, def: T): T {
  let v: unknown = load().cfg;
  for (const k of key.split(".")) {
    if (!v || typeof v !== "object" || !(k in (v as Obj))) return def;
    v = (v as Obj)[k];
  }
  return (v === undefined || v === null ? def : v) as T;
}

/** سرور تنظیم شده است اگر فایل تنظیمات باشد یا نام پایگاه داده از متغیر محیطی آمده باشد */
export function configured(): boolean {
  const c = load();
  return (c.file && !c.error) || !!process.env.DB_NAME;
}
export const configError = () => load().error;

/** پوشه خانه حساب هاست (مثلاً /home/atiehprint)، اگر برنامه درون آن باشد */
export function homeDir(): string | null {
  const m = /^(\/home\d*\/[^/]+)\//.exec(process.cwd() + "/");
  return m ? m[1] : null;
}
