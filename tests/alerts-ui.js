// Admin panel: the "new-order text" switch on staff pages, and admin pages refreshing content only once
const ROOT_DIR = require('path').resolve(__dirname, '..'); // repository root
const { chromium, devices } = require('playwright');
const { execSync } = require('child_process');
const BASE = process.env.BASE || 'http://127.0.0.1:8780', B = BASE + '/api/index.php?r=', MOCK = 'http://127.0.0.1:8799';
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (x ? ' :: ' + x : '')); } };
const call = async (route, body, cookie) => (await fetch(B + route, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'X-Requested-With': 'atieh' }, body ? { 'Content-Type': 'application/json' } : {}, cookie ? { cookie } : {}), body: body ? JSON.stringify(body) : undefined })).json();
async function login(phone) {
  execSync(`mariadb -N -B atieh_test -e "UPDATE otp_codes SET created_at = created_at - INTERVAL 70 SECOND WHERE phone = '${phone}'"`);
  await call('auth/request', { phone });
  const sms = await (await fetch(MOCK + '/_sent')).json();
  const r = await fetch(B + 'auth/verify', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'atieh' }, body: JSON.stringify({ phone, code: sms[sms.length - 1].body.parameters[0].value }) });
  const j = await r.json();
  return { user: j.user, cookie: (r.headers.getSetCookie()[0] || '').split(';')[0] };
}

