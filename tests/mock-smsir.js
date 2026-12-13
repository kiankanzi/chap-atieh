// سرور آزمایشی به‌جای api.sms.ir: درخواست‌ها را نگه می‌دارد تا آزمون کد را بخواند
const http = require('http');
const sent = [];
let mode = 'ok';
// قالب‌های آزمایشی، مثل GET /v1/templates/{id} در SMS.ir؛ status: 1 در انتظار تأیید، 2 تأییدشده، 3 ردشده
const TPL = {
  123456: { title: 'ورود', params: ['CODE'], status: 2 },
  777001: { title: 'سفارش تازه کارکنان', params: ['CODE', 'PRODUCT', 'NAME', 'PHONE'], status: 2 },
  777002: { title: 'تغییر سفارش', params: ['NAME', 'ORDERID', 'STATUS'], status: 2 },
  777003: { title: 'ثبت سفارش', params: ['CODE', 'PRODUCT'], status: 2 },
  777004: { title: 'ناقص', params: ['CODE', 'FOO'], status: 1 },
  777005: { title: 'ردشده', params: ['CODE'], status: 3, reason: 'متن تبلیغاتی' },
};
const tplHits = {};
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const json = (o, c = 200) => { res.writeHead(c, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (u.pathname === '/_sent') return json(sent);
  if (u.pathname === '/_mode') { mode = u.searchParams.get('m') || 'ok'; return json({ mode }); }
  if (u.pathname === '/_clear') { sent.length = 0; return json({}); }
  if (u.pathname === '/_tplhits') return json(tplHits);
  if (u.pathname === '/_tplclear') { for (const k in tplHits) delete tplHits[k]; return json({}); }
  const tm = u.pathname.match(/^\/v1\/templates\/(\d+)$/);
  if (req.method === 'GET' && tm) {
    if (req.headers['x-api-key'] !== 'test-key-123') return json({ status: 10, message: 'کلید وب سرویس نامعتبر است', data: null }, 401);
    tplHits[tm[1]] = (tplHits[tm[1]] || 0) + 1; console.log(new Date().toISOString(), 'template read', tm[1]);
    const t = TPL[tm[1]];
    if (!t) return json({ status: 0, message: 'قالب پیدا نشد', data: null }, 400);
    return json({ status: 1, message: 'موفق', data: { id: +tm[1], title: t.title, templateText: '', type: 3, parameters: t.params.map((name) => ({ name, description: '' })), status: t.status, statusDescription: null, rejectionReason: t.reason || null, creationDateTime: 0 } });
  }
  if (req.method === 'POST' && u.pathname === '/v1/send/verify') {
    let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => {
      let j = null; try { j = JSON.parse(b); } catch (e) {}
      const rec = { key: req.headers['x-api-key'], ct: req.headers['content-type'], body: j, at: Date.now() };
      if (mode === 'fail') return json({ status: 0, message: 'خطا', data: null }, 500);
      if (rec.key !== 'test-key-123') return json({ status: 10, message: 'کلید وب سرویس نامعتبر است', data: null }, 401);
      // مثل SMS.ir: متغیرهای فرستاده‌شده باید همان متغیرهای قالب باشند
      const t = j && TPL[j.templateId];
      const names = ((j && j.parameters) || []).map((x) => x.name).sort().join(',');
      if (t && names !== [...t.params].sort().join(',')) return json({ status: 0, message: 'پارامترها با قالب همخوانی ندارد: ' + names, data: null }, 400);
      sent.push(rec); console.log(new Date().toISOString(), 'send', j && j.templateId, j && j.mobile);
      json({ status: 1, message: 'موفق', data: { messageId: 1000 + sent.length, cost: 1 } });
    });
    return;
  }
  json({ status: 0 }, 404);
}).listen(8799, '127.0.0.1', () => console.log('mock sms.ir on 8799'));
