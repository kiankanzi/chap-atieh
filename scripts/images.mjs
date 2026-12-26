/* چاپ آتیه — ساخت نسخه‌های کوچک‌تر تصویرهای public/assets برای بارگذاری سریع‌تر روی گوشی.
   پیش از هر «npm run build» خودکار اجرا می‌شود (prebuild در package.json)؛ دستی: npm run images
   فقط روی رایانه سازنده اجرا می‌شود؛ فایل‌های ساخته‌شده کنار اصل‌ها در public/assets می‌مانند و همراه بسته به هاست می‌روند.
   (تصویرهایی که مدیر از پنل بارگذاری می‌کند را خود سرور PHP کوچک می‌کند؛ api/lib/files.php)
   - عکس‌های محصول و نمونه کار (public/assets/img): نسخه‌های ۴۰۰ و ۸۰۰ پیکسلی، «نام-400.webp» و «نام-800.webp»
   - عکس بالای صفحه اصلی (hero-press.webp): نسخه‌های ۶۴۰ و ۹۶۰ پیکسلی
   - لوگوی مشتریان (public/assets/clients): نسخه ۲۴۰ پیکسلی؛ لوگوهای SVG فقط اندازه‌شان (برای نگه‌داشتن جایشان پیش از دریافت)
   - لوگوی سایت (logo.png): نسخه‌های ۱۶۰ و ۳۲۰ پیکسلی، و آیکون‌های زبانه مرورگر و صفحه اصلی گوشی
   فقط چیزی ساخته می‌شود که نیست یا از اصلش کهنه‌تر است. اصل تصویرها دست نمی‌خورد.
   فهرست نسخه‌ها و اندازه‌ها در lib/variants.ts نوشته می‌شود تا صفحه‌ها srcset و اندازه درست بگذارند. */
import { readdirSync, readFileSync, writeFileSync, statSync, existsSync } from "node:fs";
import { join, dirname, extname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUB = join(ROOT, "public");
const OUT_TS = join(ROOT, "lib/variants.ts");
const IMG = /\.(jpe?g|png|webp)$/i;
const MADE = /-\d+\.webp$/; // نسخه‌های ساخته‌شده؛ خودشان اصل حساب نمی‌شوند
const HERO = /^hero-press\.webp$/;

let sharp;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.warn("[images] کتابخانه sharp بارگذاری نشد (npm install را اجرا کنید). نسخه‌های کوچک ساخته نشدند؛ فهرست قبلی lib/variants.ts به کار می‌رود.");
  process.exit(0);
}

const variants = {};
let made = 0, kept = 0;
/** نسخه هست و از اصل تازه‌تر است */
const fresh = (src, out) => existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs;

async function shrink(dir, widths, quality, only) {
  for (const f of readdirSync(join(PUB, dir)).sort()) {
    if (!IMG.test(f) || MADE.test(f)) continue;
    if (only ? !only.test(f) : HERO.test(f)) continue;
    const file = join(PUB, dir, f), meta = await sharp(file).metadata();
    const base = basename(f, extname(f)), done = [];
    for (const w of widths) {
      if (w >= meta.width) continue;
      const out = join(PUB, dir, `${base}-${w}.webp`);
      if (fresh(file, out)) kept++;
      else { await sharp(file).resize({ width: w }).webp({ quality, effort: 6 }).toFile(out); made++; }
      done.push(w);
    }
    variants[`${dir}/${f}`] = [meta.width, meta.height, done];
  }
}

await shrink("assets/img", [400, 800], 74);
await shrink("assets/img", [640, 960], 72, HERO);
await shrink("assets/clients", [240], 80);

/* لوگوهای SVG: نسخه کوچک لازم ندارند؛ فقط پهنا و ارتفاع (از width/height یا viewBox) تا نوار لوگوها پیش از دریافت تصویر جابه‌جا نشود */
for (const f of readdirSync(join(PUB, "assets/clients")).sort()) {
  if (!/\.svg$/i.test(f)) continue;
  const tag = (readFileSync(join(PUB, "assets/clients", f), "utf8").match(/<svg\b[^>]*>/i) || [""])[0];
  const vb = tag.match(/viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i) || [];
  const w = parseFloat((tag.match(/\swidth="([\d.]+)"/i) || [])[1] || vb[1]), h = parseFloat((tag.match(/\sheight="([\d.]+)"/i) || [])[1] || vb[2]);
  if (w > 0 && h > 0) variants[`assets/clients/${f}`] = [Math.round(w), Math.round(h), []];
}

/* لوگوی سایت */
const logo = join(PUB, "assets/logo.png"), lm = await sharp(logo).metadata();
for (const w of [160, 320]) {
  const out = join(PUB, `assets/logo-${w}.webp`);
  if (fresh(logo, out)) kept++;
  else { await sharp(logo).resize({ width: w }).webp({ quality: 86, effort: 6 }).toFile(out); made++; }
}
variants["assets/logo.webp"] = [lm.width, lm.height, [160, 320]];

/* آیکون زبانه مرورگر و صفحه اصلی گوشی: لوگو وسط یک مربع */
async function icon(size, name, bg) {
  const out = join(PUB, name);
  if (fresh(logo, out)) { kept++; return; }
  const pad = Math.round(size * 0.08), inner = size - pad * 2;
  const img = await sharp(logo).resize({ width: inner, height: inner, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: bg } })
    .composite([{ input: img, left: pad, top: pad }]).png({ compressionLevel: 9, palette: true }).toFile(out);
  made++;
}
await icon(32, "assets/icon-32.png", { r: 0, g: 0, b: 0, alpha: 0 });
await icon(192, "assets/icon-192.png", { r: 0, g: 0, b: 0, alpha: 0 });
await icon(180, "assets/apple-icon.png", { r: 255, g: 255, b: 255, alpha: 1 });

const ts = `/* ساخته‌شده با scripts/images.mjs (پیش از هر npm run build)؛ دستی تغییر ندهید.
   برای هر تصویر: [پهنا، ارتفاع، پهنای نسخه‌های کوچک‌تر]. نسخه‌ها کنار اصل با نام «نام-پهنا.webp» هستند. */
export const VARIANTS: Record<string, [number, number, number[]]> = {
${Object.entries(variants).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join("\n")}
};
`;
const changed = !existsSync(OUT_TS) || readFileSync(OUT_TS, "utf8") !== ts;
if (changed) writeFileSync(OUT_TS, ts);
console.log(`[images] ${Object.keys(variants).length} تصویر: ${made} نسخه تازه ساخته شد، ${kept} نسخه از پیش آماده بود${changed ? "؛ lib/variants.ts به‌روز شد" : ""}.`);