(async () => {
  const adm = await login('09120000001'), des = await login('09120000003'), sales = await login('09120000002');
  const users = (await call('admin/users&limit=500', null, adm.cookie)).users;
  const customer = users.find((u) => u.role === 'customer'), content = users.find((u) => u.role === 'content');
  await call('admin/users/alerts', { id: des.user.id, newOrder: false }, adm.cookie);

  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const [n, v] = adm.cookie.split('=');
  await ctx.addCookies([{ name: n, value: v, domain: '127.0.0.1', path: '/' }]);
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });

  await pg.goto(BASE + '/admin/users/' + des.user.id, { waitUntil: 'networkidle' });
  await pg.waitForSelector('#order-sms');
  ok('designer page: switch for new-order texts, off, explains design orders only', !(await pg.isChecked('#order-sms input')) && /سفارشی که طراحی می‌خواهد/.test(await pg.textContent('#order-sms')));
  await pg.click('#order-sms .sw');
  await pg.waitForSelector('.toast');
  ok('turning it on confirms with a message', /با هر سفارش تازه پیامک می‌گیرد/.test(await pg.textContent('.toast')));
  ok('the server saved it', (await call('admin/user&id=' + des.user.id, null, adm.cookie)).user.newOrderSms === true);
  await pg.reload({ waitUntil: 'networkidle' });
  await pg.waitForSelector('#order-sms');
  ok('still on after reload', await pg.isChecked('#order-sms input'));
  await pg.click('#order-sms .sw');
  await pg.waitForTimeout(600);
  ok('turned off again', (await call('admin/user&id=' + des.user.id, null, adm.cookie)).user.newOrderSms === false);

  await pg.goto(BASE + '/admin/users/' + sales.user.id, { waitUntil: 'networkidle' });
  await pg.waitForSelector('#order-sms');
  ok('sales page: switch says every new order', /با هر سفارش تازه پیامک بگیرد/.test(await pg.textContent('#order-sms')));
  await pg.goto(BASE + '/admin/users/' + customer.id, { waitUntil: 'networkidle' });
  await pg.waitForSelector('#role-form, .tile.box');
  ok('customer page: no new-order switch', (await pg.$('#order-sms')) === null);
  if (content) {
    await pg.goto(BASE + '/admin/users/' + content.id, { waitUntil: 'networkidle' });
    await pg.waitForSelector('.tile.box');
    ok('content manager page: no new-order switch', (await pg.$('#order-sms')) === null);
  }

  // sales (users permission, but not users.edit) sees the state but cannot change it
  const sctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const [sn, sv] = sales.cookie.split('=');
  await sctx.addCookies([{ name: sn, value: sv, domain: '127.0.0.1', path: '/' }]);
  const sp = await sctx.newPage();
  await sp.goto(BASE + '/admin/users/' + des.user.id, { waitUntil: 'networkidle' });
  await sp.waitForSelector('#order-sms');
  ok('sales sees the setting but has no switch', (await sp.$('#order-sms input')) === null && /خاموش/.test(await sp.textContent('#order-sms')));

  // phone layout
  const mctx = await b.newContext({ ...devices['Pixel 7'] });
  await mctx.addCookies([{ name: n, value: v, domain: '127.0.0.1', path: '/' }]);
  const mp = await mctx.newPage();
  await mp.goto(BASE + '/admin/users/' + des.user.id, { waitUntil: 'networkidle' });
  await mp.waitForSelector('#order-sms');
  await mp.locator('#order-sms').scrollIntoViewIfNeeded();
  await mp.screenshot({ path: ROOT_DIR + '/tests/.shots/alerts-phone.png' });
  ok('phone: no sideways scroll on the staff page', await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

  // site content: the seven step descriptions and the 9 home products
  await pg.goto(BASE + '/admin/content', { waitUntil: 'networkidle' });
  await pg.click('#ct-chips button:has-text("هفت گام سفارش")');
  await pg.waitForSelector('#ed textarea');
  ok('content: seven step descriptions to edit, filled in', (await pg.$$eval('#ed textarea', (l) => l.length === 7 && l.every((t) => t.value.trim().length > 5))));
  const mine = 'متن آزمایشی گام اول که مدیر در پنل نوشته است';
  await pg.fill('#ed textarea >> nth=0', mine);
  await pg.click('.savebar .btn');
  await pg.waitForSelector('.toast');
  const hp = await ctx.newPage();
  await hp.goto(BASE + '/', { waitUntil: 'networkidle' });
  ok('home shows the description the admin wrote', (await hp.textContent('#steps .st >> nth=0')).includes(mine));
  await hp.close();
  await pg.click('#ct-chips button:has-text("محصولات صفحه اصلی")');
  await pg.waitForSelector('#feat-n');
  const feat = (await call('site', null, adm.cookie)).site.settings.featuredProducts.length;
  ok('home products tab: counter shows how many of 9', (await pg.textContent('#feat-n')).includes('از ۹') && (await pg.textContent('#feat-n')).startsWith(String(feat).replace(/\d/g, (x) => '۰۱۲۳۴۵۶۷۸۹'[x])));
  if (feat >= 9) {
    ok('home products tab: full list hides the add box', (await pg.$('#add-feat')) === null && (await pg.$('#feat-full')) !== null);
    await pg.click('#ed .row--line >> nth=8 >> button[aria-label="حذف"]');
    ok('removing one brings the add box back (not saved)', (await pg.$('#add-feat')) !== null && (await pg.textContent('#feat-n')).startsWith('۸'));
    await pg.goto(BASE + '/admin/products', { waitUntil: 'networkidle' });
    await pg.waitForSelector('#feat-count');
    const sw = await pg.$$eval('td[data-l="صفحه اصلی"] input', (l) => ({ on: l.filter((i) => i.checked).length, off: l.filter((i) => !i.checked).length, offDisabled: l.filter((i) => !i.checked && i.disabled).length }));
    ok('products table: home count shown; other products cannot be switched on', /۹ از ۹/.test(await pg.textContent('#feat-count')) && sw.on === 9 && sw.off === sw.offDisabled, sw);
    const site1 = (await call('site', null, adm.cookie)).site, outsideId = site1.products.map((x) => x.id).find((id) => !site1.settings.featuredProducts.includes(id));
    await pg.goto(BASE + '/admin/products/' + encodeURIComponent(outsideId), { waitUntil: 'networkidle' });
    await pg.waitForSelector('.field--sw');
    ok('product editor: home switch disabled with an explanation when the home page is full', (await pg.$('#feat-full-ed')) !== null && (await pg.locator('label.sw', { hasText: 'پرفروش‌ترین‌ها' }).locator('input').isDisabled()));
  }

  // admin pages that refresh the content when they open must do it once, not in a loop
  for (const path of ['/admin/products', '/admin/articles', '/admin/content', '/admin/samples']) {
    let n = 0;
    const lp = await ctx.newPage();
    lp.on('request', (q) => { if (q.url().includes('r=site')) n++; });
    await lp.goto(BASE + path, { waitUntil: 'load' });
    await lp.waitForTimeout(4000);
    ok(`${path}: content requested at most twice, not in a loop`, n <= 2, n + ' requests');
    await lp.close();
  }

  ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(`\n${pass}/${pass + fail} passed`);
  process.exit(fail ? 1 : 0);
})();
