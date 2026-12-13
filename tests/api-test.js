// آزمون سرور ورود پیامکی روی Apache + MariaDB محلی، با سرور آزمایشی به‌جای SMS.ir
const { execSync } = require('child_process');
const B = (process.env.BASE || 'http://127.0.0.1:8780') + '/api/index.php?r=';
const MOCK = 'http://127.0.0.1:8799';
let fails = 0, n = 0;
const ok = (name, cond, extra = '') => { n++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== '' ? '  → ' + extra : '')); if (!cond) fails++; };
const sql = (q) => execSync(`mariadb --default-character-set=utf8mb4 -N -B atieh_test -e ${JSON.stringify(q)}`).toString().trim();
const sent = async () => (await fetch(MOCK + '/_sent')).json();
const last = async () => { const s = await sent(); return s[s.length - 1]; };
const codeOf = (rec) => rec.body.parameters[0].value;
/* گذر زمان: ردیف‌های کد را عقب می‌بریم */
const age = (sec, where = '1') => sql(`UPDATE otp_codes SET created_at = created_at - INTERVAL ${sec} SECOND WHERE ${where}`);

async function call(route, body, { cookie, headers = {}, method } = {}) {
  const h = Object.assign(body ? { 'Content-Type': 'application/json', 'X-Requested-With': 'atieh' } : {}, cookie ? { Cookie: cookie } : {}, headers);
  for (const k of Object.keys(h)) if (h[k] === null) delete h[k];
  const res = await fetch(B + route, { method: method || (body ? 'POST' : 'GET'), headers: h, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch (e) {}
  return { s: res.status, j, text, setCookie: res.headers.getSetCookie ? res.headers.getSetCookie() : [] };
}
const login = async (phone) => {
  age(20, `phone = '${phone}'`);
  const r = await call('auth/request', { phone }); if (!r.j.ok) throw new Error('request failed: ' + r.text);
  const v = await call('auth/verify', { phone, code: codeOf(await last()) });
  return { r: v, cookie: (v.setCookie[0] || '').split(';')[0] };
};

(async () => {
  sql('DELETE FROM otp_codes; DELETE FROM sessions; DELETE FROM users;');
  await fetch(MOCK + '/_clear'); await fetch(MOCK + '/_mode?m=ok');

  // ── ورودی‌های نادرست
  let r = await call('auth/request', { phone: '0912' });
  ok('bad phone rejected', r.s === 400 && r.j.error === 'phone');
  r = await call('auth/request', { phone: "09120000009' OR '1'='1" });
  ok('injection-style phone rejected', r.s === 400 && r.j.error === 'phone');
  r = await call('auth/request', { phone: ['09120000009'] });
  ok('non-string phone rejected', r.s === 400 && r.j.error === 'phone');
  r = await call('auth/request', { phone: '09120000009' }, { headers: { 'X-Requested-With': null } });
  ok('missing site header rejected', r.s === 403 && r.j.error === 'origin');
  r = await call('auth/request', { phone: '09120000009' }, { headers: { Origin: 'https://evil.example' } });
  ok('foreign origin rejected', r.s === 403 && r.j.error === 'origin');
  r = await call('auth/request', null, { method: 'GET' });
  ok('GET on a POST route rejected', r.s === 405);
  r = await call('nope');
  ok('unknown route → 404', r.s === 404 && r.j.error === 'route');
  ok('nothing was sent so far', (await sent()).length === 0 && sql('SELECT COUNT(*) FROM otp_codes') === '0');

  // ── درخواست کد
  r = await call('auth/request', { phone: '09120000009' }, { headers: { Origin: 'http://127.0.0.1:8780' } });
  ok('code requested (same origin)', r.s === 200 && r.j.ok && r.j.digits === 5 && r.j.ttl === 120 && r.j.wait === 10, JSON.stringify(r.j));
  let m = await last();
  ok('SMS.ir call shape', m.key === 'test-key-123' && /json/.test(m.ct) && m.body.mobile === '09120000009' && m.body.templateId === 123456
    && m.body.parameters.length === 1 && m.body.parameters[0].name === 'CODE' && /^[1-9]\d{4}$/.test(m.body.parameters[0].value), JSON.stringify(m.body));
  const code1 = codeOf(m);
  const row = sql("SELECT code_hash, attempts, used FROM otp_codes WHERE phone = '09120000009'");
  ok('code stored only as a hash', /^[a-f0-9]{64}\t0\t0$/.test(row) && !row.includes(code1));
  r = await call('auth/request', { phone: '09120000009' });
  ok('resend blocked during cooldown', r.s === 429 && r.j.error === 'wait' && r.j.wait > 0 && r.j.wait <= 10 && (await sent()).length === 1, 'wait=' + r.j.wait);

  // ── تأیید کد
  const wrong = code1 === '11111' ? '22222' : '11111';
  r = await call('auth/verify', { phone: '09120000009', code: wrong });
  ok('wrong code rejected with attempts left', r.s === 400 && r.j.error === 'code' && r.j.left === 4, JSON.stringify(r.j));
  r = await call('auth/verify', { phone: '09120000009', code: 'abc' });
  ok('malformed code rejected without spending an attempt', r.s === 400 && sql("SELECT attempts FROM otp_codes WHERE phone='09120000009'") === '1');
  for (let i = 0; i < 4; i++) r = await call('auth/verify', { phone: '09120000009', code: wrong });
  ok('fifth wrong attempt', r.s === 400 && r.j.left === 0);
  r = await call('auth/verify', { phone: '09120000009', code: code1 });
  ok('code locked after 5 wrong attempts, even if right', r.s === 429 && r.j.error === 'locked' && !r.setCookie.length);
  r = await call('auth/verify', { phone: '09120000008', code: '12345' });
  ok('verify without a requested code', r.s === 400 && r.j.error === 'nocode');

  // ── ورود درست، نشست، نقش
  let a = await login('09120000009');
  ok('right code logs in', a.r.s === 200 && a.r.j.ok && a.r.j.user.phone === '09120000009' && a.r.j.user.role === 'customer' && a.r.j.user.profileDone === false, JSON.stringify(a.r.j.user));
  const sc = a.r.setCookie[0] || '';
  ok('session cookie is HttpOnly + SameSite', /^atieh_sid=[a-f0-9]{64};/.test(sc) && /HttpOnly/i.test(sc) && /SameSite=Lax/i.test(sc) && /path=\//i.test(sc), sc.replace(/=[a-f0-9]{64}/, '=<token>'));
  ok('session stored only as a hash', !sql('SELECT token_hash FROM sessions').includes(a.cookie.split('=')[1]));
  r = await call('auth/me', null, { cookie: a.cookie });
  ok('me returns the user', r.j.ok && r.j.user && r.j.user.phone === '09120000009');
  r = await call('auth/me');
  ok('me without cookie → null', r.j.ok && r.j.user === null);
  r = await call('auth/me', null, { cookie: 'atieh_sid=' + 'a'.repeat(64) });
  ok('me with forged cookie → null', r.j.ok && r.j.user === null);
  r = await call('auth/verify', { phone: '09120000009', code: codeOf(await last()) });
  ok('a used code cannot be reused', r.s === 400 && r.j.error === 'nocode');

  let adm = await login('09120000001');
  ok('staff phone gets admin role', adm.r.j.user.role === 'admin');
  let sales = await login('+98 912 000 0002');
  ok('+98 format normalised; staff key without leading zero', sales.r.j.ok && sales.r.j.user.phone === '09120000002' && sales.r.j.user.role === 'sales');
  let fa = await login('۰۹۳۵۱۱۱۲۲۳۳');
  ok('Persian digits accepted', fa.r.j.ok && fa.r.j.user.phone === '09351112233');
  age(20, "phone = '09351112233'");
  r = await call('auth/request', { phone: '9351112233' }); const cfa = codeOf(await last());
  r = await call('auth/verify', { phone: '09351112233', code: cfa.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]) });
  ok('Persian-digit code accepted; same user on second login', r.j.ok && r.j.user.id === fa.r.j.user.id && sql("SELECT COUNT(*) FROM users WHERE phone='09351112233'") === '1');

  // ── انقضا
  age(20, "phone = '09120000009'"); await call('auth/request', { phone: '09120000009' }); const cexp = codeOf(await last());
  sql("UPDATE otp_codes SET expires_at = expires_at - INTERVAL 200 SECOND WHERE phone = '09120000009' ORDER BY id DESC LIMIT 1");
  r = await call('auth/verify', { phone: '09120000009', code: cexp });
  ok('expired code rejected', r.s === 400 && r.j.error === 'expired');

  // ── مشخصات
  const prof = { first: 'رضا', last: 'موسوی', gender: 'مرد', dob: '1368/07/12', email: 'reza@example.com', company: 'شرکت آزمون', city: 'تهران', address: 'خیابان آزمون' };
  r = await call('auth/profile', prof);
  ok('profile needs a session', r.s === 401 && r.j.error === 'auth');
  r = await call('auth/profile', Object.assign({}, prof, { first: '  ' }), { cookie: a.cookie });
  ok('profile: empty name rejected', r.s === 400 && r.j.error === 'profile');
  r = await call('auth/profile', Object.assign({}, prof, { dob: '2020-01-01' }), { cookie: a.cookie });
  ok('profile: bad birth date rejected', r.s === 400 && r.j.error === 'profile');
  r = await call('auth/profile', Object.assign({}, prof, { email: 'not-an-email' }), { cookie: a.cookie });
  ok('profile: bad email rejected', r.s === 400 && r.j.error === 'profile');
  r = await call('auth/profile', Object.assign({}, prof, { gender: 'نامعلوم' }), { cookie: a.cookie });
  ok('profile: gender outside the list rejected', r.s === 400 && r.j.error === 'profile');
  r = await call('auth/profile', Object.assign({}, prof, { gender: '', dob: '' }), { cookie: a.cookie });
  ok('profile: gender and birth date are optional', r.s === 200 && r.j.ok && r.j.user.profileDone === true && r.j.user.gender === '' && r.j.user.dob === '');
  r = await call('auth/profile', Object.assign({}, prof, { role: 'admin', id: 1, phone: '09120000001' }), { cookie: a.cookie });
  ok('profile saved; role/phone cannot be set by the user', r.j.ok && r.j.user.first === 'رضا' && r.j.user.profileDone === true && r.j.user.role === 'customer' && r.j.user.phone === '09120000009', JSON.stringify(r.j.user));
  r = await call('auth/me', null, { cookie: adm.cookie });
  ok('other users untouched', r.j.user.phone === '09120000001' && r.j.user.first === '' && r.j.user.role === 'admin');

  // ── خروج
  r = await call('auth/logout', {}, { cookie: a.cookie });
  ok('logout clears cookie', r.j.ok && /atieh_sid=(deleted|;)/.test(r.setCookie[0] || ''), (r.setCookie[0] || '').slice(0, 40));
  r = await call('auth/me', null, { cookie: a.cookie });
  ok('old session no longer works', r.j.user === null);
  r = await call('auth/me', null, { cookie: adm.cookie });
  ok('other sessions stay signed in', r.j.user && r.j.user.role === 'admin');

  // ── سقف‌ها
  sql("DELETE FROM otp_codes WHERE phone = '09120000007'");
  let codes = [];
  for (let i = 0; i < 7; i++) { age(20, "phone = '09120000007'"); r = await call('auth/request', { phone: '09120000007' }); codes.push(r.s + ':' + (r.j.error || 'ok')); }
  ok('per-phone hourly cap (5)', codes.join(' ') === '200:ok 200:ok 200:ok 200:ok 200:ok 429:limit 429:limit', codes.join(' '));
  age(4000, "phone = '09120000007'"); // یک ساعت بعد: سقف ساعتی آزاد می‌شود
  codes = [];
  for (let i = 0; i < 7; i++) { age(20, "phone = '09120000007'"); r = await call('auth/request', { phone: '09120000007' }); codes.push(r.s + ':' + (r.j.error || 'ok')); }
  ok('per-phone daily cap (10)', codes.filter((c) => c === '200:ok').length === 5 && codes[5] === '429:limit', codes.join(' '));

  // ── هم‌زمانی: ده درخواست هم‌زمان برای یک شماره فقط یک پیامک می‌فرستد
  const before = (await sent()).length;
  const burst = await Promise.all(Array.from({ length: 10 }, () => call('auth/request', { phone: '09120000006' })));
  const okc = burst.filter((x) => x.s === 200).length, waitc = burst.filter((x) => x.j && x.j.error === 'wait').length;
  ok('10 parallel requests → exactly 1 SMS', okc === 1 && waitc === 9 && (await sent()).length === before + 1, `ok=${okc} wait=${waitc}`);

  // ── خطای پنل پیامک
  await fetch(MOCK + '/_mode?m=fail');
  r = await call('auth/request', { phone: '09120000005' });
  ok('SMS failure → clear error, nothing stored', r.s === 502 && r.j.error === 'sms' && sql("SELECT COUNT(*) FROM otp_codes WHERE phone='09120000005'") === '0' && !/127\.0\.0\.1|test-key/.test(r.text), r.j.message);
  await fetch(MOCK + '/_mode?m=ok');
  r = await call('auth/request', { phone: '09120000005' });
  ok('works again right after (no cooldown burned)', r.s === 200 && r.j.ok);

  // ── هیچ پاسخی کد یا کلید را لو نمی‌دهد
  const all = await sent();
  r = await call('status');
  ok('status reveals nothing sensitive', r.j.ok && r.j.live && r.j.ready === true && Object.keys(r.j).length === 3);
  ok('responses never contain the code', !burst.some((x) => all.some((s) => x.text.includes(codeOf(s)))));

  console.log(`\n${n - fails}/${n} passed` + (fails ? `, ${fails} FAILED` : ''));
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
