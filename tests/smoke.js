// Next.js frontend smoke: every public page at two widths, console errors, overflow, content present
const ROOT_DIR = require('path').resolve(__dirname, '..'); // repository root
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8780';
const pages = ['/', '/products', '/products?f=c1', '/product/catalog', '/product/ghost', '/samples', '/articles', '/articles/offset-vs-digital', '/faq', '/about', '/contact', '/login', '/nope'];
(async () => {
  const b = await chromium.launch();
  let bad = 0;
  for (const w of [1440, 390]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); const errs = [];
    p.on('console', (m) => { if (m.type() === 'error' && !/status of 404/.test(m.text())) errs.push(m.text()); });
    p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    for (const u of pages) {
      await p.goto(BASE + u, { waitUntil: 'networkidle' });
      await p.waitForTimeout(250);
      const info = await p.evaluate(() => ({ t: document.title, h1: (document.querySelector('h1') || {}).textContent || '', over: document.documentElement.scrollWidth - innerWidth, wait: !!document.querySelector('.wait'), n: document.querySelectorAll('#view *').length }));
      const flag = info.over > 2 || info.wait || info.n < 5 ? ' <<<' : '';
      if (flag) bad++;
      console.log(w, u.padEnd(30), ('h1=' + info.h1).slice(0, 40).padEnd(40), 'over=' + info.over, 'n=' + info.n, info.t.slice(0, 30), flag);
      if (w === 1440 && ['/', '/product/catalog', '/products'].includes(u)) await p.screenshot({ path: `${ROOT_DIR}/tests/.shots/s-${u.replace(/\W+/g, '_') || 'home'}.png`, fullPage: false });
    }
    console.log(w, 'errors:', errs.length ? errs.slice(0, 6) : 'none'); if (errs.length) bad++;
    await ctx.close();
  }
  await b.close();
  console.log(bad ? `PROBLEMS: ${bad}` : 'SMOKE OK');
})();
