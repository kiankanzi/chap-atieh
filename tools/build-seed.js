/* چاپ آتیه — ساخت api/seed.json از js/seed.js
   سرور در اولین اجرا محتوای اولیه سایت (محصولات، فیلترها، مقاله‌ها و متن‌ها) را از این فایل می‌خواند.
   هر بار js/seed.js را پیش از اولین راه‌اندازی عوض کردید، دوباره اجرا کنید:  node tools/build-seed.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const win = {};
vm.runInNewContext(fs.readFileSync(path.join(root, "js/seed.js"), "utf8"), { window: win, Date, Object, String, Array, JSON });
const d = win.ATIEH_SEED();
const out = {};
for (const k of ["settings", "filters", "products", "samples", "articles", "faqs", "experts", "clients"]) out[k] = d[k];
fs.writeFileSync(path.join(root, "api/seed.json"), JSON.stringify(out, null, 1) + "\n");
console.log("api/seed.json:", out.products.length, "products,", out.articles.length, "articles,", out.samples.length, "samples");
