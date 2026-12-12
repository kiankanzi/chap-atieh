/* چاپ آتیه — ورود با کد یک‌بارمصرف: درخواست کد، تأیید کد، نشست کاربر، مشخصات، دسترسی نقش‌ها */
import "server-only";
import crypto from "node:crypto";
import { cfg } from "./config";
import { q, row, rows, val, exec, withLock } from "./db";
import { now, ts, iso, normPhone, clean, digitsEn, secret, randHex, validEmail } from "./core";
import { Ctx, fail } from "./http";
import { smsReady, smsSendCode } from "./sms";
import { ROLE_IDS, ROLES, GENDERS, type Cap } from "@/lib/constants";
import type { Me, UserPublic } from "@/lib/types";

export const SESSION_COOKIE = "atieh_sid";
type Row = Record<string, any>;

export function otpCfg() {
  const o = (k: string, d: number) => Number(cfg(`otp.${k}`, d)) || d;
  return {
    digits: Math.max(4, Math.min(8, o("digits", 5))), ttl: Math.max(30, o("ttl", 120)), wait: Math.max(10, o("wait", 60)),
    max_attempts: Math.max(1, o("max_attempts", 5)), per_phone_hour: Math.max(1, o("per_phone_hour", 5)),
    per_phone_day: Math.max(1, o("per_phone_day", 10)), per_ip_hour: Math.max(1, o("per_ip_hour", 30)),
    per_day_total: Math.max(1, o("per_day_total", 2000)),
  };
}

/* کد هرگز خام ذخیره نمی‌شود؛ فقط اثر آن با کلید محرمانه سرور */
const codeHash = async (phone: string, code: string) => crypto.createHmac("sha256", await secret()).update(`${phone}:${code}`).digest("hex");
const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

/** نقشی که در بخش staff تنظیمات برای این شماره نوشته شده؛ اگر نباشد null */
export function staffRole(phone: string): string | null {
  const staff = cfg<Record<string, string>>("staff", {});
  if (!staff || typeof staff !== "object") return null;
  for (const [p, role] of Object.entries(staff)) if (normPhone(p) === phone && ROLE_IDS.includes(role)) return role;
  return null;
}
/** نقش کاربر: اگر شماره در بخش staff تنظیمات باشد همان، وگرنه نقش ثبت‌شده در پایگاه داده */
export const roleOf = (u: Row) => staffRole(u.phone) ?? (ROLE_IDS.includes(u.role) ? u.role : "customer");
export const capsOf = (u: Row | null): Cap[] => (u ? ROLES.find((r) => r.id === roleOf(u))!.caps : []);
export const can = (u: Row | null, ...caps: Cap[]) => capsOf(u).some((c) => caps.includes(c));
export const userName = (u: Row) => `${u.first_name} ${u.last_name}`.trim();

export function userPublic(u: Row): UserPublic {
  return {
    id: Number(u.id), phone: u.phone, first: u.first_name, last: u.last_name, gender: u.gender, dob: u.dob, email: u.email,
    company: u.company, city: u.city, address: u.address, role: roleOf(u), roleLocked: staffRole(u.phone) !== null,
    profileDone: !!Number(u.profile_done), createdAt: iso(u.created_at), lastLoginAt: iso(u.last_login_at),
  };
}
/** کاربر واردشده، با دسترسی‌ها و ورودهای اخیرش */
export async function mePublic(u: Row): Promise<Me> {
  const logins = await rows("SELECT at FROM logins WHERE user_id = ? ORDER BY id DESC LIMIT 8", [u.id]);
  return { ...userPublic(u), caps: capsOf(u), logins: logins.map((l) => iso(l.at)!) };
}

function sessionCookie(ctx: Ctx, value: string, expires: number) {
  const parts = [`${SESSION_COOKIE}=${value}`, "Path=/", `Expires=${new Date(expires * 1000).toUTCString()}`, `Max-Age=${Math.max(0, expires - Math.floor(Date.now() / 1000))}`, "HttpOnly", "SameSite=Lax"];
  if (ctx.https()) parts.push("Secure");
  ctx.cookies.push(parts.join("; "));
}
const validToken = (t: string) => (/^[a-f0-9]{64}$/.test(t) ? t : null);

/** کاربر صاحب این نشست؛ اگر نشست معتبر نباشد null */
export async function userByToken(token: string | undefined | null): Promise<Row | null> {
  const t = validToken(token || "");
  if (!t) return null;
  return row("SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?", [sha256(t), now()]);
}

