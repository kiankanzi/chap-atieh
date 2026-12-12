/* چاپ آتیه — ساخت بسته بارگذاری روی هاست.
     npm run build && npm run package
   خروجی: dist/site (همان چیزی که در public_html می‌نشیند) و dist/chap-atieh-site.zip
   صفحه‌های ساخته‌شده (out/ ← _pages، _next، assets) + سرور PHP (api/) + .htaccess. فایل api/config.php هرگز در بسته نیست. */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, "out"), dist = path.join(root, "dist"), site = path.join(dist, "site");
if (!fs.existsSync(path.join(out, "index.html"))) {
  console.error("پوشه out ساخته نشده است. اول npm run build را اجرا کنید.");
  process.exit(1);
}
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(site, { recursive: true });

const skip = (rel) => /(^|\/)config\.php$/.test(rel) || /(^|\/)(storage|\.DS_Store)(\/|$)/.test(rel);
function copy(from, to, base = "") {
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (skip(rel)) continue;
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) { fs.mkdirSync(b, { recursive: true }); copy(a, b, rel); } else fs.copyFileSync(a, b);
  }
}
/* صفحه‌ها (html و txt) در پوشه _pages می‌نشینند و فقط api/page.php آن‌ها را می‌دهد؛ این‌طور هیچ پوشه‌ای
   هم‌نام صفحه‌ها (مثل products/) کنار نشانی‌ها نیست که وب‌سرور به آن «/» اضافه کند. */
const pages = path.join(site, "_pages");
fs.mkdirSync(pages, { recursive: true });
for (const e of fs.readdirSync(out, { withFileTypes: true })) {
  const a = path.join(out, e.name);
  if (e.name === "_next" || e.name === "assets") { fs.mkdirSync(path.join(site, e.name), { recursive: true }); copy(a, path.join(site, e.name), e.name); continue; }
  if (e.isDirectory()) { fs.mkdirSync(path.join(pages, e.name), { recursive: true }); copy(a, path.join(pages, e.name), e.name); }
  else if (/\.(html|txt)$/.test(e.name)) fs.copyFileSync(a, path.join(pages, e.name));
  else fs.copyFileSync(a, path.join(site, e.name));
}
fs.mkdirSync(path.join(site, "api"), { recursive: true });
copy(path.join(root, "api"), path.join(site, "api"), "api");
fs.copyFileSync(path.join(root, ".htaccess"), path.join(site, ".htaccess"));
/* فایل‌های _next/static نام یکتا دارند و می‌توانند یک سال در مرورگر بمانند */
fs.writeFileSync(path.join(site, "_next", "static", ".htaccess"),
  '<IfModule mod_headers.c>\n  Header set Cache-Control "public, max-age=31536000, immutable"\n</IfModule>\n');

/* ── zip ساده (Deflate) بدون وابستگی ── */
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function walk(dir, base = "") {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const rel = base ? `${base}/${e.name}` : e.name;
    return e.isDirectory() ? walk(path.join(dir, e.name), rel) : [rel];
  });
}
const files = walk(site).sort(), parts = [], central = [];
let offset = 0;
const d = new Date(), dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
for (const rel of files) {
  const data = fs.readFileSync(path.join(site, rel)), name = Buffer.from(rel, "utf8"), comp = zlib.deflateRawSync(data, { level: 9 });
  const crc = crc32(data), h = Buffer.alloc(30);
  h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8);
  h.writeUInt16LE(dosTime, 10); h.writeUInt16LE(dosDate, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(comp.length, 18); h.writeUInt32LE(data.length, 22);
  h.writeUInt16LE(name.length, 26); h.writeUInt16LE(0, 28);
  parts.push(h, name, comp);
  const c = Buffer.alloc(46);
  c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10);
  c.writeUInt16LE(dosTime, 12); c.writeUInt16LE(dosDate, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(data.length, 24);
  c.writeUInt16LE(name.length, 28); c.writeUInt32LE(offset, 42);
  central.push(c, name);
  offset += h.length + name.length + comp.length;
}
const cdSize = central.reduce((n, b) => n + b.length, 0), end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cdSize, 12); end.writeUInt32LE(offset, 16);
const zip = path.join(dist, "chap-atieh-site.zip");
fs.writeFileSync(zip, Buffer.concat([...parts, ...central, end]));
console.log(`${files.length} فایل در ${path.relative(root, zip)} (${Math.round(fs.statSync(zip).size / 1024)} کیلوبایت)`);
