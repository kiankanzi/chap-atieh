/* چاپ آتیه — تماس با سرور PHP (api/index.php). همه پاسخ‌ها { ok, ... } هستند؛
   خطای شبکه یا پاسخ غیر JSON هم به همین شکل برمی‌گردد. فهرست کامل: docs/API.md */
import type { FileRef, UploadLimits } from "./types";

export const API = "/api/index.php";
export type Res = { ok: boolean; error?: string; message?: string; field?: string; [k: string]: any };

/** وقتی سرور بگوید نشست تمام شده، این تابع (از SiteProvider) صدا زده می‌شود */
let onAuthLost: (() => void) | null = null;
export const setAuthLost = (fn: (() => void) | null) => { onAuthLost = fn; };
let signedIn = false;
export const setSignedIn = (v: boolean) => { signedIn = v; };

const NET = "اتصال به سرور برقرار نشد. اینترنت خود را بررسی و دوباره تلاش کنید.";
const BAD = "پاسخ سرور قابل خواندن نبود. کمی بعد دوباره تلاش کنید.";

/** route مثل "site" یا "request&id=1001"؛ با body درخواست POST است (JSON یا FormData) */
export async function api(route: string, body?: unknown, opt: { timeout?: number } = {}): Promise<Res> {
  const post = body !== undefined, form = typeof FormData !== "undefined" && body instanceof FormData;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (post) headers["X-Requested-With"] = "atieh";
  if (post && !form) headers["Content-Type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(`${API}?r=${route}`, {
      method: post ? "POST" : "GET", credentials: "same-origin", cache: "no-store", headers,
      body: post ? (form ? (body as FormData) : JSON.stringify(body)) : undefined,
      signal: AbortSignal.timeout(opt.timeout ?? 60000),
    });
  } catch {
    return { ok: false, error: "network", message: NET };
  }
  let j: Res;
  try { j = await res.json(); } catch { return { ok: false, error: "server", message: BAD }; }
  if (!j || typeof j !== "object") return { ok: false, error: "server", message: BAD };
  if (!j.ok && j.error === "auth" && signedIn && route !== "auth/me") {
    onAuthLost?.();
    j.message = ""; /* پیام را خود SiteProvider نشان می‌دهد */
  }
  return j;
}

/** نشانی دریافت یک فایل ثبت‌شده */
export const fileUrl = (f: { id?: string }) => (f.id ? `${API}?r=files/get&id=${encodeURIComponent(f.id)}` : "");

/* ── فایل‌هایی که کاربر انتخاب کرده و هنوز بارگذاری نشده‌اند: شناسه موقت ← File ──
   تا وقتی صفحه بسته یا دوباره بارگذاری نشود می‌مانند (مثلاً هنگام رفتن به صفحه ورود). */
export const blobs = new Map<string, File>();
export type FileItem = FileRef | { lid: string; name: string; size: number; id?: undefined };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** بارگذاری تکه‌تکه با امکان ادامه؛ onProgress تعداد بایت‌های فرستاده‌شده همه فایل‌ها را می‌گیرد */
export async function uploadFiles(list: FileItem[], onProgress?: (bytes: number) => void): Promise<Res & { files?: FileRef[] }> {
  const out: FileRef[] = [];
  let done = 0;
  for (const x of list) {
    if (x.id) { out.push({ id: x.id, name: x.name, size: x.size }); continue; }
    const file = blobs.get((x as { lid: string }).lid);
    if (!file) return { ok: false, error: "gone", message: `فایل «${x.name}» دیگر در دسترس نیست. آن را دوباره انتخاب کنید.` };
    const s = await api("files/start", { name: file.name, size: file.size });
    if (!s.ok) return s;
    const id: string = s.file.id, chunk: number = s.chunkBytes;
    let sent = 0, tries = 0;
    while (sent < file.size) {
      const fd = new FormData();
      fd.append("chunk", file.slice(sent, sent + chunk), "chunk");
      const r = await api(`files/chunk&id=${id}&offset=${sent}`, fd, { timeout: 300000 });
      if (r.ok) { sent = r.received; tries = 0; onProgress?.(done + sent); continue; }
      if (r.error === "offset" && typeof r.received === "number") { sent = r.received; continue; }
      if ((r.error === "network" || r.error === "server") && ++tries <= 3) { await sleep(1500 * tries); continue; }
      return r;
    }
    const f = await api("files/finish", { id });
    if (!f.ok) return f;
    blobs.delete((x as { lid: string }).lid);
    out.push(f.file);
    done += file.size;
  }
  return { ok: true, files: out };
}

/** کوچک‌کردن عکس تا ۱۶۰۰ پیکسل پیش از بارگذاری */
function shrink(file: File, max = 1600): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image")); };
    im.onload = () => {
      URL.revokeObjectURL(url);
      const w = im.naturalWidth || max, h = im.naturalHeight || max, k = Math.min(1, max / Math.max(w, h));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), "image/webp", 0.86);
    };
    im.src = url;
  });
}

/** بارگذاری تصویر سایت (محصول، مقاله، نمونه کار، لوگو)؛ نشانی uploads/… برمی‌گرداند */
export async function uploadImage(file: File, limits?: UploadLimits | null): Promise<Res & { url?: string }> {
  let blob: Blob = file;
  if (file.type !== "image/gif" && file.type !== "image/svg+xml") {
    try { blob = await shrink(file); } catch { return { ok: false, error: "image", message: "این فایل تصویر قابل خواندن نیست." }; }
  }
  if (limits && blob.size > limits.imageMaxBytes) return { ok: false, error: "size", message: "حجم تصویر زیاد است." };
  const fd = new FormData();
  fd.append("image", blob, blob === file ? file.name : "image.webp");
  return api("admin/images/upload", fd, { timeout: 120000 });
}
