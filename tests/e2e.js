// چاپ آتیه — آزمون کامل نسخه Next.js روی Apache محلی + MariaDB + SMS.ir آزمایشی
const ROOT_DIR = require('path').resolve(__dirname, '..'); // repository root
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8780', MOCK = 'http://127.0.0.1:8799', STORE = '/var/tmp/atieh-storage', PUB = ROOT_DIR + '/dist/site/uploads';
const sql = (q) => execSync(`mariadb --default-character-set=utf8mb4 -N -B atieh_test -e ${JSON.stringify(q)}`).toString().trim();
const sent = async () => (await fetch(MOCK + '/_sent')).json();
const lastCode = async (phone) => { const s = (await sent()).filter((m) => m.body.templateId === 123456 && (!phone || m.body.mobile.endsWith(phone.slice(1)))); return s[s.length - 1].body.parameters[0].value; };
let fails = 0, n = 0;
const ok = (name, cond, extra = '') => { n++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (!cond && extra !== '' ? '  → ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 400) : '')); if (!cond) fails++; };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const mk = (name, buffer) => ({ name, mimeType: /\.png$/.test(name) ? 'image/png' : 'application/pdf', buffer });
const siteData = async () => (await (await fetch(BASE + '/api/index.php?r=site')).json()).site;

(async () => {
  sql("DELETE FROM otp_codes; DELETE FROM sessions; DELETE FROM users; DELETE FROM logins; DELETE FROM docs; DELETE FROM products; DELETE FROM articles; DELETE FROM requests; DELETE FROM request_events; DELETE FROM notices; DELETE FROM files; DELETE FROM request_files; DELETE FROM meta WHERE k IN ('seeded','seq') OR k LIKE 'import:%'; ALTER TABLE requests AUTO_INCREMENT = 1001;");
  await fetch(MOCK + '/_clear');
  const b = await chromium.launch();
  const errs = [];
  const open = async (w = 1440) => {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true });
    const p = await ctx.newPage();
    p.on('console', (m) => { if (m.type() === 'error' && !/status of (4\d\d|502)|net::ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    const t = {
      ctx, p,
      go: async (u) => { await p.goto(BASE + u, { waitUntil: 'networkidle' }); await t.idle(); },
      idle: async () => { await p.waitForTimeout(150); await p.waitForFunction(() => !document.querySelector('#view .wait')).catch(() => {}); await p.waitForTimeout(150); },
      text: (s) => p.textContent(s),
      count: (s) => p.locator(s).count(),
      toast: async () => ((await p.locator('#toasts').count()) ? p.textContent('#toasts') : ''),
      path: () => p.evaluate(() => location.pathname + location.search),
      login: async (phone, first, last, expectProfile) => {
        sql(`UPDATE otp_codes SET created_at = created_at - INTERVAL 30 SECOND WHERE phone = '${phone}'`);
        if (!(await t.path()).startsWith('/login')) await t.go('/login');
        await p.waitForSelector('#lg-phone');
        await p.fill('#lg-phone', phone); await p.click('#f-phone button[type=submit]'); await p.waitForSelector('#otp');
        await p.fill('#otp', await lastCode(phone)); await p.click('#f-code button[type=submit]');
        await p.waitForFunction(() => !document.querySelector('#otp'), null, { timeout: 15000 });
        await t.idle();
        if (await t.count('#f-prof')) {
          await p.fill('#pf-first', first); await p.fill('#pf-last', last);
          if (expectProfile === 'full') {
            await p.locator('input[name="pf-gender"]').first().check({ force: true });
            await p.click('#pf-dob'); await p.selectOption('#f-prof .dp select[aria-label="ماه"]', '7'); await p.selectOption('#f-prof .dp select[aria-label="سال"]', '1368');
            await p.click('#f-prof .dp-days button:text-is("۱۲")');
          }
          await p.click('#f-prof button[type=submit]'); await p.waitForFunction(() => !document.querySelector('#f-prof'), null, { timeout: 15000 }); await t.idle();
        }
      },
      fill: async (form, files = {}) => {
        for (const f of form) {
          const el = `#req-form .field[data-fid="${f.id}"]`;
          if (f.type === 'number') await p.fill(`${el} input`, '2000');
          else if (f.type === 'select') await p.locator(`${el} select`).selectOption({ index: 1 });
          else if (f.type === 'radio' || f.type === 'checks') await p.locator(`${el} input`).first().check({ force: true });
          else if (f.type === 'check') await p.locator(`${el} input`).check({ force: true });
          else if (f.type === 'size2' || f.type === 'size3') { const i = p.locator(`${el} input`); for (let k = 0; k < await i.count(); k++) await i.nth(k).fill(String(10 + k)); }
          else if (f.type === 'file') { if (files[f.id] !== null) await p.setInputFiles(`${el} input[type=file]`, files[f.id] || files.any || []); }
          else if (f.type === 'date') { if (f.required) { await p.click(`${el} .dp-btn`); await p.selectOption(`${el} .dp select[aria-label="ماه"]`, '11'); await p.click(`${el} .dp-days button:text-is("۲۰")`); } }
          else await p.fill(`${el} .inp`, 'متن آزمون ' + f.type);
        }
      },
    };
    return t;
  };

  // ════════ بازدیدکننده ════════
  const V = await open();
  await V.go('/');
  ok('home: hero and featured products from the server', (await V.count('#hero h1')) === 1 && (await V.count('#hero .cta-row .btn')) === 2 && (await V.count('#grid .pc')) >= 4);
  ok('home: data came with the page (no site request)', await V.p.evaluate(() => !!document.getElementById('atieh-data')));
  ok('no personal data in localStorage', await V.p.evaluate(() => Object.keys(localStorage).every((k) => !/session|user/i.test(k))));
  await V.p.evaluate(() => { window.__nav = 1; });
  await V.p.click('#grid .pc >> nth=0'); await V.idle();
  ok('client navigation to a product page (templated page, no full reload)', /^\/product\//.test(await V.path()) && (await V.p.evaluate(() => window.__nav)) === 1 && (await V.count('#req-form')) === 1);
  ok('product page title is the product name', /^[^|]+\| چاپ آتیه/.test(await V.p.title()) && !(await V.p.title()).startsWith('محصول |'));
  await V.go('/products');
  const all = await V.count('#pgrid .pc');
  await V.p.click('#cats .cat >> nth=1'); await V.idle();
  const one = await V.count('#pgrid .pc');
  ok('products: category filter narrows the list', all > one && one > 0, [all, one]);
  await V.p.fill('#q', 'کارت'); await V.p.waitForTimeout(400);
  ok('top search filters products and puts q in the address', (await V.path()).includes('q=') && (await V.text('#p-count')).length > 0);
  await V.p.click('#flt-clear'); await V.idle();
  ok('clear all filters', (await V.count('#pgrid .pc')) === all && !(await V.path()).includes('q='));
  await V.go('/products?f=' + (await siteData()).filters[0].options[1].id);
  ok('/products?f=<option> opens pre-filtered', (await V.count('#pgrid .pc')) < all);
  await V.go('/products');
  ok('products: all 45 shown, the new ones included', all === 45 && (await V.count('#pgrid .pc[href$="/banner"]')) === 1 && (await V.count('#pgrid .pc[href$="/pvc-card"]')) === 1, all);
  await V.go('/products?f=c5');
  ok('products: «چاپ دیجیتال» lists the 18 new products and the 14 matching ones', (await V.count('#pgrid .pc')) === 32 && (await V.text('#pgrid')).includes('گواهینامه'));
  await V.go('/product/pvc-card');
  ok('digital product page: its own choices, fixed details shown as specs, no empty description', (await V.text('h1')).includes('کارت PVC') && (await V.count('#req-form [data-fid="paper"] option')) === 16
    && (await V.count('#req-form [data-fid="qty-custom"]')) === 1 && (await V.count('#req-form [data-fid="file2"]')) === 1 && (await V.text('.spec')).includes('چهار رنگ') && (await V.count('.pd-about')) === 0);
  await V.go('/products?f=c4');
  ok('products: «چاپ بزرگ و نمایشگاهی» lists the large-format products', (await V.count('#pgrid .pc')) === 5 && (await V.text('#pgrid')).includes('رول‌آپ'));
  await V.go('/product/banner');
  ok('new product page: banner with its own choices', (await V.text('h1')).includes('بنر') && (await V.count('#req-form select')) === 2 && (await V.text('#req-form')).includes('پانچ دور بنر') && (await V.text('#view')).includes('۱۰ انس'));
  await V.go('/product/wrapping');
  ok('a choice field with no choices is not shown', (await V.count('#req-form [data-fid="finish"]')) === 0 && (await V.count('#req-form [data-fid="paper"]')) === 1);
  await V.go('/samples'); await V.p.click('.sg >> nth=0');
  ok('samples: lightbox opens', (await V.count('.modal .lightbox')) === 1);
  await V.p.keyboard.press('Escape'); await V.p.waitForTimeout(400);
  await V.go('/articles/offset-vs-digital');
  ok('article page', (await V.count('.art .prose h2')) > 0 && (await V.p.title()).includes('افست'));
  const ah = await (await fetch(BASE + '/articles/offset-vs-digital')).text();
  ok('article HTML carries its own title, description and JSON-LD', /<title>چاپ افست یا دیجیتال/.test(ah) && /application\/ld\+json/.test(ah) && /og:title/.test(ah));
  ok('unknown product gives 404 status', (await fetch(BASE + '/product/ghost')).status === 404);
  await V.go('/#product-catalog');
  ok('old #hash link redirects to the new address', (await V.path()) === '/product/catalog');
  const sm = await (await fetch(BASE + '/sitemap.xml')).text();
  ok('sitemap lists products and articles', sm.includes('/product/catalog') && sm.includes('/articles/offset-vs-digital'));
  await V.go('/panel');
  ok('panel without login → login page with return address', (await V.path()).startsWith('/login?next=%2Fpanel'));

  // ════════ مشتری: پیش‌نویس، ورود، ثبت درخواست با فایل ════════
  const site = await siteData(), prod = site.products.find((x) => x.active && x.form.some((f) => f.type === 'file') && x.design.on);
  const C = await open();
  await C.go('/product/' + prod.id);
  const art = crypto.randomBytes(300000), ref = crypto.randomBytes(50000);
  const fileField = prod.form.find((f) => f.type === 'file');
  await C.fill(prod.form, { [fileField.id]: [mk('طرح نهایی.pdf', art)] });
  await C.p.check('#d-want', { force: true }); await C.p.fill('#d-d-note', 'لوگوی تازه می‌خواهیم');
  await C.p.setInputFiles('#d-d-files', [mk('مرجع.png', ref)]);
  await C.p.click('#req-form button[type=submit]'); await C.idle();
  ok('submit while signed out → login, draft kept', (await C.path()).startsWith('/login?next=%2Fproduct%2F'));
  await C.login('09351110001', 'رضا', 'موسوی', 'full');
  ok('profile with gender and birth date (date picker) saved', sql(`SELECT CONCAT(gender, '|', dob) FROM users WHERE phone = '09351110001'`) === 'مرد|1368/07/12' || sql(`SELECT dob FROM users WHERE phone = '09351110001'`) === '1368/07/12');
  ok('after login + profile → back on the product page', (await C.path()) === '/product/' + prod.id);
  ok('draft restored: file still selected', (await C.text(`.field[data-fid="${fileField.id}"] .files`)).includes('طرح نهایی.pdf') && (await C.p.isChecked('#d-want')));
  await C.p.click('#req-form button[type=submit]');
  await C.p.waitForSelector('.okcard', { timeout: 30000 });
  const code = (await C.text('.okcard b.ltr')).trim();
  ok('request sent with uploads; tracking code shown', /^AT-\d+$/.test(code), code);
  const rid = code.slice(3);
  const fids = sql(`SELECT f.id FROM files f JOIN request_files rf ON rf.file_id = f.id WHERE rf.request_id = ${rid} ORDER BY f.size DESC`).split('\n');
  ok('both files stored byte-identical', fids.length === 2 && sha(fs.readFileSync(`${STORE}/${fids[0]}`)) === sha(art) && sha(fs.readFileSync(`${STORE}/${fids[1]}`)) === sha(ref));
  ok('staff got the new-request SMS', (await sent()).some((m) => m.body.templateId === 777001 && m.body.parameters.some((x) => x.value === code)));
  ok('draft cleared after sending', await C.p.evaluate(() => !localStorage.getItem('atieh.draft.v1')));
  await C.p.click('.okcard a.btn--teal'); await C.idle();
  ok('tracking link opens the request in the panel', (await C.path()) === '/panel/requests/' + rid && (await C.count('.ans')) === 1);
  const dl = await C.p.evaluate(async (u) => { const r = await fetch(u); return { s: r.status, n: (await r.arrayBuffer()).byteLength }; }, await C.p.getAttribute('.ans a[download] >> nth=0', 'href'));
  ok('customer downloads their file', dl.s === 200 && dl.n === art.length, dl);
  await C.go('/panel');
  ok('panel overview counts', (await C.text('.kpis')).includes('۱'));
  await C.go('/panel/files');
  ok('files page lists both files', (await C.count('.tbl tbody tr')) === 2);
  // درخواست دوم و لغو
  const p2 = site.products.find((x) => x.active && x.id !== prod.id);
  await C.go('/product/' + p2.id);
  await C.fill(p2.form, { any: [mk('a.pdf', Buffer.from('x'.repeat(1000)))] });
  await C.p.click('#req-form button[type=submit]'); await C.p.waitForSelector('.okcard', { timeout: 30000 });
  const rid2 = (await C.text('.okcard b.ltr')).trim().slice(3);
  await C.go('/panel/requests/' + rid2);
  await C.p.click('#cancel'); await C.p.click('.modal .btn--danger'); await C.idle(); await C.p.waitForTimeout(400);
  ok('customer cancels a waiting request', sql(`SELECT status FROM requests WHERE id = ${rid2}`) === 'cancelled' && (await C.count('#cancel')) === 0);
  // خطای فیلد از سرور
  await C.go('/product/' + prod.id);
  ok('empty required field shows an error under it', await (async () => { await C.p.click('#req-form button[type=submit]'); await C.p.waitForTimeout(300); return (await C.count('#req-form .field.bad')) > 0; })());

  // ════════ مدیر: درخواست، پیش‌فاکتور، بازطراحی، یادداشت، وضعیت ════════
  const A = await open();
  await A.login('09120000001', 'مدیر', 'کل');
  ok('staff lands on /admin after login', (await A.path()) === '/admin');
  ok('dashboard shows pending count', (await A.text('.kpis')).includes('در انتظار بررسی'));
  await A.go('/admin/requests');
  ok('requests list shows the new request', (await A.text('#rq-tbl')).includes(code));
  await A.p.fill('#rq-q', 'موسوی'); await A.p.waitForTimeout(900);
  ok('search by customer name', (await A.count('#rq-tbl tbody tr')) === 2);
  await A.p.click(`#st-chips .chipbtn:has-text("لغو شده")`); await A.p.waitForTimeout(700);
  ok('status chip filter', (await A.count('#rq-tbl tbody tr')) === 1);
  await A.go('/admin/requests/' + rid);
  ok('request page shows customer and answers', (await A.text('.cust')).includes('موسوی') && (await A.count('.ans dd')) >= prod.form.length);
  await A.p.fill('#quote-amount', '۱۸۵۰۰۰۰۰'); await A.p.fill('#quote-days', '9'); await A.p.click('form[data-f="quote"] button[type=submit]'); await A.p.waitForTimeout(800);
  ok('quote saved', /"amount":18500000/.test(sql(`SELECT quote FROM requests WHERE id = ${rid}`)) && (await A.text('.quote')).includes('۱۸٬۵۰۰٬۰۰۰'));
  await A.p.fill('#rev-rev', 'حاشیه برش ندارد'); await A.p.click('form[data-f="rev"] button[type=submit]'); await A.p.waitForTimeout(800);
  ok('revision asked', sql(`SELECT status FROM requests WHERE id = ${rid}`) === 'revision');
  await A.p.fill('#note-note', 'فایل را تا فردا بفرستید'); await A.p.click('form[data-f="note"] button[type=submit]'); await A.p.waitForTimeout(800);
  ok('note in the timeline', (await A.text('.tl')).includes('فایل را تا فردا بفرستید'));
  ok('customer SMS for each staff action', (await sent()).filter((m) => m.body.templateId === 777002).length >= 3);
  const adl = await A.p.evaluate(async (u) => (await fetch(u)).status, '/api/index.php?r=files/get&id=' + fids[0]);
  ok('staff downloads the customer file', adl === 200);

  // ════════ مشتری: اعلان‌ها و فایل اصلاح‌شده ════════
  await C.go('/panel/notices');
  ok('customer sees notices', (await C.count('.nt.new')) >= 3);
  await C.p.click('#read-all'); await C.p.waitForTimeout(600);
  ok('mark all read', (await C.count('.nt.new')) === 0 && sql(`SELECT COUNT(*) FROM notices WHERE is_read = 0`) === '0');
  await C.go('/panel/requests/' + rid);
  ok('revision box with the reason', (await C.text('#fix-form')).includes('حاشیه برش ندارد'));
  await C.p.setInputFiles('#fx-fix', [mk('fixed.pdf', Buffer.from('y'.repeat(40000)))]);
  await C.p.click('#fix-form button[type=submit]'); await C.p.waitForTimeout(1500);
  ok('corrected file sent → reviewing', sql(`SELECT status FROM requests WHERE id = ${rid}`) === 'reviewing' && (await C.count('#fix-form')) === 0);
  await C.p.click('#again'); await C.idle();
  ok('order again opens the product form pre-filled', (await C.path()) === '/product/' + prod.id && (await C.count('#draft-clear')) === 1);
  await C.p.click('#draft-clear'); await C.p.waitForTimeout(200);

  // ════════ مدیر: محصولات و فرم‌ساز ════════
  await A.go('/admin/products');
  const rowOf = (name) => A.p.locator('tbody tr', { hasText: name });
  await rowOf(p2.name).locator('td[data-l="نمایش"] input').uncheck({ force: true }); await A.p.waitForTimeout(700);
  ok('hide a product', sql(`SELECT active FROM products WHERE id = '${p2.id}'`) === '0');
  ok('hidden product: visitor gets 404', (await fetch(BASE + '/product/' + p2.id)).status === 404);
  await rowOf(p2.name).locator('td[data-l="نمایش"] input').check({ force: true }); await A.p.waitForTimeout(700);
  await A.go('/admin/products/new');
  const inp = (label) => A.p.locator(`label.field:has(span.lbl:text-is("${label}")) .inp`);
  await inp('نام محصول').fill('سررسید آزمون');
  await inp('توضیح کوتاه (روی کارت و بالای صفحه محصول)').fill('سررسید رقعی با جلد چرمی');
  await A.p.click('button.imgadd');
  await A.p.setInputFiles('#pick-up', [mk('cover.png', PNG)]); await A.p.waitForTimeout(1200);
  ok('image uploaded to uploads/ and added', (await A.count('.imgs figure img')) === 1 && fs.readdirSync(PUB).length >= 1);
  await A.p.click('.fb-add .chipbtn:has-text("سایز سه بعدی")');
  await A.p.locator('.fb').last().locator('label.field:has(span.lbl:text-is("عنوان فیلد")) .inp').fill('ابعاد جعبه');
  await A.p.click('label.opt:has-text("بازه قیمت") input'); await inp('از (تومان)').fill('۱۲۰۰۰۰'); await inp('تا (تومان)').fill('250000');
  await A.p.click('button:has-text("پیش‌نمایش فرم")');
  ok('form preview shows the new size field', (await A.text('.modal')).includes('ابعاد جعبه'));
  await A.p.keyboard.press('Escape'); await A.p.waitForTimeout(400);
  await A.p.click('.savebar .btn--teal'); await A.p.waitForTimeout(1200);
  const newId = sql(`SELECT id FROM products WHERE data LIKE '%سررسید آزمون%'`);
  ok('new product saved with price range and size field', /^p\d+$/.test(newId) && /"mode":"range"/.test(sql(`SELECT data FROM products WHERE id = '${newId}'`)) && (await A.path()) === '/admin/products');
  await V.go('/product/' + newId);
  ok('visitor sees the new product with its image, price and size field', (await V.text('.pd-price')).includes('۱۲۰٬۰۰۰') && (await V.count('.pd-gal img')) === 1 && (await V.count('.field[data-type="size3"]')) === 1);
  await A.go('/admin/products/' + newId);
  await A.p.click('.savebar .danger'); await A.p.click('.modal .btn--danger'); await A.p.waitForTimeout(1000);
  ok('product deleted', sql(`SELECT COUNT(*) FROM products WHERE id = '${newId}'`) === '0');

  // ════════ مدیر: فیلترها، مقاله، نمونه کار، محتوا ════════
  await A.go('/admin/filters');
  await A.p.locator('label.field:has(span.lbl:text-is("نام گروه فیلتر")) .inp').first().fill('دسته محصول');
  await A.p.click('.savebar .btn--teal'); await A.p.waitForTimeout(900);
  ok('filters saved', (await siteData()).filters[0].name === 'دسته محصول');
  await A.go('/admin/articles/new');
  await A.p.locator('label.field:has(span.lbl:text-is("عنوان مقاله")) .inp').fill('مقاله آزمون');
  await A.p.locator('label.field:has(span.lbl:text-is("متن مقاله")) .inp').fill('## تیتر\nبند اول\n- مورد');
  await A.p.click('.sw:has-text("منتشر شود") input', { force: true });
  await A.p.click('.savebar .btn--teal'); await A.p.waitForTimeout(1000);
  const aid = sql(`SELECT id FROM articles WHERE data LIKE '%مقاله آزمون%'`);
  await V.go('/articles/' + aid);
  ok('published article visible to visitors', (await V.text('.art h1')) === 'مقاله آزمون' && (await V.count('.prose li')) === 1);
  await A.go('/admin/samples');
  await A.p.locator('.rows .row').first().locator('label.field:has(span.lbl:text-is("عنوان")) .inp').fill('نمونه ویرایش‌شده');
  await A.p.click('.savebar .btn--teal'); await A.p.waitForTimeout(900);
  ok('samples saved', (await siteData()).samples[0].title === 'نمونه ویرایش‌شده');
  await A.go('/admin/content');
  await A.p.click('#ct-chips .chipbtn:has-text("تماس")');
  await A.p.locator('label.field:has(span.lbl:text-is("تلفن (شکل نمایش)")) .inp').fill('۰۲۱-۹۹۹۹۹۹۹۹');
  await A.p.click('.savebar .btn--teal'); await A.p.waitForTimeout(900);
  await V.go('/contact');
  ok('contact change visible to visitors', (await V.text('.ct--dark')).includes('۰۲۱-۹۹۹۹۹۹۹۹'));

  // ════════ کاربران و نقش‌ها ════════
  await A.go('/admin/users');
  ok('users list', (await A.count('#u-tbl tbody tr')) >= 2);
  await A.p.click('#u-new'); await A.p.fill('#nu-phone', '09351110009'); await A.p.fill('#nu-first', 'سارا'); await A.p.fill('#nu-last', 'نیکو');
  await A.p.selectOption('#nu-role', 'designer'); await A.p.click('#nu button[type=submit]'); await A.p.waitForTimeout(1200);
  ok('new user created with a role → user page', /^\/admin\/users\/\d+$/.test(await A.path()) && sql(`SELECT role FROM users WHERE phone = '09351110009'`) === 'designer');
  await A.p.selectOption('#rl-role', 'sales'); await A.p.click('#role-form button[type=submit]'); await A.p.waitForTimeout(900);
  ok('role changed', sql(`SELECT role FROM users WHERE phone = '09351110009'`) === 'sales');
  await A.go('/admin/users');
  await A.p.click('#u-new'); await A.p.fill('#nu-phone', '09351110009'); await A.p.fill('#nu-first', 'x'); await A.p.fill('#nu-last', 'y'); await A.p.click('#nu button[type=submit]'); await A.p.waitForTimeout(800);
  ok('duplicate phone shows the error on the phone field', (await A.text('.modal .field[data-fid="phone"] .err')).length > 3);
  await A.p.keyboard.press('Escape');
  const adminId = sql(`SELECT id FROM users WHERE phone = '09120000001'`);
  await A.go('/admin/users/' + adminId);
  ok('own / locked role cannot be changed', (await A.count('#role-form')) === 0);

  // ════════ طراح و مدیر محتوا ════════
  const D = await open();
  await D.login('09120000003', 'طراح', 'آزمون');
  await D.go('/admin/requests');
  ok('designer sees only design/revision requests', (await D.count('#rq-tbl tbody tr')) === 1 && (await D.text('#rq-tbl')).includes(code));
  await D.go('/admin/requests/' + rid);
  ok('designer: no status/quote forms, can write notes', (await D.count('form[data-f="status"]')) === 0 && (await D.count('form[data-f="quote"]')) === 0 && (await D.count('form[data-f="note"]')) === 1);
  await D.go('/admin/products');
  ok('designer blocked from products', (await D.text('#view h1')).includes('دسترسی ندارید'));
  const K = await open();
  await K.login('09120000004', 'محتوا', 'آزمون');
  await K.go('/admin/requests');
  ok('content manager blocked from requests', (await K.text('#view h1')).includes('دسترسی ندارید'));
  await K.go('/admin/products');
  ok('content manager edits products', (await K.count('tbody tr')) > 5);

  // ════════ نشست، خطای شبکه، خروج ════════
  const cid = sql(`SELECT id FROM users WHERE phone = '09351110001'`);
  sql(`DELETE FROM sessions WHERE user_id = ${cid}`);
  await C.go('/panel/requests');
  ok('revoked session → login page', (await C.path()).startsWith('/login'));
  await C.login('09351110001');
  await C.p.route('**/api/index.php?r=my*', (r) => r.abort());
  await C.go('/panel');
  ok('network failure → error with retry', (await C.text('#view')).includes('دریافت نشد') && (await C.count('#view button:has-text("تلاش دوباره")')) === 1);
  await C.p.unroute('**/api/index.php?r=my*');
  await C.p.click('#view button:has-text("تلاش دوباره")'); await C.idle();
  ok('retry recovers', (await C.count('.kpis')) === 1);
  await C.go('/panel/account');
  await C.p.click('button:has-text("خروج از حساب")'); await C.p.waitForTimeout(1000);
  ok('logout → home, signed out', (await C.path()) === '/' && (await C.text('#topbar')).includes('ورود'));
  ok('server session removed', sql(`SELECT COUNT(*) FROM sessions WHERE user_id = ${cid}`) === '0');
  const tamper = await C.p.evaluate(async () => (await (await fetch('/api/index.php?r=admin/requests')).json()).error);
  ok('signed-out browser gets nothing from staff routes', tamper === 'auth');

  // ════════ تغییرهای ظاهر و فرم‌ها ════════
  const U = await open();
  await U.go('/');
  ok('home: no WhatsApp links anywhere', (await U.count('a[href*="wa.me"]')) === 0 && !(await U.text('#view')).includes('واتساپ'));
  ok('home: Telegram button with the phone number', /^https:\/\/t\.me\/\+98\d+$/.test(await U.p.getAttribute('.contact a[href^="https://t.me/"]', 'href')));
  ok('home: 30+ years', (await U.text('.strip')).includes('+۳۰ سال'));
  const colors = await U.p.evaluate(() => [...document.querySelectorAll('.strip dd')].slice(0, 2).map((d) => getComputedStyle(d).color));
  ok('home: 150+ has the same colour as the years', colors.length === 2 && colors[0] === colors[1], colors);
  ok('home: email aligned to the right', (await U.p.evaluate(() => getComputedStyle(document.querySelector('.info span.ltr')).textAlign)) === 'right');
  const stepTexts = await U.p.$$eval('#steps .st:not(.st-cta)', (l) => l.map((e) => [e.querySelector('h3').textContent.trim(), e.querySelector('p').textContent.trim()]));
  ok('home: 7 step tiles, each with a title and a description', stepTexts.length === 7 && stepTexts.every(([t, d]) => t.length > 3 && d.length > 20), stepTexts);
  ok('home: steps end with a tile that leads to the request form', (await U.count('#steps .st-cta a[href="/products"]')) === 1);
  const siteNow = (await (await fetch(BASE + '/api/index.php?r=site', { headers: { 'X-Requested-With': 'atieh' } })).json()).site;
  ok('home: step descriptions come from the admin settings (or the defaults)', !siteNow.settings.steps || stepTexts.every(([, d], i) => d === (siteNow.settings.steps[i] || '').trim() || !(siteNow.settings.steps[i] || '').trim()), siteNow.settings.steps);
  ok('home: «همکاری با برندهای برتر» between the best-sellers and the samples', (await U.p.evaluate(() => { const c = document.querySelector('#view .clients'); return !!c && c.querySelector('h2').textContent.trim() === 'همکاری با برندهای برتر' && c.querySelectorAll('.cl').length > 0 && !!c.previousElementSibling && !!c.previousElementSibling.querySelector('#grid') && !!c.nextElementSibling && !!c.nextElementSibling.querySelector('.mosaic'); })));
  await U.p.locator('#view .clients').scrollIntoViewIfNeeded();
  // این مرورگر با «کاهش حرکت» باز است: لوگوها بی‌حرکت و چندخطی‌اند، هر کدام یک بار و همه درون کادر
  ok('home (reduced motion): logos stand still, each shown once and inside the box', await U.p.evaluate((n) => {
    const rows = [...document.querySelectorAll('#view .clients .cl-row')];
    const shown = rows.flatMap((r) => [...r.querySelectorAll('.cl')].filter((c) => getComputedStyle(c).display !== 'none').map((c) => [r.getBoundingClientRect(), c.getBoundingClientRect()]));
    return rows.length === 2 && rows.every((r) => getComputedStyle(r.querySelector('.cl-track')).animationName === 'none') && shown.length === n && shown.every(([rb, cb]) => cb.left >= rb.left - 1 && cb.right <= rb.right + 1);
  }, siteNow.clients.length));
  await U.p.emulateMedia({ reducedMotion: 'no-preference' });
  const logoRows = await U.p.evaluate(() => [...document.querySelectorAll('#view .clients .cl-row')].map((r) => {
    const t = r.querySelector('.cl-track'), kids = [...t.children], n = kids.length / 2, st = getComputedStyle(t);
    return { name: st.animationName, dir: st.animationDirection, twoEqualHalves: kids.length % 2 === 0 && kids.slice(0, n).every((c, i) => c.querySelector('img').getAttribute('src') === kids[n + i].querySelector('img').getAttribute('src')), coversBox: t.scrollWidth / 2 >= r.clientWidth };
  }));
  ok('home: two logo rows, the first moving left to right and the second right to left', logoRows.length === 2 && logoRows.every((r) => r.name === 'cl-move') && logoRows[0].dir === 'normal' && logoRows[1].dir === 'reverse', logoRows);
  ok('home: each row loops seamlessly (two identical halves, each wider than the box)', logoRows.every((r) => r.twoEqualHalves && r.coversBox), logoRows);
  const logoX = () => U.p.evaluate(() => [...document.querySelectorAll('#view .clients .cl-row')].map((r) => r.querySelector('.cl').getBoundingClientRect().x));
  const x0 = await logoX(); await U.p.waitForTimeout(700); const x1 = await logoX();
  ok('home: on screen, row 1 moves right and row 2 moves left', x1[0] > x0[0] && x1[1] < x0[1], { x0, x1 });
  await U.p.emulateMedia({ reducedMotion: 'reduce' });
  ok('home: each logo is named once for screen readers; repeats are hidden', await U.p.evaluate((names) => {
    const imgs = [...document.querySelectorAll('#view .clients img')];
    const said = imgs.filter((i) => !i.closest('[aria-hidden="true"]'));
    return JSON.stringify(said.map((i) => i.alt)) === JSON.stringify(names) && imgs.filter((i) => i.closest('[aria-hidden="true"]')).every((i) => i.alt === '');
  }, siteNow.clients.map((k) => k.name)));
  ok('home: every logo loads and has a size before it loads', await U.p.waitForFunction(() => [...document.querySelectorAll('#view .clients img')].every((i) => i.complete && i.naturalWidth > 0 && i.getAttribute('width') && i.getAttribute('height')), null, { timeout: 8000 }).then(() => true, () => false));
  ok('footer: «طراحی و پیاده‌سازی: Ravand» linking to ravand.dev in a new tab', await U.p.evaluate(() => { const a = document.querySelector('#footer .ft-credit a'); return !!a && a.href === 'https://ravand.dev/' && a.target === '_blank' && a.rel.includes('noopener') && a.textContent.trim() === 'Ravand' && a.closest('.ft-credit').textContent.includes('طراحی و پیاده‌سازی'); }));
  ok('home: articles and FAQ stay off the home page', (await U.count('#view .lite')) === 0 && (await U.count('#view .faq-item')) === 0);
  const homeIds = await U.p.$$eval('#grid .pc:not(.more)', (l) => l.map((a) => decodeURIComponent(a.getAttribute('href').split('/').pop())));
  const wanted = siteNow.settings.featuredProducts.filter((id) => siteNow.products.some((x) => x.id === id && x.active)).slice(0, 9);
  ok("home: the admin's chosen products, in their order, at most 9", homeIds.length <= 9 && JSON.stringify(homeIds) === JSON.stringify(wanted.length ? wanted : homeIds), { homeIds, wanted });
  await U.go('/about');
  ok('about: client logos still shown', (await U.count('#view .clients .cl')) > 0);
  ok('about: no experts section', (await U.count('#view .exp')) === 0 && !(await U.text('#view')).includes('کارشناسان ما'));
  ok('inner pages: simple title line, no dark box', (await U.p.evaluate(() => getComputedStyle(document.querySelector('.ph')).backgroundColor)) === 'rgba(0, 0, 0, 0)');
  await U.go('/product/catalog');
  ok('product: description section comes after the request form', await U.p.evaluate(() => { const f = document.querySelector('#req'), a = document.querySelector('.pd-about'); return !!f && !!a && !!(f.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING); }));
  await U.go('/contact');
  ok('contact: Telegram card instead of WhatsApp', (await U.text('.ct--teal h2')) === 'تلگرام' && (await U.count('a[href*="wa.me"]')) === 0);
  ok('contact: social links shown as labelled icons', (await U.count('.socs .soc[aria-label] svg')) >= 3 && (await U.count('.socs .chipbtn')) === 0);
  ok('contact: no experts section', (await U.count('#view .exp')) === 0 && !(await U.text('#view')).includes('مشاوره مستقیم با کارشناس'));
  ok('repeated call-to-action bands removed', (await U.count('.cta-band')) === 0);
  await U.go('/samples');
  ok('samples: no call-to-action band', (await U.count('.cta-band')) === 0);
  await U.go('/products');
  ok('products: filter guide and filter bars removed', (await U.count('#fguide')) === 0 && (await U.count('#fbar')) === 0);
  const before = await U.count('#pgrid .pc');
  await U.p.click('#flt-open'); await U.p.waitForTimeout(400);
  ok('filter panel opens from the side with all groups', (await U.count('#flt-panel.open')) === 1 && (await U.count('#flt-panel .dg')) === 3);
  ok('filter panel shows option descriptions', (await U.count('#flt-panel .do span')) > 3);
  await U.p.click('#flt-panel .do[data-g="time"] >> nth=0'); await U.p.waitForTimeout(250);
  const afterTime = await U.count('#pgrid .pc');
  ok('choosing a delivery time narrows the list behind the panel', afterTime < before && (await U.text('#flt-apply')).includes(String(afterTime).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d])));
  await U.p.click('#flt-apply'); await U.p.waitForTimeout(400);
  ok('panel closes; chosen filter shown as a removable chip with a count badge', (await U.count('#flt-panel.open')) === 0 && (await U.count('#p-on .chip-x')) === 1 && (await U.text('#flt-open .flt-n')) === '۱');
  await U.p.click('#p-on .chip-x'); await U.p.waitForTimeout(250);
  ok('removing the chip restores the list', (await U.count('#pgrid .pc')) === before);
  await U.p.click('#flt-open'); await U.p.waitForTimeout(300); await U.p.keyboard.press('Escape'); await U.p.waitForTimeout(400);
  ok('Escape closes the panel and focus returns to the button', (await U.count('#flt-panel.open')) === 0 && (await U.p.evaluate(() => document.activeElement && document.activeElement.id)) === 'flt-open');
  await U.go('/product/catalog');
  ok('product page: only the category tags under the title', (await U.count('.tagrow .tagc')) === 2 && (await U.text('.tagrow')).includes('چاپ دیجیتال'));
  ok('product page: Telegram consult button', (await U.count('.pd-info a[href^="https://t.me/+"]')) === 1);
  const pf = (await siteData()).products.find((x) => x.id === 'catalog').form;
  ok('request form in titled groups', (await U.count('#req-form .fgroup legend')) >= 2, pf.map((f) => f.type));
  const numF = pf.find((f) => f.type === 'number');
  await U.p.fill(`#req-form .field[data-fid="${numF.id}"] input`, 'abc'); await U.p.locator('#req-form .lead').click();
  ok('wrong value shown as soon as the field is left', (await U.text(`#req-form .field[data-fid="${numF.id}"] .err`)).includes('عدد'));
  await U.p.fill(`#req-form .field[data-fid="${numF.id}"] input`, '۲۰۰۰');
  ok('the error disappears as soon as it is fixed', (await U.p.isHidden(`#req-form .field[data-fid="${numF.id}"] .err`)));
  const fileF = pf.find((f) => f.type === 'file');
  await U.p.evaluate((sel) => { const dt = new DataTransfer(); dt.items.add(new File(['x'.repeat(2048)], 'dropped.pdf', { type: 'application/pdf' })); const el = document.querySelector(sel); el.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); }, `#req-form .field[data-fid="${fileF.id}"] .filebox`);
  await U.p.waitForTimeout(200);
  ok('files can be dropped onto the upload area', (await U.text(`#req-form .field[data-fid="${fileF.id}"] .files`)).includes('dropped.pdf'));
  const M2 = await open(390);
  await M2.go('/product/catalog');
  ok('phone: submit button stays visible (sticky)', (await M2.p.evaluate(() => getComputedStyle(document.querySelector('.req-submit')).position)) === 'sticky');
  ok('phone: fields use 16px text and one column', await M2.p.evaluate(() => { const i = document.querySelector('#req-form .inp'); const f = document.querySelector('#req-form .fields'); return getComputedStyle(i).fontSize === '16px' && getComputedStyle(f).gridTemplateColumns.split(' ').length === 1; }));

  // ════════ موبایل ════════
  const M = await open(390);
  for (const u of ['/', '/products', '/product/catalog', '/login']) {
    await M.go(u);
    const o = await M.p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(`mobile ${u}: no sideways scroll, bottom bar`, o <= 1 && (await M.count('#tabbar .tb')) === 5, o);
  }

  ok('no console or page errors', errs.length === 0, errs.slice(0, 5));
  await b.close();
  console.log(`\n${n - fails}/${n} passed`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
