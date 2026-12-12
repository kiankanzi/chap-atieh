/* چاپ آتیه — پاسخ‌ها و خطاهای سرور: همیشه JSON با ok */
import "server-only";

export class ApiError extends Error {
  constructor(public error: string, message: string, public status = 400, public extra: Record<string, unknown> = {}) {
    super(message);
  }
}
export function fail(error: string, message: string, status = 400, extra: Record<string, unknown> = {}): never {
  throw new ApiError(error, message, status, extra);
}
export function invalid(message: string, field = ""): never {
  fail("invalid", message, 422, field ? { field } : {});
}

const BASE_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

/** اطلاعات یک درخواست که توابع سرور لازم دارند */
export class Ctx {
  url: URL;
  cookies: string[] = [];
  constructor(public req: Request) { this.url = new URL(req.url); }
  get method() { return this.req.method.toUpperCase(); }
  header(n: string) { return this.req.headers.get(n) || ""; }
  query(n: string) { return this.url.searchParams.get(n) ?? ""; }
  cookie(name: string): string {
    for (const part of this.header("cookie").split(";")) {
      const i = part.indexOf("=");
      if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
    }
    return "";
  }
  /** HTTPS؛ پشت Apache/Passenger هاست، سرتیتر X-Forwarded-Proto می‌گوید */
  https() {
    return this.url.protocol === "https:" || this.header("x-forwarded-proto").split(",")[0].trim() === "https";
  }
  /** نشانی بازدیدکننده: آخرین مقدار X-Forwarded-For که پراکسی خود هاست اضافه کرده است */
  ip(): string {
    const xff = this.header("x-forwarded-for").split(",").map((s) => s.trim()).filter(Boolean);
    const c = xff[xff.length - 1] || this.header("x-real-ip") || "0.0.0.0";
    return /^[0-9a-fA-F:.]{3,45}$/.test(c) ? c : "0.0.0.0";
  }
  json(data: unknown, status = 200) {
    const h = new Headers(BASE_HEADERS);
    for (const c of this.cookies) h.append("Set-Cookie", c);
    return new Response(JSON.stringify(data), { status, headers: h });
  }
}

export const errorResponse = (ctx: Ctx, e: ApiError) => ctx.json({ ok: false, error: e.error, message: e.message, ...e.extra }, e.status);
