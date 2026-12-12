/* چاپ آتیه — انبار داده. همه چیز در حافظه مرورگر (localStorage) نگه داشته می‌شود.
   دو حالت دارد:
   - نمایشی: بدون سرور، با کاربران و درخواست‌های نمونه.
   - زنده (وقتی js/config.js نشانی سرور را بدهد): ورود و حساب کاربر روی سرور است و
     داده‌های نمونه کاربران و درخواست‌ها ساخته نمی‌شود. بقیه داده‌ها هنوز در مرورگر است. */
(function () {
  const LIVE = !!(window.ATIEH_CONFIG && window.ATIEH_CONFIG.api);
  /* با تغییر ساختار داده‌ها شماره نسخه بالا می‌رود و داده‌ها از نو ساخته می‌شود */
  const KEY = LIVE ? "atieh.live.v2" : "atieh.v2", S = window.ATIEH_STATIC;
  const fresh = () => {
    const d = window.ATIEH_SEED();
    if (LIVE) { d.users = []; d.requests = []; d.notices = []; d.session = null; }
    return d;
  };

  function read() {
    try { localStorage.removeItem("atieh.v1"); const d = JSON.parse(localStorage.getItem(KEY) || "null"); return d && d.v === 2 ? d : null; } catch (e) { return null; }
  }
  let db = read() || fresh();

  const fa = (v) => String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
  const en = (v) => String(v).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  const num = (n) => fa(Number(n).toLocaleString("en-US")).replace(/,/g, "٬");
  const money = (n) => num(n) + " تومان";
  const size = (b) => b >= 1048576 ? fa((b / 1048576).toFixed(1)).replace(".", "٫") + " مگابایت" : fa(Math.max(1, Math.round(b / 1024))) + " کیلوبایت";

  const fmtD = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long", year: "numeric" });
  const fmtT = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const fmtP = new Intl.DateTimeFormat("en-US-u-ca-persian", { day: "numeric", month: "numeric", year: "numeric" });
  const jdate = (iso) => fmtD.format(new Date(iso));
  const jtime = (iso) => fmtT.format(new Date(iso));
  const jparts = (d = new Date()) => { const o = {}; fmtP.formatToParts(d).forEach((p) => { if (p.type !== "literal") o[p.type] = parseInt(p.value, 10); }); return o; };
  const ago = (iso) => {
    const s = (Date.now() - new Date(iso)) / 1000;
    if (s < 90) return "لحظاتی پیش";
    if (s < 3600) return fa(Math.floor(s / 60)) + " دقیقه پیش";
    if (s < 86400) return fa(Math.floor(s / 3600)) + " ساعت پیش";
    if (s < 86400 * 30) return fa(Math.floor(s / 86400)) + " روز پیش";
    return jdate(iso);
  };
  const months = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

  const DB = {
    get db() { return db; },
    live: LIVE,
    S, fa, en, num, money, size, jdate, jtime, jparts, ago, months,
    onFail: null,
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
      catch (e) { if (DB.onFail) DB.onFail(e); return false; }
    },
    reset() {
      const me = LIVE ? DB.me() : null;
      db = fresh();
      if (me) { db.users.push(me); db.session = { userId: me.id }; }
      DB.save();
    },
    /* حالت زنده: کاربری که سرور تأیید کرده در داده‌های مرورگر می‌نشیند؛ null یعنی نشستی نیست */
    adopt(su) {
      if (!su) { if (db.session) { db.session = null; DB.save(); } return null; }
      const id = "u" + su.id;
      let u = db.users.find((x) => x.id === id);
      if (!u) { u = { id, logins: [] }; db.users.push(u); }
      Object.assign(u, {
        phone: su.phone, first: su.first || "", last: su.last || "", gender: su.gender || "", dob: su.dob || "", email: su.email || "",
        company: su.company || "", city: su.city || "", address: su.address || "", role: su.role || "customer",
        profileDone: !!su.profileDone, createdAt: su.createdAt || u.createdAt || DB.now(),
      });
      if (su.lastLoginAt && !u.logins.length) u.logins = [su.lastLoginAt];
      db.session = { userId: id };
      DB.save();
      return u;
    },
    uid: (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    now: () => new Date().toISOString(),

    me() { const s = db.session; return (s && db.users.find((u) => u.id === s.userId)) || null; },
    role(u) { return S.roles.find((r) => r.id === (u && u.role)) || S.roles[S.roles.length - 1]; },
    can(cap, u = DB.me()) { return !!u && DB.role(u).caps.includes(cap); },
    isStaff(u = DB.me()) { return !!u && u.role !== "customer"; },
    name(u) { return u ? ((u.first || "") + " " + (u.last || "")).trim() || "کاربر " + fa(u.phone) : "کاربر حذف‌شده"; },
    status: (id) => (S.statuses.find((s) => s.id === id) || { label: id }).label,
    product: (id) => db.products.find((p) => p.id === id),
    user: (id) => db.users.find((u) => u.id === id),
    request: (id) => db.requests.find((r) => r.id === id),

    /* رویداد تازه در تاریخچه یک درخواست */
    event(req, type, x = {}) {
      const u = DB.me(), at = DB.now();
      req.timeline.push(Object.assign({ at, type, by: u ? u.id : "" }, x));
      req.updatedAt = at;
    },
    notify(userId, requestId, text) { db.notices.unshift({ id: DB.uid("n"), userId, requestId, text, at: DB.now(), read: false }); },
    /* درخواست‌هایی که طراح می‌بیند: نیاز به طراحی یا بازطراحی */
    forDesigner: (r) => r.design.wanted || r.status === "revision" || r.timeline.some((e) => e.type === "revision"),
    /* همه فایل‌های یک درخواست */
    files(r) {
      const out = [];
      r.answers.forEach((a) => { if (a.type === "file") (a.value || []).forEach((f) => out.push(Object.assign({ kind: a.label, at: r.createdAt }, f))); });
      (r.design.files || []).forEach((f) => out.push(Object.assign({ kind: "فایل مرجع طراحی", at: r.createdAt }, f)));
      r.timeline.forEach((e) => (e.files || []).forEach((f) => out.push(Object.assign({ kind: "فایل اصلاح‌شده", at: e.at }, f))));
      return out;
    },
  };
  window.DB = DB;
})();