const seen = new WeakMap<Ctx, Row | null>();
export async function currentUser(ctx: Ctx): Promise<Row | null> {
  if (!seen.has(ctx)) seen.set(ctx, await userByToken(ctx.cookie(SESSION_COOKIE)));
  return seen.get(ctx)!;
}
/** کاربر واردشده؛ اگر کسی وارد نشده باشد پاسخ 401 */
export async function needUser(ctx: Ctx): Promise<Row> {
  const u = await currentUser(ctx);
  if (!u) fail("auth", "ابتدا وارد حساب خود شوید.", 401);
  return u;
}
/** کاربر واردشده با دست‌کم یکی از این دسترسی‌ها؛ وگرنه پاسخ 403 */
export async function needCap(ctx: Ctx, ...caps: Cap[]): Promise<Row> {
  const u = await needUser(ctx);
  if (!can(u, ...caps)) fail("forbidden", "نقش کاربری شما اجازه این کار را ندارد.", 403);
  return u;
}

/* ── درخواست کد ── */
export async function authRequest(ctx: Ctx, input: Row) {
  const phone = normPhone(input.phone);
  if (!phone) fail("phone", "شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.");
  if (!smsReady()) fail("setup", "ورود با پیامک هنوز راه‌اندازی نشده است.", 503);
  const o = otpCfg(), ip = ctx.ip();
  /* قفل روی نشانی و شماره، تا درخواست‌های هم‌زمان از سقف‌ها رد نشوند */
  const lock = ["atieh_ip_" + crypto.createHash("md5").update(ip).digest("hex"), "atieh_ph_" + phone];
  const out = await withLock(lock, 5, async () => {
    const last = await val("SELECT created_at FROM otp_codes WHERE phone = ? ORDER BY id DESC LIMIT 1", [phone]);
    const left = last ? o.wait - (Math.floor(Date.now() / 1000) - ts(String(last))) : 0;
    if (left > 0) fail("wait", "کد قبلی تازه فرستاده شده است. کمی صبر کنید.", 429, { wait: left, digits: o.digits });
    const count = async (where: string, args: unknown[]) => Number(await val(`SELECT COUNT(*) FROM otp_codes WHERE ${where}`, args));
    if ((await count("phone = ? AND created_at > ?", [phone, now(-3600)])) >= o.per_phone_hour
      || (await count("phone = ? AND created_at > ?", [phone, now(-86400)])) >= o.per_phone_day) {
      fail("limit", "برای این شماره بیش از حد کد درخواست شده است. بعداً دوباره تلاش کنید.", 429);
    }
    if ((await count("ip = ? AND created_at > ?", [ip, now(-3600)])) >= o.per_ip_hour) {
      fail("limit", "از این دستگاه بیش از حد کد درخواست شده است. ساعتی دیگر دوباره تلاش کنید.", 429);
    }
    if ((await count("created_at > ?", [now(-86400)])) >= o.per_day_total) {
      console.error("[atieh] سقف روزانه پیامک پر شد (otp.per_day_total)");
      fail("busy", "ورود موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.", 503);
    }
    const code = String(crypto.randomInt(10 ** (o.digits - 1), 10 ** o.digits));
    const ins = await exec("INSERT INTO otp_codes (phone, code_hash, ip, created_at, expires_at) VALUES (?, ?, ?, ?, ?)", [phone, await codeHash(phone, code), ip, now(), now(o.ttl)]);
    const sent = await smsSendCode(phone, code);
    if (!sent.ok) {
      await q("DELETE FROM otp_codes WHERE id = ?", [ins.insertId]);
      console.error("[atieh] ارسال پیامک ناموفق: " + (sent.detail || ""));
      fail("sms", "ارسال پیامک ممکن نشد. چند دقیقه دیگر دوباره تلاش کنید یا با ما تماس بگیرید.", 502);
    }
    /* پاک‌سازی گاه‌به‌گاه ردیف‌های کهنه */
    if (crypto.randomInt(40) === 0) {
      await q("DELETE FROM otp_codes WHERE created_at < ?", [now(-3 * 86400)]);
      await q("DELETE FROM sessions WHERE expires_at < ?", [now()]);
    }
    return { ok: true, wait: o.wait, ttl: o.ttl, digits: o.digits };
  });
  if (!out) fail("busy", "سامانه شلوغ است. چند لحظه دیگر دوباره تلاش کنید.", 503);
  return out;
}

