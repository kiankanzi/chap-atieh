// آزمون لایه داده سرور: محتوا، درخواست‌ها، فایل‌ها، کاربران و دسترسی‌ها (Apache + MariaDB محلی)
const ROOT_DIR = require('path').resolve(__dirname, '..'); // repository root
const { execSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const ROOT = (process.env.BASE || 'http://127.0.0.1:8780') + '/';
const B = ROOT + 'api/index.php?r=';
const MOCK = 'http://127.0.0.1:8799';
let fails = 0, n = 0;
const ok = (name, cond, extra = '') => { n++; if (!cond) { fails++; console.log('FAIL ' + name + (extra !== '' ? '  → ' + String(extra).slice(0, 600) : '')); } else console.log('PASS ' + name); };
const sql = (q) => execSync(`mariadb --default-character-set=utf8mb4 -N -B atieh_test -e ${JSON.stringify(q)}`).toString().trim();
const sent = async () => (await fetch(MOCK + '/_sent')).json();
const last = async () => { const s = await sent(); return s[s.length - 1]; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(route, body, { cookie, headers = {}, method, form } = {}) {
  const h = Object.assign(body && !form ? { 'Content-Type': 'application/json', 'X-Requested-With': 'atieh' } : form ? { 'X-Requested-With': 'atieh' } : {}, cookie ? { Cookie: cookie } : {}, headers);
  for (const k of Object.keys(h)) if (h[k] === null) delete h[k];
  const res = await fetch(B + route, { method: method || (body ? 'POST' : 'GET'), headers: h, body: form ? body : body ? JSON.stringify(body) : undefined });
  const buf = Buffer.from(await res.arrayBuffer()); let j = null; try { j = JSON.parse(buf.toString()); } catch (e) {}
  return { s: res.status, j, buf, text: buf.toString().slice(0, 400), headers: res.headers };
}
const login = async (phone) => {
  sql(`UPDATE otp_codes SET created_at = created_at - INTERVAL 20 SECOND WHERE phone = '${phone}'`);
  const r = await call('auth/request', { phone }); if (!r.j.ok) throw new Error('request failed: ' + r.text);
  const res = await fetch(B + 'auth/verify', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'atieh' }, body: JSON.stringify({ phone, code: (await last()).body.parameters[0].value }) });
  const j = await res.json();
  return { user: j.user, cookie: (res.headers.getSetCookie()[0] || '').split(';')[0] };
};
const prof = { first: 'رضا', last: 'موسوی', gender: 'مرد', dob: '1368/07/12', email: '', company: 'کافه رضا', city: 'تهران', address: '' };
async function upload(cookie, name, data, chunkOverride) {
  const st = await call('files/start', { name, size: data.length }, { cookie });
  if (!st.j.ok) return st;
  const chunk = chunkOverride || st.j.chunkBytes; let off = 0;
  while (off < data.length) {
    const fd = new FormData(); fd.append('chunk', new Blob([data.subarray(off, off + chunk)]), 'chunk');
    const r = await call(`files/chunk&id=${st.j.file.id}&offset=${off}`, fd, { cookie, form: true });
    if (!r.j || !r.j.ok) return r;
    off = r.j.received;
  }
  return call('files/finish', { id: st.j.file.id }, { cookie });
}
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

