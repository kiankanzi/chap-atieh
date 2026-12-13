// Checks for the performance changes: server-filled photo slots, image variants, icons,
// deferred hero photo, first-screen content shown at once, hover-only prefetch, search placeholder.
const ROOT_DIR = require('path').resolve(__dirname, '..'); // repository root
const { chromium, devices } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8780';
const ROOT = ROOT_DIR;
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); } };
const get = async (p) => { const r = await fetch(BASE + p); return { status: r.status, type: r.headers.get('content-type') || '', body: Buffer.from(await r.arrayBuffer()) }; };

(async () => {
  // ── server: photo slots and preload ──
  const prod = (await get('/product/catalog')).body.toString();
  const slot0 = (prod.match(/<img data-lcp="0"[^>]*>/) || [''])[0];
  ok('product page: main photo slot filled by the server', /src="\/assets\/img\/catalog\.webp"/.test(slot0) && /srcset="[^"]*catalog-400\.webp 400w[^"]*catalog-800\.webp 800w[^"]*catalog\.webp 1000w"/.test(slot0), slot0);
  ok('product page: slot sizes match the gallery', /sizes="\(max-width: 760px\) 100vw, 45vw"/.test(slot0));
  const pre = (prod.match(/<link rel="preload" as="image" fetchpriority="high"[^>]*>/) || [''])[0];
  ok('product page: main photo preloaded right after charset', prod.indexOf(pre) > 0 && prod.indexOf(pre) < prod.indexOf('<link rel="stylesheet"') && /imagesrcset=/.test(pre), pre.slice(0, 120));
  ok('product page: still has page data and title', prod.includes('id="atieh-data"') && /<title>[^<]*کاتالوگ/.test(prod));

  const list = (await get('/products')).body.toString();
  const slots = [...list.matchAll(/<img data-lcp="(\d)"([^>]*)>/g)];
  ok('products: four photo slots, all filled', slots.length === 4 && slots.every((m) => / src="\//.test(m[2])), slots.map((m) => m[0].slice(0, 60)).join(' | '));
  ok('products: card slot sizes match product cards', slots.every((m) => m[2].includes('sizes="(max-width: 760px) 50vw, 320px"')));
  const listF = (await get('/products?f=packaging')).body.toString();
  ok('products with a filter: slots left empty', !/<img data-lcp="\d" src=/.test(listF) && /<img data-lcp="0"/.test(listF));
  const listQ = (await get('/products?q=' + encodeURIComponent('جعبه'))).body.toString();
  ok('products with a search: slots left empty', !/<img data-lcp="\d" src=/.test(listQ));
  const missing = await get('/product/no-such-thing');
  ok('unknown product: 404 and no photo filled', missing.status === 404 && !/<img data-lcp="\d" src=/.test(missing.body.toString()));
  const home = (await get('/')).body.toString();
  ok('home: no photo slot filling, no hero photo in the first download', !/data-lcp="\d" src=/.test(home) && !/hero-press/.test(home.split('id="atieh-data"')[0]));

  // ── image variants and icons ──
  const vts = fs.readFileSync(ROOT + '/lib/variants.ts', 'utf8');
  const entries = [...vts.matchAll(/"([^"]+)": \[(\d+),(\d+),\[([\d,]*)\]\]/g)];
  let bad = [];
  for (const [, p, , , ws] of entries) {
    for (const w of ws.split(',').filter(Boolean)) {
      const f = '/' + p.replace(/\.[^.]+$/, `-${w}.webp`);
      const r = await get(f);
      if (r.status !== 200 || !/webp/.test(r.type)) bad.push(f + ' ' + r.status);
    }
  }
  ok('every listed smaller image is served as WebP (' + entries.length + ' images)', entries.length >= 10 && !bad.length, bad.join(', '));
  const big = await get('/assets/img/catalog.webp'), small = await get('/assets/img/catalog-400.webp');
  ok('400px version is much smaller than the original', small.body.length < big.body.length / 3, small.body.length + ' vs ' + big.body.length);
  const ico = await get('/assets/icon-32.png'), apple = await get('/assets/apple-icon.png');
  ok('favicon and phone icon are small PNGs', ico.status === 200 && ico.body.length < 5000 && apple.status === 200 && apple.body.length < 20000);
  ok('pages link the small icons, not the 80 KB logo', /rel="icon" href="\/assets\/icon-32\.png"/.test(home) && /rel="apple-touch-icon" href="\/assets\/apple-icon\.png"/.test(home) && !/rel="icon" href="\/assets\/logo\.png"/.test(home));
  ok('search box placeholder is in the page before scripts run', /<label class="search">[\s\S]{0,300}<input type="search"/.test(home));

  // ── in the browser ──
  const b = await chromium.launch();
  const errs = [];
  const ctx = await b.newContext({ ...devices['Pixel 7'] });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
  const reqs = [];
  pg.on('request', (r) => reqs.push(r.url()));
  await pg.goto(BASE + '/', { waitUntil: 'networkidle' });
  await pg.waitForTimeout(1500);
  ok('home: hero photo loaded after start and faded in', await pg.$eval('.hero-photo', (e) => e.complete && e.classList.contains('on')));
  ok('home: no page prefetch requests while loading', !reqs.some((u) => /\.txt(\?|$)/.test(u)), reqs.filter((u) => /\.txt/.test(u)).slice(0, 3).join(' '));
  const firstHidden = await pg.evaluate(() => [...document.querySelectorAll('#view *')].filter((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && r.height > 0 && getComputedStyle(e).opacity === '0'; }).length);
  ok('home: nothing on the first screen is left invisible', firstHidden === 0, String(firstHidden));
  ok('home: sections further down still wait to fade in', (await pg.$$eval('[data-reveal]', (l) => l.filter((e) => e.getBoundingClientRect().top > innerHeight).length)) > 0);
  ok('home: page switch animation not used on the first page', !(await pg.$eval('#view', (e) => e.classList.contains('in'))));
  const logo = await pg.$eval('.top-logo img', (e) => e.currentSrc);
  ok('phone top bar uses a small logo file', /logo-(160|320)\.webp$/.test(logo), logo);

  // hover prefetch (desktop)
  const dctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const dp = await dctx.newPage();
  const dreqs = [];
  dp.on('request', (r) => dreqs.push(r.url()));
  await dp.goto(BASE + '/', { waitUntil: 'networkidle' });
  await dp.waitForTimeout(800);
  const before = dreqs.filter((u) => /\.txt(\?|$)/.test(u)).length;
  await dp.hover('.side a.sn[href="/samples"]');
  await dp.waitForTimeout(800);
  const after = dreqs.filter((u) => /\.txt(\?|$)/.test(u) && /samples/.test(u)).length;
  ok('desktop: no prefetch on load, prefetch on hover', before === 0 && after > 0, before + ' / ' + after);
  await dp.click('.side a.sn[href="/samples"]');
  await dp.waitForURL('**/samples');
  await dp.waitForSelector('#sgrid .sg');
  ok('desktop: going to another page still works and animates in', await dp.$eval('#view', (e) => e.classList.contains('in')));
  ok('samples: photos keep their shape (width and height set)', await dp.$$eval('#sgrid img', (l) => l.length > 0 && l.every((i) => i.getAttribute('width') && i.getAttribute('height') && Math.abs(i.getBoundingClientRect().height / i.getBoundingClientRect().width - i.height / i.width) < 0.05)));

  // product page: server photo replaced by the real gallery without a second download
  const p2 = await ctx.newPage();
  const preqs = [];
  p2.on('pageerror', (e) => errs.push(e.message));
  p2.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
  p2.on('request', (r) => { if (/catalog/.test(r.url())) preqs.push(r.url()); });
  await p2.goto(BASE + '/product/catalog', { waitUntil: 'networkidle' });
  await p2.waitForTimeout(800);
  ok('product: real gallery replaces the placeholder', (await p2.$$('img[data-lcp]')).length === 0 && (await p2.$eval('#pd-main img', (e) => e.complete && e.naturalWidth > 0)));
  const uniq = [...new Set(preqs)];
  ok('product: main photo downloaded once', uniq.length === preqs.length && uniq.length <= 2, preqs.join(' '));

  const p3 = await ctx.newPage();
  p3.on('pageerror', (e) => errs.push(e.message));
  p3.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
  await p3.goto(BASE + '/products', { waitUntil: 'networkidle' });
  await p3.waitForTimeout(600);
  ok('products: real cards replace the placeholders', (await p3.$$('img[data-lcp]')).length === 0 && (await p3.$$('#pgrid .pc')).length >= 4);
  const cls = await p3.evaluate(() => new Promise((res) => { let v = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) v += e.value; })).observe({ type: 'layout-shift', buffered: true }); setTimeout(() => res(v), 300); }));
  ok('products: placeholder to real page without layout shift', cls < 0.02, cls.toFixed(4));

  // uploaded image: the server's smaller versions are used by the page (srcset from site.imgs)
  {
    const { execSync } = require('child_process');
    const B = BASE + '/api/index.php?r=', MOCK = 'http://127.0.0.1:8799';
    const call = async (route, body, cookie, form) => {
      const res = await fetch(B + route, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'X-Requested-With': 'atieh' }, form || !body ? {} : { 'Content-Type': 'application/json' }, cookie ? { cookie } : {}), body: form ? body : body ? JSON.stringify(body) : undefined });
      return res.json();
    };
    execSync(`mariadb -N -B atieh_test -e "UPDATE otp_codes SET created_at = created_at - INTERVAL 70 SECOND WHERE phone = '09120000004'"`);
    await call('auth/request', { phone: '09120000004' });
    const sms = await (await fetch(MOCK + '/_sent')).json();
    const vr = await fetch(B + 'auth/verify', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'atieh' }, body: JSON.stringify({ phone: '09120000004', code: sms[sms.length - 1].body.parameters[0].value }) });
    const cookie = (vr.headers.getSetCookie()[0] || '').split(';')[0];
    const sharp = require(ROOT_DIR + '/node_modules/sharp');
    const jpg = await sharp({ create: { width: 1000, height: 750, channels: 3, background: { r: 200, g: 120, b: 60 } } }).jpeg().toBuffer();
    const fd = new FormData(); fd.append('image', new Blob([jpg], { type: 'image/jpeg' }), 'u.jpg');
    const up = await call('admin/images/upload', fd, cookie, true);
    const site = (await call('site', null, cookie)).site;
    const saved = await call('admin/samples/save', { samples: [{ title: 'نمونه آزمایشی', tag: 'آزمایش', img: up.url }].concat(site.samples) }, cookie);
    const s4 = await ctx.newPage();
    s4.on('pageerror', (e) => errs.push(e.message));
    await s4.goto(BASE + '/samples', { waitUntil: 'networkidle' });
    await s4.waitForTimeout(500);
    const im = await s4.$eval('#sgrid .sg img', (e) => ({ set: e.getAttribute('srcset') || '', w: e.getAttribute('width'), h: e.getAttribute('height'), cur: e.currentSrc }));
    const base = up.url.replace(/\.jpg$/, '');
    ok('uploaded image: page uses the server-made versions', saved.ok && im.set === `/${base}-400.webp 400w, /${base}-800.webp 800w, /${up.url} 1000w` && im.w === '1000' && im.h === '750', JSON.stringify(im));
    await call('admin/samples/save', { samples: site.samples }, cookie);
  }

  ok('no console errors or warnings (hydration included)', !errs.length, errs.slice(0, 3).join(' || '));
  await b.close();
  console.log(`\n${pass}/${pass + fail} passed`);
  process.exit(fail ? 1 : 0);
})();