/* ── تأیید کد و ساخت نشست ── */
export async function authVerify(ctx: Ctx, input: Row) {
  const phone = normPhone(input.phone);
  const code = typeof input.code === "string" || typeof input.code === "number" ? digitsEn(String(input.code)).replace(/\s+/g, "") : "";
  if (!phone || !/^\d{4,8}$/.test(code)) fail("code", "کد وارد شده درست نیست.");
  const o = otpCfg();
  const r = await row("SELECT * FROM otp_codes WHERE phone = ? ORDER BY id DESC LIMIT 1", [phone]);
  if (!r || Number(r.used) === 1) fail("nocode", "ابتدا کد تأیید بگیرید.");
  if (ts(r.expires_at) < Math.floor(Date.now() / 1000)) fail("expired", "این کد منقضی شده است. کد تازه بگیرید.");
  /* شمارش تلاش پیش از مقایسه و در یک گام، تا تلاش‌های هم‌زمان هم شمرده شوند */
  if ((await exec("UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ? AND attempts < ?", [r.id, o.max_attempts])).affectedRows === 0) {
    fail("locked", "تعداد تلاش‌ها بیش از حد مجاز شد. کد تازه بگیرید.", 429);
  }
  const a = Buffer.from(String(r.code_hash)), b = Buffer.from(await codeHash(phone, code));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    fail("code", "کد وارد شده درست نیست.", 400, { left: Math.max(0, o.max_attempts - Number(r.attempts) - 1) });
  }
  await q("UPDATE otp_codes SET used = 1 WHERE id = ?", [r.id]);
  await q("INSERT IGNORE INTO users (phone, created_at) VALUES (?, ?)", [phone, now()]);
  await q("UPDATE users SET last_login_at = ? WHERE phone = ?", [now(), phone]);
  const u = (await row("SELECT * FROM users WHERE phone = ?", [phone]))!;
  await q("INSERT INTO logins (user_id, at) VALUES (?, ?)", [u.id, now()]);
  const days = Math.max(1, Number(cfg("session_days", 30)) || 30), token = randHex(32);
  await q("INSERT INTO sessions (token_hash, user_id, created_at, expires_at, ip, agent) VALUES (?, ?, ?, ?, ?, ?)",
    [sha256(token), u.id, now(), now(days * 86400), ctx.ip(), Array.from(ctx.header("user-agent")).slice(0, 255).join("")]);
  sessionCookie(ctx, token, Math.floor(Date.now() / 1000) + days * 86400);
  return { ok: true, user: await mePublic(u) };
}

export async function authMe(ctx: Ctx) {
  const u = await currentUser(ctx);
  return { ok: true, user: u ? await mePublic(u) : null };
}

/* ── تکمیل یا ویرایش مشخصات ── */
export async function authProfile(ctx: Ctx, input: Row) {
  const u = await needUser(ctx);
  const first = clean(input.first, 60), last = clean(input.last, 60), gender = clean(input.gender, 30);
  const dob = digitsEn(clean(input.dob, 10)), email = clean(input.email, 120);
  if (!first || !last) fail("profile", "نام و نام خانوادگی را وارد کنید.");
  if (!GENDERS.includes(gender)) fail("profile", "جنسیت را انتخاب کنید.");
  if (!/^1[34]\d\d\/(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])$/.test(dob)) fail("profile", "تاریخ تولد درست نیست.");
  if (email && !validEmail(email)) fail("profile", "نشانی ایمیل درست نیست.");
  await q("UPDATE users SET first_name = ?, last_name = ?, gender = ?, dob = ?, email = ?, company = ?, city = ?, address = ?, profile_done = 1 WHERE id = ?",
    [first, last, gender, dob, email, clean(input.company, 120), clean(input.city, 60), clean(input.address, 255), u.id]);
  return { ok: true, user: await mePublic((await row("SELECT * FROM users WHERE id = ?", [u.id]))!) };
}

export async function authLogout(ctx: Ctx) {
  const t = validToken(ctx.cookie(SESSION_COOKIE));
  if (t) await q("DELETE FROM sessions WHERE token_hash = ?", [sha256(t)]);
  sessionCookie(ctx, "", Math.floor(Date.now() / 1000) - 3600);
  return { ok: true };
}