(async () => {
  sql("DELETE FROM otp_codes; DELETE FROM sessions; DELETE FROM users; DELETE FROM logins; DELETE FROM docs; DELETE FROM products; DELETE FROM articles; DELETE FROM requests; DELETE FROM request_events; DELETE FROM notices; DELETE FROM files; DELETE FROM request_files; DELETE FROM meta WHERE k IN ('seeded','seq') OR k LIKE 'import:%'; ALTER TABLE requests AUTO_INCREMENT = 1001;");
  await fetch(MOCK + '/_clear'); await fetch(MOCK + '/_mode?m=ok'); await fetch(MOCK + '/_tplclear');

  // ── محتوای سایت برای بازدیدکننده
  let r = await call('site');
  const site0 = r.j.site;
  ok('site: public content seeded on first call', r.s === 200 && r.j.ok && site0.products.length === 45 && site0.filters.length === 3 && site0.articles.length === 4 && site0.samples.length === 10 && site0.faqs.length === 6 && r.j.me === null, r.text);
  ok('site: products carry form, price, filters', site0.products[0].id === 'catalog' && site0.products[0].form.length > 5 && site0.products[0].active === true && site0.products.find((p) => p.id === 'poster').price.mode === 'range');
  ok('site: meta lists statuses, roles and upload limits', r.j.meta.statuses.length === 7 && r.j.meta.roles.length === 5 && r.j.meta.roles[0].caps.includes('users.edit') && r.j.meta.upload.chunkBytes > 0 && r.j.meta.upload.types.includes('pdf') && r.j.meta.otpDigits === 5, JSON.stringify(r.j.meta.upload));
  ok('site: not cached', /no-store/.test(r.headers.get('cache-control')));
  r = await call('site');
  ok('site: seeding happens only once', r.j.site.products.length === 45 && sql('SELECT COUNT(*) FROM products') === '45' && sql('SELECT COUNT(*) FROM docs') === '6');
  ok('settings: contact, about and featured list', site0.settings.contact.tel === '+982136058728' && site0.settings.about.title.length > 5 && site0.settings.featuredProducts.length === 9);

  // ── ورود نقش‌ها
  const adm = await login('09120000001'), sales = await login('09120000002'), des = await login('09120000003'), con = await login('09120000004');
  const A = await login('09351110001'), Bc = await login('09351110002');
  ok('me: role, caps and login history', adm.user.role === 'admin' && adm.user.caps.includes('users.edit') && adm.user.roleLocked === true && A.user.role === 'customer' && A.user.caps.length === 0 && A.user.logins.length === 1 && A.user.roleLocked === false, JSON.stringify(A.user));

  // ── افزوده یک‌باره محصولات (api/imports/2026-12-products.json): روی نصب تازه پس از محتوای اولیه اجرا می‌شود
  const NEW = ['flyer', 'invitation', 'greeting-card', 'diary', 'planner', 'banner', 'rollup', 'mounted-print', 'canvas'];
  const pById = (s, id) => s.products.find((p) => p.id === id);
  const fld = (p, id) => (p.form || []).find((f) => f.id === id);
  const OPT = ['select', 'radio', 'checks'];
  // ── افزوده یک‌باره محصولات چاپ دیجیتال (api/imports/2026-12-short-run.json): پس از افزوده قبلی اجرا می‌شود
  const DIG = ['certificate', 'wall-calendar', 'magazine', 'book', 'booklet', 'hardcover', 'lanyard-card', 'risograph', 'placemat', 'print', 'car-mat-paper', 'prescription', 'pvc-card', 'discount-card', 'club-card', 'warranty-card', 'loyalty-card', 'welfare-card'];
  const DIG_OLD = ['business-card', 'envelope', 'poster', 'invoice', 'labels', 'brochure', 'flyer', 'letterhead', 'catalog', 'invitation', 'folder', 'desk-calendar', 'scratch-card', 'tag'];
  ok('import: 9 new products after the seeded ones, each with a request form', JSON.stringify(site0.products.slice(18, 27).map((p) => p.id)) === JSON.stringify(NEW) && site0.products.slice(18, 27).every((p) => p.active && p.form.length >= 5 && p.about.length > 80 && p.summary && p.specs.length >= 2 && p.min >= 1), JSON.stringify(site0.products.map((p) => p.id)));
  ok('import: new choices added after the existing ones', JSON.stringify(fld(pById(site0, 'business-card'), 'paper').options.slice(0, 6)) === JSON.stringify(['گلاسه ۳۰۰ گرم', 'کتان ۳۰۰ گرم', 'کرافت ۳۰۰ گرم', 'کتان مشکی', 'PVC (پلاستیکی)', 'دولایه ضخیم']) && fld(pById(site0, 'brochure'), 'fold').options.includes('دروازه‌ای') && fld(pById(site0, 'envelope'), 'finish').options[0] === 'چسب روی درب');
  ok('import: no choice field is left without choices', site0.products.every((p) => p.form.every((f) => !OPT.includes(f.type) || f.options.length > 0)) && !fld(pById(site0, 'wrapping'), 'finish') && !fld(pById(site0, 'exhibition'), 'finish') && fld(pById(site0, 'wrapping'), 'paper').options.includes('گلاسه ۱۲۸ گرم'));
  ok('import: new category for large-format printing', site0.filters[0].options.length === 6 && site0.filters[0].options[4].id === 'c4' && site0.filters[0].options[4].label === 'چاپ بزرگ و نمایشگاهی' && JSON.stringify(pById(site0, 'exhibition').filters.cat) === JSON.stringify(['c3', 'c4']) && pById(site0, 'banner').filters.cat.includes('c4'));
  ok('import: recorded once in meta', sql("SELECT COUNT(*) FROM meta WHERE k = 'import:2026-12-products'") === '1');
  {
    const dig = site0.products.slice(27);
    ok('digital import: 18 new products after the earlier ones, no photos and no description', JSON.stringify(dig.map((p) => p.id)) === JSON.stringify(DIG) && dig.every((p) => p.active && !p.images.length && p.about === '' && p.summary && p.min >= 1 && p.price.mode === 'none' && p.design.on), JSON.stringify(site0.products.map((p) => p.id)));
    ok('digital import: every new form asks for the print run and takes files, with no empty or single-choice field', dig.every((p) => fld(p, 'qty') && fld(p, 'file') && !p.form.some((f) => f.label === 'عنوان سفارش') && p.form.every((f) => !OPT.includes(f.type) || f.options.length > (f.type === 'checks' ? 0 : 1))), dig.map((p) => p.id + ':' + p.form.map((f) => f.id)).join(' '));
    const cert = pById(site0, 'certificate');
    ok('digital import: a preset print run comes with a custom one, a custom size with its dimensions', JSON.stringify(fld(cert, 'qty').options) === JSON.stringify(['۵', '۱۰', '۲۰', '۵۰', '۱۰۰', 'تیراژ دلخواه']) && fld(cert, 'qty-custom').type === 'number' && fld(cert, 'size').options.includes('سایز دلخواه') && fld(cert, 'custom').type === 'size2' && cert.min === 5 && JSON.stringify(cert.specs) === JSON.stringify([{ k: 'نوع چاپ', v: 'رنگی' }]));
    const pvc = pById(site0, 'pvc-card');
    ok('digital import: card listings that differ only in material are one product with all the materials', fld(pvc, 'paper').options.length === 15 && fld(pvc, 'paper').options.includes('PVC ۷۶۰ میکرون طلایی براق') && fld(pvc, 'paper').options.includes('PVC ۵۰۰ میکرون شفاف') && JSON.stringify(fld(pvc, 'qty').options.slice(-2)) === JSON.stringify(['۲۰۰۰', 'تیراژ دلخواه']));
    ok('digital import: category «چاپ دیجیتال» for the new products and the 14 matching ones', site0.filters[0].options[5].id === 'c5' && site0.filters[0].options[5].label === 'چاپ دیجیتال' && dig.every((p) => p.filters.cat.includes('c5')) && DIG_OLD.every((id) => pById(site0, id).filters.cat.includes('c5')) && site0.products.filter((p) => p.filters.cat.includes('c5')).length === 32);
    const bc = pById(site0, 'business-card');
    ok('digital import: new choices for existing products come after theirs, without repeats', JSON.stringify(fld(bc, 'paper').options.slice(6)) === JSON.stringify(['کتان کهلر سفید ۳۰۰ گرم', 'ایندربورد ۲۸۰ گرم', 'مقوا کارتی ۳۰۰ گرم']) && fld(bc, 'finish').options.includes('سلفون شنی') && fld(bc, 'size').options.includes('۸٫۵ × ۵٫۵') && site0.products.every((p) => p.form.every((f) => new Set(f.options).size === f.options.length)) && fld(pById(site0, 'envelope'), 'paper').options.includes('گلاسه ۱۵۰ گرم'));
    ok('digital import: recorded once in meta', sql("SELECT COUNT(*) FROM meta WHERE k = 'import:2026-12-short-run'") === '1');
  }
  {
    // every new product passes the admin editor unchanged (the import stores exactly what an admin save would)
    let same = true, why = '';
    for (const id of [...NEW, ...DIG]) {
      const before = pById(site0, id);
      const s = await call('admin/products/save', { product: before }, { cookie: con.cookie });
      if (s.s !== 200 || JSON.stringify(pById(s.j.site, id)) !== JSON.stringify(before)) { same = false; why = id + ' ' + s.text; break; }
    }
    ok('import: new products save unchanged through the admin editor', same, why);
    // a site that was set up before the import: admin edits stay, new things arrive once
    const bc = pById(site0, 'business-card');
    const edited = Object.assign(JSON.parse(JSON.stringify(bc)), { summary: 'ویرایش مدیر' });
    edited.form = edited.form.filter((f) => f.id !== 'finish');
    fld(edited, 'paper').options = ['گلاسه ۳۰۰ گرم', 'کتان ۳۰۰ گرم'];
    let s = await call('admin/products/save', { product: edited }, { cookie: con.cookie });
    const fl0 = JSON.parse(JSON.stringify(s.j.site.filters)); fl0[0].options = fl0[0].options.filter((o) => o.id !== 'c4' && o.id !== 'c5');
    s = await call('admin/filters/save', { filters: fl0 }, { cookie: con.cookie });
    sql(`DELETE FROM products WHERE id IN (${[...NEW, ...DIG].map((x) => `'${x}'`).join(',')}); DELETE FROM meta WHERE k LIKE 'import:%'`);
    ok('older site: before the imports there are 18 products and no c4 or c5', s.s === 200 && sql('SELECT COUNT(*) FROM products') === '18' && !s.j.site.filters[0].options.some((o) => o.id === 'c4' || o.id === 'c5'), s.text);
    s = await call('site');
    const bc2 = pById(s.j.site, 'business-card');
    ok('older site: the imports add the 9 and then the 18 products at the end, once', JSON.stringify(s.j.site.products.slice(18).map((p) => p.id)) === JSON.stringify([...NEW, ...DIG]) && sql("SELECT COUNT(*) FROM meta WHERE k = 'import:2026-12-products'") === '1' && sql("SELECT COUNT(*) FROM meta WHERE k = 'import:2026-12-short-run'") === '1');
    ok('older site: admin edits are kept (summary, removed field) and new choices are added', bc2.summary === 'ویرایش مدیر' && !fld(bc2, 'finish') && JSON.stringify(fld(bc2, 'paper').options) === JSON.stringify(fld(bc, 'paper').options), JSON.stringify(bc2.form.map((f) => f.id)));
    ok('older site: category c4 added back once and given to exhibition items again', s.j.site.filters[0].options.filter((o) => o.id === 'c4').length === 1 && pById(s.j.site, 'exhibition').filters.cat.includes('c4'));
    ok('older site: category c5 added back once, after c4, and given to the matching products again', JSON.stringify(s.j.site.filters[0].options.map((o) => o.id)) === JSON.stringify(['c0', 'c1', 'c2', 'c3', 'c4', 'c5']) && DIG_OLD.every((id) => pById(s.j.site, id).filters.cat.includes('c5')));
    sql("DELETE FROM products WHERE id = 'canvas'");
    s = await call('site');
    ok('import runs once: a product deleted afterwards does not come back', !pById(s.j.site, 'canvas') && s.j.site.products.length === 44);
    sql("DELETE FROM meta WHERE k LIKE 'import:%'");
    s = await call('site');
    ok('running the imports again adds only what is missing (no duplicates)', s.j.site.products.length === 45 && s.j.site.products[44].id === 'canvas' && fld(pById(s.j.site, 'business-card'), 'paper').options.length === 9 && s.j.site.filters[0].options.length === 6 && s.j.site.products.every((p) => p.form.every((f) => new Set(f.options).size === f.options.length)));
    s = await call('admin/products/save', { product: bc }, { cookie: con.cookie });
    ok('business card restored for the rest of the run', s.s === 200 && JSON.stringify(pById(s.j.site, 'business-card')) === JSON.stringify(bc));
  }

  // ── افزوده یک‌باره لوگوی همکاران (api/imports/2026-12-clients.json): جای فهرست پیش‌فرض قبلی را می‌گیرد، فهرست ویرایش‌شده مدیر را نه
  {
    const LOGOS = ['snappfood.svg', 'tejarat.svg', 'technolife.svg', 'irancell.svg', 'blu-bank.svg', 'jeanswest.svg', 'banimode.svg', 'hamrah-aval.svg', 'pasargad.svg', 'azki.svg', 'ronix.webp', 'sadad.svg', 'etka.svg'];
    const OLD = [['k1', 'کوکاکولا', 'cocacola.svg', 2.3], ['k2', 'پپسی', 'pepsi.png', 1.25], ['k3', 'نامی خودرو', 'nami.webp', 1.1], ['k4', 'جوجو', 'jojo.webp', 1.45], ['k5', 'سداد', 'sadad.svg', 0.72]]
      .map(([id, name, f, h]) => ({ id, name, logo: 'assets/clients/' + f, h }));
    const files = (s) => s.clients.map((k) => k.logo.split('/').pop());
    const setClients = (v) => call('admin/content/save', { key: 'clients', value: v }, { cookie: con.cookie });
    ok('clients: a new install shows the 13 partner logos in order, each with a name and a size', JSON.stringify(files(site0)) === JSON.stringify(LOGOS) && site0.clients.every((k) => k.name && k.h > 0 && /^k-[a-z-]+$/.test(k.id)), JSON.stringify(site0.clients));
    ok('clients: every logo file exists in the site', LOGOS.every((f) => fs.existsSync(require('path').join(ROOT_DIR, 'public/assets/clients', f))));
    ok('clients: import recorded once', sql("SELECT COUNT(*) FROM meta WHERE k = 'import:2026-12-clients'") === '1');
    let s = await setClients(OLD);
    ok('older site: still showing the old default logos', s.s === 200 && JSON.stringify(s.j.site.clients) === JSON.stringify(OLD), s.text);
    sql("DELETE FROM meta WHERE k = 'import:2026-12-clients'");
    s = await call('site');
    ok('older site with the old default logos: they are replaced by the 13 new logos', JSON.stringify(s.j.site.clients) === JSON.stringify(site0.clients), JSON.stringify(s.j.site.clients));
    await setClients([{ id: 'kx', name: 'برند مدیر', logo: 'assets/clients/pepsi.png', h: 1.2 }, { id: 'ky', name: 'سداد', logo: 'assets/clients/sadad.svg', h: 0.8 }]);
    sql("DELETE FROM meta WHERE k = 'import:2026-12-clients'");
    s = await call('site');
    ok("older site with an edited list: the admin's logos stay and only the missing new ones are added at the end", s.j.site.clients.length === 14 && s.j.site.clients[0].name === 'برند مدیر' && s.j.site.clients[1].h === 0.8 && JSON.stringify(files(s.j.site).slice(2)) === JSON.stringify(LOGOS.filter((f) => f !== 'sadad.svg')), JSON.stringify(files(s.j.site)));
    s = await call('site');
    ok('clients import runs once', s.j.site.clients.length === 14 && sql("SELECT COUNT(*) FROM meta WHERE k = 'import:2026-12-clients'") === '1');
    s = await setClients(site0.clients);
    ok('clients restored for the rest of the run', s.s === 200 && JSON.stringify(s.j.site.clients) === JSON.stringify(site0.clients));
  }

  // ── دسترسی‌ها
  r = await call('my'); ok('anonymous: my → 401', r.s === 401 && r.j.error === 'auth');
  r = await call('admin/requests', null, { cookie: A.cookie }); ok('customer: admin/requests → 403', r.s === 403 && r.j.error === 'forbidden');
  r = await call('admin/users', null, { cookie: A.cookie }); ok('customer: admin/users → 403', r.s === 403);
  r = await call('admin/summary', null, { cookie: A.cookie }); ok('customer: admin/summary → 403', r.s === 403);
  r = await call('admin/products/save', { product: { name: 'هک' } }, { cookie: A.cookie }); ok('customer: product save → 403', r.s === 403);
  r = await call('admin/products/save', { product: { name: 'هک' } }, { cookie: sales.cookie }); ok('sales: product save → 403', r.s === 403);
  r = await call('admin/products/save', { product: { name: 'هک' } }); ok('anonymous: product save → 401', r.s === 401);
  r = await call('admin/content/save', { key: 'about', value: { title: 'x', body: 'y' } }, { cookie: des.cookie }); ok('designer: content save → 403', r.s === 403);
  r = await call('admin/users', null, { cookie: con.cookie }); ok('content manager: users → 403', r.s === 403);
  r = await call('requests/create', { productId: 'catalog', answers: {} }, { cookie: A.cookie, headers: { 'X-Requested-With': null } }); ok('data POST without site header → 403', r.s === 403 && r.j.error === 'origin');
  r = await call('requests/create', { productId: 'catalog', answers: {} }, { cookie: A.cookie, headers: { Origin: 'https://evil.example' } }); ok('data POST from a foreign origin → 403', r.s === 403);
  r = await call('requests/create', null, { cookie: A.cookie, method: 'GET' }); ok('GET on a data POST route → 405', r.s === 405);
  r = await call('my', {}, { cookie: A.cookie }); ok('POST on a GET route → 405', r.s === 405, r.text);
  r = await call('requests/note', { id: 1, text: 'x'.repeat(250000) }, { cookie: sales.cookie }); ok('oversized JSON body → 413', r.s === 413, r.s);

  // ── محصولات
  const base = site0.products.find((p) => p.id === 'letterhead');
  r = await call('admin/products/flags', { id: 'letterhead', active: false }, { cookie: con.cookie });
  ok('content manager hides a product; reply carries the fresh site', r.s === 200 && r.j.site.products.length === 45 && r.j.site.products.find((p) => p.id === 'letterhead').active === false);
  r = await call('site'); ok('hidden product is not in the public site', r.j.site.products.length === 44 && !r.j.site.products.some((p) => p.id === 'letterhead'));
  r = await call('site', null, { cookie: A.cookie }); ok('customers do not see hidden products either', r.j.site.products.length === 44 && r.j.me.phone === '09351110001');
  r = await call('site', null, { cookie: sales.cookie }); ok('sales (no products access) does not see hidden products', r.j.site.products.length === 44);
  r = await call('admin/products/save', { product: Object.assign({}, base, { name: '  ' }) }, { cookie: con.cookie }); ok('product without a name → 422', r.s === 422 && r.j.field === 'name');
  r = await call('admin/products/save', { product: Object.assign({}, base, { price: { mode: 'range', from: 100, to: 50 } }) }, { cookie: con.cookie }); ok('price range upside down → 422', r.s === 422 && r.j.field === 'price');
  r = await call('admin/products/save', { product: Object.assign({}, base, { form: [{ id: 'x', type: 'select', label: 'جنس', options: [] }] }) }, { cookie: con.cookie }); ok('select field without options → 422', r.s === 422);
  r = await call('admin/products/save', { product: Object.assign({}, base, { form: [{ id: 'x', type: 'script', label: 'جنس' }] }) }, { cookie: con.cookie }); ok('unknown field type → 422', r.s === 422);
  r = await call('admin/products/save', { product: { id: 'nope', name: 'x' } }, { cookie: con.cookie }); ok('saving an unknown product id → 404', r.s === 404);
  const np = {
    name: '  استیکر <script>alert(1)</script>  ', summary: 'برچسب', about: 'خط اول\r\nخط دوم', min: '۲۵۰', active: true, hack: 'drop me',
    images: ['assets/img/labels.jpg', 'javascript:alert(1)', 'https://evil.example/x.png', 'uploads/../api/config.php', 'uploads/abc.webp', 'data:image/png;base64,AAAA'],
    specs: [{ k: 'جنس', v: 'PVC' }, { k: '', v: 'x' }], filters: { cat: ['c3', 'zzz'], bogus: ['c0'], fin: 'n1' },
    price: { mode: 'fixed', from: '۱٬۲۰۰٬۰۰۰', to: 999, note: 'هزار عدد' }, notice: { on: 1, title: 'توجه', text: 'متن' }, design: { on: true },
    form: [
      { id: 'qty', type: 'number', label: 'تیراژ', required: true, half: true },
      { id: 'qty', type: 'select', label: 'جنس', options: ['PVC', 'PVC', '', 'کاغذ'], required: true },
      { type: 'size3', label: 'ابعاد', dims: ['عرض', '', 'عمق'], unit: 'میلی‌متر', required: true },
      { id: 'file', type: 'file', label: 'فایل طرح' }, { id: 'ok', type: 'check', label: 'قوانین را می‌پذیرم', required: true },
      { id: 'due', type: 'date', label: 'تاریخ' }, { id: 'fin', type: 'checks', label: 'خدمات', options: ['سلفون', 'طلاکوب'] }, { id: 'desc', type: 'textarea', label: 'توضیح' },
    ],
  };
  // the home page already shows 9 products (the seed): a 10th is refused before anything is saved
  r = await call('admin/products/save', { product: np, featured: true }, { cookie: con.cookie });
  ok('new product for a full home page (9) → 409, nothing saved', r.s === 409 && r.j.error === 'featured_full' && (await call('site', null, { cookie: con.cookie })).j.site.products.length === site0.products.length, r.text);
  r = await call('admin/products/flags', { id: site0.settings.featuredProducts[8], featured: false }, { cookie: con.cookie });
  ok('removing one product from the home page', r.s === 200 && r.j.site.settings.featuredProducts.length === 8);
  r = await call('admin/products/save', { product: np, featured: true }, { cookie: con.cookie });
  const pid = r.j.id, sp = r.j.ok ? r.j.site.products.find((p) => p.id === pid) : {};
  ok('new product saved with a server id, placed last', r.s === 200 && /^p\d+$/.test(pid) && r.j.site.products[r.j.site.products.length - 1].id === pid, r.text);
  ok('product cleaned: text trimmed, numbers parsed, junk keys dropped', sp.name === 'استیکر <script>alert(1)</script>' && sp.min === 250 && sp.hack === undefined && sp.about === 'خط اول\nخط دوم' && sp.price.from === 1200000 && sp.price.to === '' && sp.specs.length === 1, JSON.stringify(sp).slice(0, 400));
  ok('only images from the site folders are kept', JSON.stringify(sp.images) === JSON.stringify(['assets/img/labels.jpg', 'uploads/abc.webp']), JSON.stringify(sp.images));
  ok('product filters limited to real groups and options', JSON.stringify(sp.filters) === JSON.stringify({ cat: ['c3'], time: [], fin: [] }), JSON.stringify(sp.filters));
  ok('form cleaned: duplicate ids fixed, options de-duplicated, size dims filled', sp.form.length === 8 && new Set(sp.form.map((f) => f.id)).size === 8 && JSON.stringify(sp.form[1].options) === JSON.stringify(['PVC', 'کاغذ']) && JSON.stringify(sp.form[2].dims) === JSON.stringify(['عرض', 'عرض', 'عمق']) && sp.form[2].unit === 'میلی‌متر', JSON.stringify(sp.form.slice(0, 3)));
  ok('featured flag added the product to the end of the home list', r.j.site.settings.featuredProducts.length === 9 && r.j.site.settings.featuredProducts[8] === pid);
  const homeBefore = JSON.stringify(r.j.site.settings.featuredProducts);
  r = await call('admin/products/save', { product: Object.assign({}, sp), featured: true }, { cookie: con.cookie });
  ok('saving a product already on the home page keeps its place', r.s === 200 && JSON.stringify(r.j.site.settings.featuredProducts) === homeBefore, JSON.stringify(r.j.site.settings.featuredProducts));
  r = await call('admin/products/flags', { id: site0.settings.featuredProducts[0], featured: true }, { cookie: con.cookie });
  ok('switching on a product already on a full home page is fine and keeps the order', r.s === 200 && JSON.stringify(r.j.site.settings.featuredProducts) === homeBefore);
  const outsider = site0.products.map((p) => p.id).find((id) => !r.j.site.settings.featuredProducts.includes(id) && id !== pid);
  r = await call('admin/products/flags', { id: outsider, featured: true }, { cookie: con.cookie }); ok('switch on a 10th home product → 409', r.s === 409 && r.j.error === 'featured_full');
  const szId = sp.form[2].id, selId = sp.form[1].id;

  // ── فیلترها
  const fl = JSON.parse(JSON.stringify(site0.filters));
  fl[2].options = fl[2].options.filter((o) => o.id !== 'n1'); fl[0].options.push({ label: 'دسته تازه', desc: 'توضیح' }); fl.push({ name: '', options: [] });
  r = await call('admin/filters/save', { filters: fl }, { cookie: con.cookie }); ok('filter group without a name → 422', r.s === 422);
  fl.pop();
  r = await call('admin/filters/save', { filters: fl }, { cookie: con.cookie });
  ok('filters saved; new option gets an id', r.s === 200 && r.j.site.filters[0].options.length === 7 && /^o[a-f0-9]{10}$/.test(r.j.site.filters[0].options[6].id), r.text);
  ok('removed filter option is pruned from every product', r.j.site.products.every((p) => !(p.filters.fin || []).includes('n1')) && r.j.site.products.find((p) => p.id === 'catalog').filters.fin.includes('n4'));

  // ── مقاله‌ها
  r = await call('admin/articles/save', { article: { title: 'مقاله آزمایشی', body: '' } }, { cookie: con.cookie }); ok('article without body → 422', r.s === 422);
  r = await call('admin/articles/save', { article: { title: 'مقاله آزمایشی', body: 'متن\n## تیتر', tag: 'راهنما', img: 'https://evil.example/a.png', mins: 'x', published: false } }, { cookie: con.cookie });
  const aid = r.j.id;
  ok('draft article saved; foreign image dropped', r.s === 200 && /^a\d+$/.test(aid) && r.j.site.articles.find((a) => a.id === aid).img === '' && r.j.site.articles.find((a) => a.id === aid).mins === 1 && r.j.site.articles.find((a) => a.id === aid).published === false, r.text);
  r = await call('site'); ok('draft article hidden from the public', !r.j.site.articles.some((a) => a.id === aid) && r.j.site.articles.length === 4);
  r = await call('admin/articles/flags', { id: aid, published: true }, { cookie: con.cookie });
  r = await call('site'); ok('published article appears, newest first', r.j.site.articles.length === 5 && r.j.site.articles[0].id === aid && /^\d{4}-\d\d-\d\dT/.test(r.j.site.articles[0].date));
  r = await call('admin/articles/delete', { id: aid }, { cookie: con.cookie });
  r = await call('admin/articles/delete', { id: aid }, { cookie: con.cookie }); ok('article deleted; second delete → 404', r.s === 404 && sql('SELECT COUNT(*) FROM articles') === '4');

  // ── نمونه کارها و متن‌ها
  r = await call('admin/samples/save', { samples: [{ title: 'بدون عکس', img: '' }] }, { cookie: con.cookie }); ok('sample without image → 422', r.s === 422);
  r = await call('admin/samples/save', { samples: site0.samples.slice(0, 3).concat([{ title: 'نمونه تازه', tag: 'لیبل', img: 'assets/img/labels.jpg', featured: 1 }]) }, { cookie: con.cookie });
  ok('samples replaced as a list', r.s === 200 && r.j.site.samples.length === 4 && r.j.site.samples[3].featured === true && r.j.site.samples[3].id.length > 3);
  r = await call('admin/content/save', { key: 'contact', value: { phone: '۰۲۱-۱۲۳۴', tel: '+98 21 1234', whatsapp: '+98 910 000 0000', email: 'bad', address: 'تهران', hours: 'شنبه\nیکشنبه', instagram: 'javascript:alert(1)', telegram: 'https://t.me/x' } }, { cookie: con.cookie });
  const ct = r.j.site.settings.contact;
  ok('contact cleaned: unsafe link and bad email dropped, numbers normalised', r.s === 200 && ct.instagram === '' && ct.telegram === 'https://t.me/x' && ct.email === '' && ct.tel === '+98211234' && ct.whatsapp === '989100000000' && ct.hours === 'شنبه\nیکشنبه', JSON.stringify(ct));
  ok('contact save kept about and featured', r.j.site.settings.about.title === site0.settings.about.title && r.j.site.settings.featuredProducts.length === 9);
  r = await call('admin/content/save', { key: 'featured', value: ['catalog', 'ghost', pid, 'catalog'] }, { cookie: con.cookie });
  ok('featured list keeps only real products, in order', JSON.stringify(r.j.site.settings.featuredProducts) === JSON.stringify(['catalog', pid]), JSON.stringify(r.j.site.settings.featuredProducts));
  const ten = site0.products.map((p) => p.id).slice(0, 10);
  r = await call('admin/content/save', { key: 'featured', value: ten }, { cookie: con.cookie }); ok('home list of 10 products → 422', r.s === 422 && r.j.field === 'featured');
  r = await call('admin/content/save', { key: 'featured', value: ten.slice(0, 9).reverse() }, { cookie: con.cookie });
  ok('home list of 9 saved in the chosen order', r.s === 200 && JSON.stringify(r.j.site.settings.featuredProducts) === JSON.stringify(ten.slice(0, 9).reverse()));
  // the seven order steps on the home page: descriptions only, 7 entries
  r = await call('admin/content/save', { key: 'steps', value: ['  مشاوره با کارشناس ما  ', 'ی'.repeat(300), 5] }, { cookie: con.cookie });
  const stp = r.j.site && r.j.site.settings.steps;
  ok('step descriptions saved: always 7, trimmed, length-capped, non-text dropped', r.s === 200 && stp.length === 7 && stp[0] === 'مشاوره با کارشناس ما' && stp[1].length === 220 && stp[2] === '' && stp[6] === '', JSON.stringify(stp));
  r = await call('admin/content/save', { key: 'steps', value: 'not a list' }, { cookie: con.cookie }); ok('step descriptions must be a list → 422', r.s === 422);
  r = await call('admin/content/save', { key: 'steps', value: ['x'] }, { cookie: sales.cookie }); ok('sales cannot change the steps → 403', r.s === 403);
  const stepsText = ['نیاز شما را می‌شنویم.', 'پیش‌فاکتور می‌گیرید.', 'ماکت آماده می‌شود.', 'زینک ساخته می‌شود.', 'چاپ می‌شود.', 'خدمات تکمیلی انجام می‌شود.', 'ارسال می‌شود.'];
  r = await call('admin/content/save', { key: 'steps', value: stepsText }, { cookie: con.cookie });
  ok('seven step descriptions saved and shared in the site data', JSON.stringify(r.j.site.settings.steps) === JSON.stringify(stepsText) && JSON.stringify((await call('site')).j.site.settings.steps) === JSON.stringify(stepsText));
  r = await call('admin/content/save', { key: 'faqs', value: [{ q: 'پرسش؟', a: 'پاسخ' }, { q: '', a: 'x' }] }, { cookie: con.cookie }); ok('faqs saved; empty rows dropped', r.j.site.faqs.length === 1);
  r = await call('admin/content/save', { key: 'experts', value: [{ name: 'نادر', role: 'کارشناس', phone: '021-1234', whatsapp: '98910' }, { name: '' }] }, { cookie: con.cookie }); ok('experts saved', r.j.site.experts.length === 1 && r.j.site.experts[0].phone === '0211234');
  r = await call('admin/content/save', { key: 'clients', value: [{ name: 'برند', logo: 'assets/clients/pepsi.png', h: '1.4' }, { name: 'x', logo: 'http://x/y.png' }] }, { cookie: con.cookie }); ok('clients saved; foreign logo dropped', r.j.site.clients.length === 1 && r.j.site.clients[0].h === 1.4);
  r = await call('admin/content/save', { key: 'about', value: { title: 'درباره', body: 'متن' } }, { cookie: con.cookie }); ok('about saved', r.j.site.settings.about.body === 'متن');
  r = await call('admin/content/save', { key: 'secret', value: {} }, { cookie: con.cookie }); ok('unknown content key → 422', r.s === 422);

  // ── تصویر سایت
  let fd = new FormData(); fd.append('image', new Blob([PNG], { type: 'image/png' }), 'x.png');
  r = await call('admin/images/upload', fd, { cookie: con.cookie, form: true });
  const imgUrl = r.j.url;
  ok('image upload returns a site path', r.s === 200 && /^uploads\/[a-f0-9]{16}\.png$/.test(imgUrl), r.text);
  let res = await fetch(ROOT + imgUrl); ok('uploaded image is served as a PNG', res.status === 200 && /image\/png/.test(res.headers.get('content-type')) && Buffer.from(await res.arrayBuffer()).equals(PNG));
  fd = new FormData(); fd.append('image', new Blob(['<?php echo 1;'], { type: 'image/png' }), 'x.png');
  r = await call('admin/images/upload', fd, { cookie: con.cookie, form: true }); ok('non-image upload → 415', r.s === 415);
  fd = new FormData(); fd.append('image', new Blob([PNG]), 'x.php');
  r = await call('admin/images/upload', fd, { cookie: con.cookie, form: true }); ok('image named .php is stored as .png', r.s === 200 && /\.png$/.test(r.j.url));
  fd = new FormData(); fd.append('image', new Blob([PNG]), 'x.png');
  r = await call('admin/images/upload', fd, { cookie: A.cookie, form: true }); ok('customer image upload → 403', r.s === 403);
  fd = new FormData(); fd.append('image', new Blob([PNG]), 'x.png');
  r = await call('admin/images/upload', fd, { cookie: con.cookie, form: true, headers: { 'X-Requested-With': null } }); ok('image upload without site header → 403', r.s === 403);
  res = await fetch(ROOT + 'uploads/'); ok('uploads folder does not list files', !/[0-9a-f]{16}\.(png|webp|jpg)/.test(await res.text()));

  // ── نسخه‌های کوچک تصویرهای بارگذاری‌شده (GD روی سرور)
  const sharp = require(ROOT_DIR + '/node_modules/sharp');
  const UP = ROOT_DIR + '/dist/site/uploads/';
  const bigJpg = await sharp({ create: { width: 1200, height: 900, channels: 3, background: { r: 30, g: 140, b: 150 } } }).jpeg({ quality: 80 }).toBuffer();
  fd = new FormData(); fd.append('image', new Blob([bigJpg], { type: 'image/jpeg' }), 'big.jpg');
  r = await call('admin/images/upload', fd, { cookie: con.cookie, form: true });
  const bigUrl = (r.j && r.j.url) || '', bigBase = bigUrl.replace(/\.jpg$/, '');
  ok('large image upload keeps the original', r.s === 200 && /^uploads\/[a-f0-9]{16}\.jpg$/.test(bigUrl), r.text);
  for (const w of [400, 800]) {
    res = await fetch(ROOT + bigBase + `-${w}.webp`);
    const meta = res.status === 200 ? await sharp(Buffer.from(await res.arrayBuffer())).metadata() : {};
    ok(`server made a ${w}px WebP version on upload`, res.status === 200 && meta.format === 'webp' && meta.width === w && meta.height === Math.round(900 * w / 1200), res.status + ' ' + JSON.stringify(meta).slice(0, 80));
  }
  const pngT = await sharp({ create: { width: 640, height: 480, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
  fd = new FormData(); fd.append('image', new Blob([pngT], { type: 'image/png' }), 't.png');
  r = await call('admin/images/upload', fd, { cookie: con.cookie, form: true });
  res = await fetch(ROOT + r.j.url.replace(/\.png$/, '-400.webp')); const pm = res.status === 200 ? await sharp(Buffer.from(await res.arrayBuffer())).metadata() : {};
  res = await fetch(ROOT + r.j.url.replace(/\.png$/, '-800.webp'));
  ok('transparent PNG: 400px version keeps transparency; no version wider than the original', pm.format === 'webp' && pm.hasAlpha === true && res.status === 404, JSON.stringify(pm).slice(0, 80));
  res = await fetch(ROOT + imgUrl.replace(/\.png$/, '-400.webp')); ok('tiny image gets no smaller versions', res.status === 404);
  r = await call('site', null, { cookie: con.cookie });
  const samplesNow = r.j.site.samples;
  r = await call('admin/samples/save', { samples: [{ title: 'نمونه بارگذاری‌شده', tag: 'لیبل', img: bigUrl }].concat(samplesNow) }, { cookie: con.cookie });
  ok('site data lists the uploaded image size and versions', r.s === 200 && JSON.stringify(r.j.site.imgs[bigUrl]) === JSON.stringify([1200, 900, [400, 800]]), JSON.stringify(r.j.site.imgs));
  ok('images missing on disk are left out of the list', r.j.site.imgs['uploads/abc.webp'] === undefined);
  fs.unlinkSync(UP + bigBase.slice(8) + '-400.webp'); fs.unlinkSync(UP + bigBase.slice(8) + '-800.webp');
  r = await call('site', null, { cookie: con.cookie }); ok('versions missing on disk drop out of the list', JSON.stringify(r.j.site.imgs[bigUrl]) === JSON.stringify([1200, 900, []]), JSON.stringify(r.j.site.imgs[bigUrl]));
  r = await call('admin/samples/save', { samples: r.j.site.samples }, { cookie: con.cookie });
  ok('saving content makes missing versions of older uploads', JSON.stringify(r.j.site.imgs[bigUrl]) === JSON.stringify([1200, 900, [400, 800]]) && fs.existsSync(UP + bigBase.slice(8) + '-800.webp'), JSON.stringify(r.j.site.imgs[bigUrl]));
  r = await call('admin/products/save', { product: Object.assign({}, sp, { images: [bigUrl].concat(sp.images) }) }, { cookie: con.cookie });
  res = await fetch(ROOT + 'product/' + pid, { headers: { cookie: con.cookie } }); const ph = await res.text();
  const slot = (ph.match(/<img data-lcp="0"[^>]*>/) || [''])[0];
  ok('product page fills its photo slot with the uploaded image and its versions', slot.includes(`src="/${bigUrl}"`) && slot.includes(`/${bigBase}-400.webp 400w, /${bigBase}-800.webp 800w, /${bigUrl} 1200w`), slot);
  r = await call('admin/products/save', { product: sp }, { cookie: con.cookie });
  ok('product images restored', JSON.stringify(r.j.site.products.find((p) => p.id === pid).images) === JSON.stringify(sp.images));
  r = await call('admin/samples/save', { samples: samplesNow }, { cookie: con.cookie }); ok('samples restored', r.j.site.samples.length === samplesNow.length);

  // ── درخواست: اعتبارسنجی
  const good = (extra = {}) => Object.assign({ qty: '۱۰۰۰', [selId]: 'PVC', [szId]: ['۱۲٫۵', 8, '3'], ok: true, due: '۱۴۰۵/۱۱/۲۰', fin: ['طلاکوب', 'جعلی'], desc: 'خط ۱\nخط ۲', extra: 'نادیده' }, extra);
  r = await call('requests/create', { productId: pid, answers: good() }); ok('anonymous request → 401', r.s === 401);
  r = await call('requests/create', { productId: pid, answers: good() }, { cookie: A.cookie }); ok('request before completing the profile → 403', r.s === 403 && r.j.error === 'profile');
  await call('auth/profile', prof, { cookie: A.cookie }); await call('auth/profile', Object.assign({}, prof, { first: 'مینا', last: 'کاظمی', gender: 'زن', company: 'گلخانه' }), { cookie: Bc.cookie });
  r = await call('requests/create', { productId: 'letterhead', answers: {} }, { cookie: A.cookie }); ok('request for a hidden product → 404', r.s === 404);
  r = await call('requests/create', { productId: 'ghost', answers: {} }, { cookie: A.cookie }); ok('request for an unknown product → 404', r.s === 404);
  r = await call('requests/create', { productId: pid, answers: good({ qty: '' }) }, { cookie: A.cookie }); ok('missing required answer → 422 naming the field', r.s === 422 && r.j.field === 'qty', r.text);
  r = await call('requests/create', { productId: pid, answers: good({ qty: 'ده' }) }, { cookie: A.cookie }); ok('non-numeric number → 422', r.s === 422 && r.j.field === 'qty');
  r = await call('requests/create', { productId: pid, answers: good({ [selId]: 'طلا' }) }, { cookie: A.cookie }); ok('option outside the list → 422', r.s === 422 && r.j.field === selId);
  r = await call('requests/create', { productId: pid, answers: good({ [szId]: [10, 0, 3] }) }, { cookie: A.cookie }); ok('zero dimension → 422', r.s === 422 && r.j.field === szId);
  r = await call('requests/create', { productId: pid, answers: good({ [szId]: [10, 3] }) }, { cookie: A.cookie }); ok('missing dimension → 422', r.s === 422);
  r = await call('requests/create', { productId: pid, answers: good({ ok: false }) }, { cookie: A.cookie }); ok('required tick missing → 422', r.s === 422 && r.j.field === 'ok');
  r = await call('requests/create', { productId: pid, answers: good({ due: '2026-01-01' }) }, { cookie: A.cookie }); ok('non-Jalali date → 422', r.s === 422 && r.j.field === 'due');
  r = await call('requests/create', { productId: pid, answers: good({ file: ['0'.repeat(32)] }) }, { cookie: A.cookie }); ok('unknown file id → 422', r.s === 422);
  r = await call('requests/create', { productId: pid, answers: good(), design: { wanted: true, note: '' } }, { cookie: A.cookie }); ok('design wanted without a note → 422', r.s === 422 && r.j.field === 'd-note');
  ok('no request row was created by rejected attempts', sql('SELECT COUNT(*) FROM requests') === '0');

  // ── بارگذاری فایل
  const big = crypto.randomBytes(5 * 1048576 + 1234), small = crypto.randomBytes(40000);
  r = await call('files/start', { name: 'x.pdf', size: 10 }); ok('anonymous upload → 401', r.s === 401);
  r = await call('files/start', { name: 'shell.php', size: 10 }, { cookie: A.cookie }); ok('upload of a .php file → 415', r.s === 415 && r.j.error === 'type');
  r = await call('files/start', { name: 'shell.php.pdf.phtml', size: 10 }, { cookie: A.cookie }); ok('double extension ending in phtml → 415', r.s === 415);
  r = await call('files/start', { name: 'noext', size: 10 }, { cookie: A.cookie }); ok('file without extension → 415', r.s === 415);
  r = await call('files/start', { name: 'x.pdf', size: 31 * 1048576 }, { cookie: A.cookie }); ok('file over the size limit → 413', r.s === 413 && r.j.error === 'size');
  r = await call('files/start', { name: 'x.pdf', size: 0 }, { cookie: A.cookie }); ok('empty file → 422', r.s === 422);
  r = await call('files/start', { name: '../../etc/طرح نهایی.PDF', size: big.length }, { cookie: A.cookie });
  const f1 = r.j.file, chunk = r.j.chunkBytes;
  ok('upload started; path stripped from the name', r.s === 200 && /^[a-f0-9]{32}$/.test(f1.id) && f1.name === 'طرح نهایی.PDF' && chunk === 2097152 && r.j.received === 0, r.text);
  const part = (off, len) => { const fd = new FormData(); fd.append('chunk', new Blob([big.subarray(off, off + len)]), 'c'); return fd; };
  r = await call(`files/chunk&id=${f1.id}&offset=${chunk}`, part(chunk, chunk), { cookie: A.cookie, form: true }); ok('chunk at the wrong offset → 409 with the real position', r.s === 409 && r.j.error === 'offset' && r.j.received === 0);
  r = await call(`files/chunk&id=${f1.id}&offset=0`, part(0, chunk), { cookie: Bc.cookie, form: true }); ok("another user's upload → 404", r.s === 404);
  r = await call(`files/chunk&id=${f1.id}&offset=0`, part(0, chunk), { cookie: A.cookie, form: true, headers: { 'X-Requested-With': null } }); ok('chunk without site header → 403', r.s === 403);
  r = await call(`files/chunk&id=${f1.id}&offset=0`, part(0, chunk), { cookie: A.cookie, form: true }); ok('first chunk stored', r.s === 200 && r.j.received === chunk, r.text);
  r = await call(`files/chunk&id=${f1.id}&offset=0`, part(0, chunk), { cookie: A.cookie, form: true }); ok('repeated chunk → 409, nothing duplicated', r.s === 409 && r.j.received === chunk);
  r = await call('files/finish', { id: f1.id }, { cookie: A.cookie }); ok('finishing an incomplete upload → 409', r.s === 409 && r.j.error === 'incomplete' && r.j.received === chunk);
  r = await call('requests/create', { productId: pid, answers: good({ file: [f1.id] }) }, { cookie: A.cookie }); ok('unfinished file cannot be attached → 422', r.s === 422);
  r = await call(`files/chunk&id=${f1.id}&offset=${chunk}`, part(chunk, chunk), { cookie: A.cookie, form: true });
  r = await call(`files/chunk&id=${f1.id}&offset=${2 * chunk}`, part(2 * chunk, chunk), { cookie: A.cookie, form: true }); ok('last chunk stored', r.j.received === big.length);
  r = await call(`files/chunk&id=${f1.id}&offset=${big.length}`, part(0, 100), { cookie: A.cookie, form: true }); ok('bytes past the declared size → 400', r.s === 400 && r.j.error === 'size');
  r = await call('files/finish', { id: f1.id }, { cookie: A.cookie }); ok('upload finished', r.s === 200 && r.j.file.size === big.length);
  r = await call(`files/chunk&id=${f1.id}&offset=${big.length}`, part(0, 100), { cookie: A.cookie, form: true }); ok('chunk after finish → 409', r.s === 409);
  ok('stored file is byte-identical and has no extension', crypto.createHash('sha256').update(fs.readFileSync('/var/tmp/atieh-storage/' + f1.id)).digest('hex') === crypto.createHash('sha256').update(big).digest('hex'));
  r = await upload(A.cookie, 'logo.png', small); const f2 = r.j.file; ok('small file in one chunk', r.j.ok && f2.size === 40000);
  r = await upload(Bc.cookie, 'b.pdf', small); const fB = r.j.file;
  r = await call('requests/create', { productId: pid, answers: good({ file: [fB.id] }) }, { cookie: A.cookie }); ok("another user's file cannot be attached → 422", r.s === 422);
  r = await call('files/get&id=' + f1.id, null, { cookie: sales.cookie }); ok('unattached file is not visible to staff → 404', r.s === 404);
  r = await upload(A.cookie, 'tmp.zip', small); const f3 = r.j.file;
  r = await call('files/delete', { id: f3.id }, { cookie: Bc.cookie }); ok("deleting another user's file → 404", r.s === 404);
  r = await call('files/delete', { id: f3.id }, { cookie: A.cookie }); ok('own unattached file deleted from disk too', r.j.ok && !fs.existsSync('/var/tmp/atieh-storage/' + f3.id) && sql(`SELECT COUNT(*) FROM files WHERE id='${f3.id}'`) === '0');

  // ── ثبت درخواست
  await fetch(MOCK + '/_clear');
  r = await call('requests/create', { productId: pid, answers: good({ file: [f1.id, { id: f1.id }] }), design: { wanted: false, note: 'نادیده' } }, { cookie: A.cookie });
  const R1 = r.j.request;
  ok('request created with code AT-1001', r.s === 200 && R1.id === 1001 && R1.code === 'AT-1001' && R1.status === 'pending' && R1.productName === sp.name && R1.userId === A.user.id && R1.quote === null, r.text);
  const ans = (id) => R1.answers.find((a) => a.id === id);
  ok('answers stored as a labelled snapshot', R1.answers.length === 8 && ans('qty').value === 1000 && ans('qty').label === 'تیراژ' && JSON.stringify(ans(szId).value) === '[12.5,8,3]' && ans(szId).unit === 'میلی‌متر' && JSON.stringify(ans('fin').value) === '["طلاکوب"]' && ans('due').value === '1405/11/20' && ans('desc').value === 'خط ۱\nخط ۲' && ans('ok').value === true, JSON.stringify(R1.answers));
  ok('file answer holds id, name and size once', JSON.stringify(ans('file').value) === JSON.stringify([{ id: f1.id, name: 'طرح نهایی.PDF', size: big.length }]));
  ok('timeline starts with created by the customer', R1.timeline.length === 1 && R1.timeline[0].type === 'created' && R1.timeline[0].by.role === 'customer' && R1.design.wanted === false && R1.design.note === '');
  await sleep(700);
  const tpl = async (id) => (await sent()).filter((x) => x.body.templateId === id).pop();
  let m = await tpl(777003);
  ok('customer got the order-received SMS', m && m.body.mobile === '09351110001' && m.body.parameters.find((p) => p.name === 'CODE').value === 'AT-1001' && m.body.parameters.find((p) => p.name === 'PRODUCT').value.length > 0 && m.body.parameters.find((p) => p.name === 'PRODUCT').value.length <= 25, JSON.stringify(m && m.body));
  m = await tpl(777001);
  ok('staff got the new-request SMS', m && m.body.mobile === '09120000002' && m.body.templateId === 777001 && m.body.parameters.find((p) => p.name === 'NAME').value === 'رضا موسوی' && m.body.parameters.find((p) => p.name === 'PHONE').value === '09351110001' && m.body.parameters.find((p) => p.name === 'CODE').value === 'AT-1001' && m.body.parameters.find((p) => p.name === 'PRODUCT').value.length <= 25, JSON.stringify(m && m.body));
  r = await call('requests/create', { productId: 'catalog', answers: { pages: 16, bind: 'منگنه', qty: 500, size: 'A4', paper: 'گلاسه ۱۷۰ گرم' }, design: { wanted: true, note: 'لوگو داریم', files: [f2.id] } }, { cookie: A.cookie });
  const R2 = r.j.request; ok('design request created with a reference file', r.s === 200 && R2.id === 1002 && R2.design.wanted && R2.design.files[0].id === f2.id && sql('SELECT for_designer FROM requests WHERE id=1002') === '1', r.text);
  r = await call('requests/create', { productId: 'poster', answers: { qty: 500, size: 'A3', paper: 'گلاسه ۱۳۵ گرم' } }, { cookie: Bc.cookie });
  const R3 = r.j.request; ok('second customer creates a request', r.s === 200 && R3.id === 1003);

  // ── دیدن درخواست‌ها
  r = await call('my', null, { cookie: A.cookie }); ok('my: own requests, newest first, with details', r.j.requests.length === 2 && r.j.requests[0].id === 1002 && r.j.requests[1].answers.length === 8 && r.j.requests[0].customer === undefined && r.j.notices.length === 0);
  r = await call('request&id=1003', null, { cookie: A.cookie }); ok("customer cannot open another customer's request → 404", r.s === 404);
  r = await call('request&id=1001', null, { cookie: A.cookie }); ok('customer opens own request', r.s === 200 && r.j.request.code === 'AT-1001' && r.j.request.customer === undefined);
  r = await call('request&id=1001', null, { cookie: sales.cookie }); ok('sales opens any request, with customer details', r.s === 200 && r.j.request.customer.phone === '09351110001' && r.j.request.customer.first === 'رضا' && r.j.request.customer.company === 'کافه رضا');
  r = await call('request&id=1001', null, { cookie: des.cookie }); ok('designer cannot open a non-design request → 404', r.s === 404);
  r = await call('request&id=1002', null, { cookie: des.cookie }); ok('designer opens a design request', r.s === 200 && r.j.request.design.note === 'لوگو داریم');
  r = await call('request&id=1002', null, { cookie: con.cookie }); ok('content manager cannot open requests → 404', r.s === 404);
  r = await call('admin/requests', null, { cookie: sales.cookie });
  ok('admin list: light rows with customer, counts and total', r.j.total === 3 && r.j.requests.length === 3 && r.j.requests[0].answers === undefined && r.j.requests[0].timeline === undefined && r.j.requests[0].customer.phone && r.j.counts.pending === 3 && r.j.requests.find((x) => x.id === 1002).design.wanted === true, r.text);
  r = await call('admin/requests', null, { cookie: des.cookie }); ok('designer list: only design requests', r.j.total === 1 && r.j.requests[0].id === 1002 && r.j.counts.pending === 1);
  r = await call('admin/requests', null, { cookie: con.cookie }); ok('content manager: admin/requests → 403', r.s === 403);
  r = await call('admin/requests&q=' + encodeURIComponent('AT-1003'), null, { cookie: sales.cookie }); ok('search by tracking code', r.j.total === 1 && r.j.requests[0].id === 1003);
  r = await call('admin/requests&q=' + encodeURIComponent('۰۹۳۵۱۱۱۰۰۰۱'), null, { cookie: sales.cookie }); ok('search by phone in Persian digits', r.j.total === 2);
  r = await call('admin/requests&q=' + encodeURIComponent('مینا کاظمی'), null, { cookie: sales.cookie }); ok('search by customer name', r.j.total === 1 && r.j.requests[0].id === 1003);
  r = await call('admin/requests&q=' + encodeURIComponent("%' OR 1=1 -- "), null, { cookie: sales.cookie }); ok('injection-style search finds nothing, no error', r.s === 200 && r.j.total === 0);
  r = await call('admin/requests&limit=1&offset=1', null, { cookie: sales.cookie }); ok('paging with limit and offset', r.j.requests.length === 1 && r.j.total === 3);

  // ── فایل‌ها: چه کسی می‌تواند دریافت کند
  r = await call('files/get&id=' + f1.id, null, { cookie: A.cookie });
  ok('owner downloads the file, byte-identical, as an attachment', r.s === 200 && r.buf.equals(big) && /attachment/.test(r.headers.get('content-disposition')) && r.headers.get('content-disposition').includes("filename*=UTF-8''" + encodeURIComponent('طرح نهایی.PDF')) && r.headers.get('content-type') === 'application/octet-stream' && r.headers.get('x-content-type-options') === 'nosniff');
  r = await call('files/get&id=' + f1.id); ok('anonymous download → 401', r.s === 401);
  r = await call('files/get&id=' + f1.id, null, { cookie: Bc.cookie }); ok('another customer download → 404', r.s === 404);
  r = await call('files/get&id=' + f1.id, null, { cookie: sales.cookie }); ok('sales downloads an attached file', r.s === 200 && r.buf.length === big.length);
  r = await call('files/get&id=' + f1.id, null, { cookie: des.cookie }); ok('designer cannot download files of a non-design request → 404', r.s === 404);
  r = await call('files/get&id=' + f2.id, null, { cookie: des.cookie }); ok('designer downloads files of a design request', r.s === 200 && r.buf.equals(small));
  r = await call('files/get&id=' + f1.id, null, { cookie: con.cookie }); ok('content manager download → 404', r.s === 404);
  r = await call('files/delete', { id: f1.id }, { cookie: A.cookie }); ok('attached file cannot be deleted → 409', r.s === 409);
  res = await fetch(ROOT + 'api/seed.json'); ok('api folder files are not served', res.status === 403);
  res = await fetch(ROOT + 'tools/dev-router.php'); ok('tools folder is not served', res.status === 403, res.status);

  // ── کارهای کارشناس
  await fetch(MOCK + '/_clear');
  r = await call('requests/status', { id: 1001, status: 'reviewing' }, { cookie: A.cookie }); ok('customer cannot change status → 403', r.s === 403);
  r = await call('requests/status', { id: 1002, status: 'reviewing' }, { cookie: des.cookie }); ok('designer cannot change status → 403', r.s === 403);
  r = await call('requests/quote', { id: 1002, amount: 1000 }, { cookie: des.cookie }); ok('designer cannot quote → 403', r.s === 403);
  r = await call('requests/status', { id: 1001, status: 'done' }, { cookie: sales.cookie }); ok('unknown status → 422', r.s === 422);
  r = await call('requests/status', { id: 1001, status: 'pending' }, { cookie: sales.cookie }); ok('same status without a note → 409', r.s === 409 && r.j.error === 'same');
  r = await call('requests/status', { id: 1001, status: 'revision' }, { cookie: sales.cookie }); ok('revision without a reason → 422', r.s === 422);
  r = await call('requests/status', { id: 9999, status: 'reviewing' }, { cookie: sales.cookie }); ok('status on unknown request → 404', r.s === 404);
  r = await call('requests/status', { id: 1001, status: 'reviewing', text: 'در حال بررسی فایل' }, { cookie: sales.cookie });
  ok('status changed; timeline records who did it', r.s === 200 && r.j.request.status === 'reviewing' && r.j.request.timeline.length === 2 && r.j.request.timeline[1].type === 'status' && r.j.request.timeline[1].status === 'reviewing' && r.j.request.timeline[1].by.role === 'sales' && r.j.request.timeline[1].text === 'در حال بررسی فایل', r.text);
  await sleep(700); m = await last();
  ok('customer got the status SMS', m && m.body.mobile === '09351110001' && m.body.templateId === 777002 && m.body.parameters.find((p) => p.name === 'NAME').value === 'رضا' && m.body.parameters.find((p) => p.name === 'ORDERID').value === 'AT-1001' && m.body.parameters.find((p) => p.name === 'STATUS').value === 'در حال بررسی', JSON.stringify(m && m.body));
  r = await call('requests/quote', { id: 1001, amount: 0 }, { cookie: sales.cookie }); ok('quote without an amount → 422', r.s === 422 && r.j.field === 'amount');
  r = await call('requests/quote', { id: 1001, amount: '۱۸٬۵۰۰٬۰۰۰', days: 9, note: 'با سلفون' }, { cookie: sales.cookie });
  await sleep(700); m = await last();
  ok('customer got the quote SMS', m && m.body.templateId === 777002 && m.body.parameters.find((p) => p.name === 'STATUS').value === 'پیش‌فاکتور ثبت شد', JSON.stringify(m && m.body));
  ok('quote stored and described in Persian', r.j.request.quote.amount === 18500000 && r.j.request.quote.days === 9 && r.j.request.quote.note === 'با سلفون' && r.j.request.timeline[2].type === 'quote' && r.j.request.timeline[2].text === 'مبلغ ۱۸٬۵۰۰٬۰۰۰ تومان، تحویل ۹ روز کاری', JSON.stringify(r.j.request.timeline[2]));
  r = await call('requests/note', { id: 1001, text: '' }, { cookie: sales.cookie }); ok('empty note → 422', r.s === 422);
  r = await call('requests/note', { id: 1001, text: 'لطفاً تماس بگیرید' }, { cookie: sales.cookie }); ok('note added', r.j.request.timeline[3].type === 'note');
  await sleep(700); m = await last();
  ok('customer got the note SMS', m && m.body.mobile === '09351110001' && m.body.parameters.find((p) => p.name === 'STATUS').value === 'یادداشت تازه کارشناس', JSON.stringify(m && m.body));
  r = await call('requests/note', { id: 1001, text: 'x' }, { cookie: des.cookie }); ok('designer cannot note a non-design request → 404', r.s === 404);
  r = await call('requests/revision', { id: 1002, text: 'لوگو بی‌کیفیت است' }, { cookie: des.cookie }); ok('designer asks for a revision on a design request', r.s === 200 && r.j.request.status === 'revision' && r.j.request.timeline[1].by.role === 'designer');
  r = await call('requests/revision', { id: 1001, text: 'حاشیه برش ندارد' }, { cookie: sales.cookie });
  r = await call('request&id=1001', null, { cookie: des.cookie }); ok('a request sent for revision becomes visible to the designer', r.s === 200 && r.j.request.status === 'revision');
  await sleep(700); m = await last();
  ok('customer got the redesign SMS', m && m.body.parameters.find((p) => p.name === 'STATUS').value === 'نیاز به بازطراحی', JSON.stringify(m && m.body));
  r = await call('requests/status', { id: 1001, status: 'revision', text: 'لبه‌ها را هم بررسی کنید' }, { cookie: sales.cookie });
  await sleep(700); m = await last();
  ok('same status with a message: sent as a note, not as a status change', r.s === 200 && m && m.body.parameters.find((p) => p.name === 'STATUS').value === 'یادداشت تازه کارشناس', JSON.stringify(m && m.body));

  // ── کارهای مشتری
  r = await call('my', null, { cookie: A.cookie });
  ok('customer sees notices for every staff action', r.j.notices.length === 6 && r.j.notices[0].text === 'یادداشت تازه‌ای برای درخواست AT-1001 ثبت شد.' && r.j.notices[0].read === false && r.j.notices[0].requestId === 1001 && r.j.notices.some((x) => x.text === 'پیش‌فاکتور درخواست AT-1001 ثبت شد.') && r.j.notices.some((x) => x.text === 'وضعیت درخواست AT-1001 به «در حال بررسی» تغییر کرد.'), JSON.stringify(r.j.notices.map((x) => x.text)));
  const nid = r.j.notices[0].id;
  r = await call('notices/read', { id: nid }, { cookie: Bc.cookie }); r = await call('my', null, { cookie: A.cookie }); ok("another user cannot mark someone's notice read", r.j.notices[0].read === false);
  r = await call('notices/read', { id: nid }, { cookie: A.cookie }); r = await call('my', null, { cookie: A.cookie }); ok('one notice marked read', r.j.notices[0].read === true && r.j.notices[1].read === false);
  r = await call('notices/read', { all: true }, { cookie: A.cookie }); r = await call('my', null, { cookie: A.cookie }); ok('all notices marked read', r.j.notices.every((x) => x.read));
  r = await call('requests/cancel', { id: 1001 }, { cookie: A.cookie }); ok('cancel after review started → 409', r.s === 409 && r.j.error === 'state');
  r = await call('requests/cancel', { id: 1003 }, { cookie: A.cookie }); ok("cancelling someone else's request → 404", r.s === 404);
  r = await call('requests/resubmit', { id: 1001, files: [] }, { cookie: A.cookie }); ok('resubmit without a file → 422', r.s === 422);
  r = await call('requests/resubmit', { id: 1001, files: [f2.id] }, { cookie: Bc.cookie }); ok("resubmitting someone else's request → 404", r.s === 404);
  r = await upload(A.cookie, 'fixed.pdf', small); const f4 = r.j.file;
  r = await call('requests/resubmit', { id: 1001, files: [f4.id] }, { cookie: A.cookie });
  ok('corrected file sent; request back to reviewing', r.s === 200 && r.j.request.status === 'reviewing' && r.j.request.timeline.slice(-1)[0].type === 'resubmit' && r.j.request.timeline.slice(-1)[0].files[0].name === 'fixed.pdf', r.text);
  r = await call('requests/resubmit', { id: 1001, files: [f4.id] }, { cookie: A.cookie }); ok('resubmit when not in revision → 409', r.s === 409);
  r = await call('files/get&id=' + f4.id, null, { cookie: sales.cookie }); ok('staff can download the corrected file', r.s === 200);
  r = await call('requests/cancel', { id: 1003 }, { cookie: Bc.cookie }); ok('pending request cancelled by its owner', r.s === 200 && r.j.request.status === 'cancelled' && r.j.request.timeline[1].type === 'cancel');
  r = await call('requests/revision', { id: 1003, text: 'x' }, { cookie: sales.cookie }); ok('revision on a closed request → 409', r.s === 409);
  r = await call('requests/create', { productId: 'catalog', answers: { pages: 8, bind: 'سیمی', qty: 500, size: 'A5', paper: 'گلاسه ۱۳۵ گرم', file: [f1.id] } }, { cookie: A.cookie });
  ok('reorder can reuse a file from an earlier request', r.s === 200 && r.j.request.id === 1004 && sql(`SELECT COUNT(*) FROM request_files WHERE file_id='${f1.id}'`) === '2', r.text);
  r = await call('admin/summary', null, { cookie: sales.cookie }); ok('summary: counts, recent and customers', r.j.counts.reviewing === 1 && r.j.counts.cancelled === 1 && r.j.counts.revision === 1 && r.j.counts.pending === 1 && r.j.recent.length === 4 && r.j.customers === 2, r.text);
  r = await call('admin/summary', null, { cookie: con.cookie }); ok('summary for content manager has no request data', r.s === 200 && r.j.counts === undefined && r.j.customers === undefined);
  r = await call('admin/requests&status=cancelled', null, { cookie: sales.cookie }); ok('list filtered by status', r.j.total === 1 && r.j.requests[0].id === 1003 && r.j.counts.pending === 1);
  sql(`INSERT INTO requests (user_id, product_id, product_name, answers, design, created_at, updated_at) SELECT ${Bc.user.id}, 'poster', 'پوستر', '[]', '{}', UTC_TIMESTAMP(), UTC_TIMESTAMP() FROM information_schema.columns LIMIT 30`);
  r = await call('requests/create', { productId: 'poster', answers: { qty: 500, size: 'A3', paper: 'گلاسه ۱۳۵ گرم' } }, { cookie: Bc.cookie }); ok('daily request cap → 429', r.s === 429 && r.j.error === 'limit', r.text);
  sql(`DELETE FROM requests WHERE id > 1004`);

  // ── کاربران
  r = await call('admin/users', null, { cookie: sales.cookie });
  ok('users list with roles, counts and request totals', r.j.total === 6 && r.j.counts.customer === 2 && r.j.counts.admin === 1 && r.j.users.find((u) => u.phone === '09351110001').requests === 3 && r.j.users.find((u) => u.phone === '09120000003').role === 'designer', r.text);
  r = await call('admin/users&role=customer&q=' + encodeURIComponent('گلخانه'), null, { cookie: sales.cookie }); ok('users filtered by role and search', r.j.total === 1 && r.j.users[0].first === 'مینا');
  r = await call('admin/user&id=' + A.user.id, null, { cookie: sales.cookie }); ok('user page with request history', r.j.user.phone === '09351110001' && r.j.user.requests === 3 && r.j.requests.length === 3 && r.j.requests[0].answers === undefined);
  r = await call('admin/user&id=99999', null, { cookie: sales.cookie }); ok('unknown user → 404', r.s === 404);
  r = await call('admin/users/create', { phone: '0912', first: 'ا', last: 'ب' }, { cookie: sales.cookie }); ok('new user with a bad phone → 422', r.s === 422 && r.j.field === 'phone');
  r = await call('admin/users/create', { phone: '09351110001', first: 'ا', last: 'ب' }, { cookie: sales.cookie }); ok('duplicate phone → 409', r.s === 409 && r.j.error === 'exists');
  r = await call('admin/users/create', { phone: '۰۹۳۵۱۱۱۰۰۰۳', first: 'نوید', last: 'صالحی', role: 'admin' }, { cookie: sales.cookie }); ok('sales registers a user; cannot hand out a role', r.s === 200 && r.j.user.role === 'customer' && r.j.user.phone === '09351110003' && r.j.user.profileDone === false);
  r = await call('admin/users/create', { phone: '09351110004', first: 'هما', last: 'نوری', role: 'designer' }, { cookie: adm.cookie }); const newDes = r.j.user; ok('admin registers a user with a role', r.j.user.role === 'designer');
  r = await call('admin/users/role', { id: Bc.user.id, role: 'sales' }, { cookie: sales.cookie }); ok('sales cannot change roles → 403', r.s === 403);
  r = await call('admin/users/role', { id: adm.user.id, role: 'customer' }, { cookie: adm.cookie }); ok('admin cannot change own role → 409', r.s === 409 && r.j.error === 'self');
  r = await call('admin/users/role', { id: sales.user.id, role: 'customer' }, { cookie: adm.cookie }); ok('role fixed in the server config cannot be changed → 409', r.s === 409 && r.j.error === 'locked');
  r = await call('admin/users/role', { id: Bc.user.id, role: 'boss' }, { cookie: adm.cookie }); ok('unknown role → 422', r.s === 422);
  r = await call('admin/users/role', { id: Bc.user.id, role: 'sales' }, { cookie: adm.cookie }); ok('admin promotes a customer to sales', r.s === 200 && r.j.user.role === 'sales');
  r = await call('admin/requests', null, { cookie: Bc.cookie }); ok('the new role works at once, same session', r.s === 200 && r.j.total === 4);
  r = await call('auth/me', null, { cookie: Bc.cookie }); ok('me reflects the new role and caps', r.j.user.role === 'sales' && r.j.user.caps.includes('requests'));
  r = await call('admin/users/role', { id: Bc.user.id, role: 'customer' }, { cookie: adm.cookie });
  r = await call('admin/requests', null, { cookie: Bc.cookie }); ok('demoted user loses access at once', r.s === 403);
  r = await call('auth/profile', Object.assign({}, prof, { role: 'admin' }), { cookie: Bc.cookie }); ok('profile save still cannot set a role', r.j.user.role === 'customer');

  // ── پیامک سفارش تازه برای کارکنان: مدیر کل در صفحه هر کارمند انتخاب می‌کند
  const catAns = { pages: 16, bind: 'منگنه', qty: 500, size: 'A4', paper: 'گلاسه ۱۷۰ گرم' };
  r = await call('admin/user&id=' + des.user.id, null, { cookie: adm.cookie }); ok('staff page shows the new-order text switch, off', r.s === 200 && r.j.user.newOrderSms === false, r.text.slice(0, 200));
  r = await call('admin/users/alerts', { id: des.user.id, newOrder: true }, { cookie: sales.cookie }); ok('sales cannot choose who gets new-order texts → 403', r.s === 403);
  r = await call('admin/users/alerts', { id: A.user.id, newOrder: true }, { cookie: adm.cookie }); ok('a customer cannot get new-order texts → 409', r.s === 409 && r.j.error === 'role');
  r = await call('admin/users/alerts', { id: con.user.id, newOrder: true }, { cookie: adm.cookie }); ok('content manager (does not see orders) cannot get them → 409', r.s === 409 && r.j.error === 'role');
  r = await call('admin/users/alerts', { id: 99999, newOrder: true }, { cookie: adm.cookie }); ok('unknown user → 404', r.s === 404);
  r = await call('admin/users/alerts', { id: des.user.id, newOrder: true }, { cookie: adm.cookie }); ok('admin turns on new-order texts for the designer', r.s === 200 && r.j.user.newOrderSms === true);
  r = await call('admin/user&id=' + des.user.id, null, { cookie: adm.cookie }); ok('the choice is kept', r.j.user.newOrderSms === true);
  await fetch(MOCK + '/_clear');
  r = await call('requests/create', { productId: 'catalog', answers: catAns }, { cookie: A.cookie });
  await sleep(700); let st = (await sent()).filter((x) => x.body.templateId === 777001).map((x) => x.body.mobile).sort();
  ok('ordinary order: the designer is not told; the fixed staff number is', r.s === 200 && JSON.stringify(st) === JSON.stringify(['09120000002']), JSON.stringify(st));
  await fetch(MOCK + '/_clear');
  r = await call('requests/create', { productId: 'catalog', answers: catAns, design: { wanted: true, note: 'طرح تازه می‌خواهیم', files: [] } }, { cookie: A.cookie });
  await sleep(700); st = (await sent()).filter((x) => x.body.templateId === 777001).map((x) => x.body.mobile).sort();
  ok('design order: the designer is told too', r.s === 200 && JSON.stringify(st) === JSON.stringify(['09120000002', '09120000003']), JSON.stringify(st) + ' ' + r.text.slice(0, 200));
  r = await call('admin/users/role', { id: newDes.id, role: 'sales' }, { cookie: adm.cookie });
  r = await call('admin/users/alerts', { id: newDes.id, newOrder: true }, { cookie: adm.cookie });
  r = await call('admin/users/role', { id: newDes.id, role: 'customer' }, { cookie: adm.cookie });
  await fetch(MOCK + '/_clear');
  r = await call('requests/create', { productId: 'catalog', answers: catAns }, { cookie: A.cookie });
  await sleep(700); st = (await sent()).filter((x) => x.body.templateId === 777001).map((x) => x.body.mobile);
  ok('someone who stops being staff stops getting new-order texts', !st.includes('09351110004'), JSON.stringify(st));
  r = await call('admin/user&id=' + newDes.id, null, { cookie: adm.cookie }); ok('and their page shows it off', r.j.user.newOrderSms === false);
  r = await call('admin/users/alerts', { id: des.user.id, newOrder: false }, { cookie: adm.cookie }); ok('admin turns it off again', r.s === 200 && r.j.user.newOrderSms === false);

  // ── پیامک مشتری فقط برای کارهای انتخاب‌شده (notify.customer_events)
  const CFG = ROOT_DIR + '/dist/site/api/config.php', cfg0 = fs.readFileSync(CFG, 'utf8');
  const hits = await (await fetch(MOCK + '/_tplhits')).json();
  ok('each template read from SMS.ir once, then remembered', hits['777001'] === 1 && hits['777002'] === 1 && hits['777003'] === 1, JSON.stringify(hits));
  let resCheck = await (await fetch(ROOT + 'api/index.php?r=check&key=check-me')).text();
  const cl = (re) => (resCheck.match(re) || [''])[0];
  ok('check page: login template approved, with its variable', /\[ درست \] کد ورود: قالب 123456 «ورود»، تأیید شده، متغیرها: #CODE#/.test(resCheck), cl(/[^\n]*کد ورود:[^\n]*/));
  ok('check page: order-received template approved', /\[ درست \] ثبت سفارش برای مشتری: قالب 777003 «ثبت سفارش»، تأیید شده، متغیرها: #CODE#، #PRODUCT#/.test(resCheck), cl(/[^\n]*ثبت سفارش برای مشتری[^\n]*/));
  ok('check page: order-update template approved; all four kinds on', /\[ درست \] تغییر سفارش برای مشتری: قالب 777002/.test(resCheck) && /کارهایی که پیامک تغییر سفارش دارند: تغییر وضعیت، بازطراحی، پیش‌فاکتور، یادداشت\n/.test(resCheck), cl(/[^\n]*تغییر سفارش[^\n]*/));
  ok('check page: staff template and its recipients', /\[ درست \] سفارش تازه برای کارکنان: قالب 777001/.test(resCheck) && /گیرندگان سفارش تازه: 1 شماره \(…0002\)\n/.test(resCheck), cl(/[^\n]*گیرندگان[^\n]*/));
  ok('check page reports image versions support', /\[ درست \] ساخت نسخه کوچک تصویرها با GD و WebP/.test(resCheck));
  fs.writeFileSync(CFG, cfg0.replace("'customer_template' => 777002", "'customer_template' => 777002, 'customer_events' => ['status']").replace("'submitted_template' => 777003", "'submitted_template' => 0").replace("'staff_phones' => ['09120000002']", "'staff_phones' => []"));
  await sleep(2500); // PHP's code cache re-reads changed files after about two seconds
  try {
    await fetch(MOCK + '/_clear');
    r = await call('requests/note', { id: 1001, text: 'فقط یادداشت' }, { cookie: sales.cookie });
    await sleep(700); ok('notes switched off: no SMS for a note', r.s === 200 && (await sent()).length === 0);
    r = await call('requests/status', { id: 1001, status: 'printing' }, { cookie: sales.cookie });
    await sleep(700); m = await last();
    ok('status changes still send an SMS', r.s === 200 && m && m.body.parameters.find((p) => p.name === 'STATUS').value === 'در حال چاپ', JSON.stringify(m && m.body));
    await fetch(MOCK + '/_clear');
    r = await call('requests/create', { productId: 'catalog', answers: { pages: 16, bind: 'منگنه', qty: 500, size: 'A4', paper: 'گلاسه ۱۷۰ گرم' } }, { cookie: A.cookie });
    await sleep(700); const after = await sent();
    ok('order-received text off (template 0): only staff are told', r.s === 200 && !after.some((x) => x.body.templateId === 777003) && after.some((x) => x.body.templateId === 777001), JSON.stringify(after.map((x) => x.body.templateId)));
    ok('nobody chosen and no fixed numbers: the admin gets the new-order text', JSON.stringify(after.filter((x) => x.body.templateId === 777001).map((x) => x.body.mobile)) === JSON.stringify(['09120000001']), JSON.stringify(after.map((x) => x.body.mobile)));
    resCheck = await (await fetch(ROOT + 'api/index.php?r=check&key=check-me')).text();
    ok('check page shows only status changes', /کارهایی که پیامک تغییر سفارش دارند: تغییر وضعیت\n/.test(resCheck));
    ok('check page: nobody chosen, so the admins get new-order texts', /گیرندگان سفارش تازه: 1 شماره \(…0001\)؛ کسی در پنل مدیریت انتخاب نشده، پس مدیران کل/.test(resCheck), (resCheck.match(/[^\n]*گیرندگان[^\n]*/) || [''])[0]);
  } finally { fs.writeFileSync(CFG, cfg0); await sleep(2500); }

  // ── قالب در انتظار تأیید، ردشده یا با متغیر ناشناخته
  fs.writeFileSync(CFG, cfg0.replace("'submitted_template' => 777003", "'submitted_template' => 777004").replace("'customer_template' => 777002", "'customer_template' => 777005"));
  await sleep(2500);
  try {
    const rc = await (await fetch(ROOT + 'api/index.php?r=check&key=check-me')).text();
    ok('check page flags a pending template with an unknown variable', /\[ ایراد \] ثبت سفارش برای مشتری: قالب 777004 «ناقص»، در انتظار تأیید، متغیرها: #CODE#، #FOO#؛ این متغیرها را سایت پر نمی‌کند: #FOO#/.test(rc), (rc.match(/[^\n]*777004[^\n]*/) || [''])[0]);
    ok('check page flags a rejected template with the reason', /\[ ایراد \] تغییر سفارش برای مشتری: قالب 777005 «ردشده»، رد شده، متغیرها: #CODE#، دلیل رد: متن تبلیغاتی/.test(rc), (rc.match(/[^\n]*777005[^\n]*/) || [''])[0]);
    await fetch(MOCK + '/_clear');
    r = await call('requests/create', { productId: 'catalog', answers: catAns }, { cookie: A.cookie });
    await sleep(700); m = (await sent()).find((x) => x.body.templateId === 777004);
    ok('unknown variable is sent as "-" so the message still goes', m && m.body.parameters.find((p) => p.name === 'FOO').value === '-' && m.body.parameters.find((p) => p.name === 'CODE').value.startsWith('AT-'), JSON.stringify(m && m.body));
    const lg = fs.readFileSync((process.env.ATIEH_LOG || '/var/log/apache2/atieh-test-error.log'), 'utf8');
    ok('server log names the variable it cannot fill', /\[atieh\] [^\n]*777004[^\n]*#FOO#/.test(lg));
  } finally { fs.writeFileSync(CFG, cfg0); await sleep(2500); }

  // ── نشت داده
  r = await call('my', null, { cookie: A.cookie });
  const dump = JSON.stringify(r.j);
  ok('customer payload has no other user data, hashes or paths', !dump.includes('09351110002') && !dump.includes('token_hash') && !dump.includes('/var/tmp') && !dump.includes('code_hash'));
  r = await call('site', null, { cookie: A.cookie }); ok('site payload has no user list or request data', !JSON.stringify(r.j).includes('0935111000' + '2') && r.j.site.users === undefined && r.j.site.requests === undefined);
  const logs = fs.readFileSync((process.env.ATIEH_LOG || '/var/log/apache2/atieh-test-error.log'), 'utf8').split('\n').filter((l) => /PHP (Warning|Notice|Fatal|Deprecated)|Uncaught|Stack trace/.test(l));
  ok('no PHP warnings, notices or fatals in the server log', logs.length === 0, logs.slice(-3).join(' | '));

  console.log(`\n${n - fails}/${n} passed`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); process.exit(2); });
