/* چاپ آتیه — ساخت نسخه‌های کوچک‌تر تصویرها برای بارگذاری سریع‌تر (npm run images).
   فقط روی رایانه سازنده اجرا می‌شود؛ فایل‌های ساخته‌شده در public/assets کنار اصل‌ها می‌مانند و همراه بسته به هاست می‌روند.
   - عکس‌های محصول و نمونه کار (public/assets/img): نسخه‌های ۴۰۰ و ۸۰۰ پیکسلی با نام «نام-400.webp» و «نام-800.webp»
   - لوگوی مشتریان (public/assets/clients): نسخه ۲۴۰ پیکسلی
   - لوگوی سایت: نسخه‌های ۱۶۰ و ۳۲۰ پیکسلی، و آیکون‌های کوچک برای زبانه مرورگر و صفحه اصلی گوشی
   فهرست نسخه‌ها در lib/variants.ts نوشته می‌شود تا صفحه‌ها srcset درست بسازند.
   اصل هر تصویر دست نمی‌خورد. پس از افزودن یا عوض‌کردن تصویری در public/assets دوباره اجرا کنید. */
import { readdirSync, writeFileSync, statSync } from "node:fs";
import { join, dirname, extname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUB = join(ROOT, "public");
const IMG = /\.(jpe?g|png|webp)$/i;
const MADE = /-\d+\.webp$/; // نسخه‌های ساخته‌شده
const SKIP = /^hero-press/; // عکس بالای صفحه اصلی نسخه‌های جدای خودش را دارد

const variants = {};
let made = 0;

async function shrink(dir, widths, quality = 74) {
  for (const f of readdirSync(join(PUB, dir)).sort()) {
    if (!IMG.test(f) || MADE.test(f) || SKIP.test(f)) continue;
    const file = join(PUB, dir, f), meta = await sharp(file).metadata();
    const base = basename(f, extname(f)), done = [];
    for (const w of widths) {
      if (w >= meta.width) continue;
      const out = join(PUB, dir, `${base}-${w}.webp`);
      await sharp(file).resize({ width: w }).webp({ quality, effort: 6 }).toFile(out);
      done.push(w); made++;
    }
    variants[`${dir.replace(/^\/+/, "")}/${f}`] = [meta.width, meta.height, done];
  }
}

await shrink("assets/img", [400, 800]);
await shrink("assets/clients", [240], 80);

/* لوگوی سایت */
const logo = join(PUB, "assets/logo.png"), lw = (await sharp(logo).metadata()).width;
for (const w of [160, 320]) {
  await sharp(logo).resize({ width: w }).webp({ quality: 86, effort: 6 }).toFile(join(PUB, `assets/logo-${w}.webp`));
  made++;
}
variants["assets/logo.webp"] = [lw, (await sharp(logo).metadata()).height, [160, 320]];

/* آیکون زبانه مرورگر و صفحه اصلی گوشی: لوگو وسط یک مربع */
async function icon(size, out, bg) {
  const pad = Math.round(size * 0.08), inner = size - pad * 2;
  const img = await sharp(logo).resize({ width: inner, height: inner, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: bg } })
    .composite([{ input: img, left: pad, top: pad }]).png({ compressionLevel: 9, palette: true }).toFile(join(PUB, out));
  made++;
}
const clear = { r: 0, g: 0, b: 0, alpha: 0 }, white = { r: 255, g: 255, b: 255, alpha: 1 };
await icon(32, "assets/icon-32.png", clear);
await icon(192, "assets/icon-192.png", clear);
await icon(180, "assets/apple-icon.png", white);

const ts = `/* ساخته‌شده با npm run images (scripts/images.mjs)؛ دستی تغییر ندهید.
   برای هر تصویر: [پهنا، ارتفاع، پهنای نسخه‌های کوچک‌تر]. نسخه‌ها کنار اصل با نام «نام-پهنا.webp» هستند. */
export const VARIANTS: Record<string, [number, number, number[]]> = {
${Object.entries(variants).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join("\n")}
};
`;
writeFileSync(join(ROOT, "lib/variants.ts"), ts);

let kb = 0;
for (const [p, [, , ws]] of Object.entries(variants)) for (const w of ws) kb += statSync(join(PUB, p.replace(/\.[^.]+$/, `-${w}.webp`))).size / 1024;
console.log(`${made} فایل ساخته شد (${Object.keys(variants).length} تصویر، ${Math.round(kb)} کیلوبایت نسخه کوچک)؛ فهرست در lib/variants.ts`);
