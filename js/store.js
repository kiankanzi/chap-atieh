/* چاپ آتیه — انبار داده. صفحه‌ها داده را از DB.db می‌خوانند و هر تغییر را با DB.act انجام می‌دهند.
   دو حالت دارد:
   - نمایشی: بدون سرور؛ همه چیز در حافظه مرورگر (localStorage)، با کاربران و درخواست‌های نمونه.
     کارهای DB.act در همین فایل روی داده‌های مرورگر انجام می‌شود.
   - زنده (وقتی js/config.js نشانی سرور را بدهد): داده‌ها روی سرور است. js/server.js آن‌ها را
     می‌آورد و کارهای DB.act را با درخواست به سرور جایگزین می‌کند. در مرورگر فقط پیش‌نویس فرم می‌ماند. */
(function () {
  const LIVE = !!(window.ATIEH_CONFIG && window.ATIEH_CONFIG.api);
  /* با تغییر ساختار داده‌ها شماره نسخه بالا می‌رود و داده‌ها از نو ساخته می‌شود */
  const KEY = LIVE ? "atieh.live.v3" : "atieh.v2", S = window.ATIEH_STATIC;
  const blank = () => ({
    v: 2, seq: 0, session: null,
    settings: { contact: {}, about: { title: "", body: "" }, featuredProducts: [] },
    filters: [], products: [], samples: [], articles: [], faqs: [], experts: [], clients: [], users: [], requests: [], notices: [],
  });

  function stored() {
    try { ["atieh.v1", "atieh.live.v2"].forEach((k) => localStorage.removeItem(k)); return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; }
  }
  function read() {
    const d = stored();
    if (!LIVE) return d && d.v === 2 ? d : null;
    return Object.assign(blank(), d && d.draft ? { draft: d.draft } : {});
  }
  let db = read() || window.ATIEH_SEED();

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
  const clone = (v) => JSON.parse(JSON.stringify(v));

  const DB = {
    get db() { return db; },
    live: LIVE,
    S, fa, en, num, money, size, jdate, jtime, jparts, ago, months, clone,
    onFail: null,
    /* فایل‌هایی که کاربر انتخاب کرده و هنوز به سرور نرفته‌اند (فقط حالت زنده): شناسه موقت ← File */
    blobs: new Map(),
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(LIVE ? { v: 3, draft: db.draft } : db)); return true; }
      catch (e) { if (DB.onFail) DB.onFail(e); return false; }
    },
    reset() { db = window.ATIEH_SEED(); DB.save(); },
    /* حالت زنده: کاربری که سرور تأیید کرده در داده‌های مرورگر می‌نشیند؛ null یعنی نشستی نیست */
    adopt(su) {
      if (!su) { db.session = null; return null; }
      const id = String(su.id);
      let u = db.users.find((x) => x.id === id);
      if (!u) { u = { id }; db.users.push(u); }
      Object.assign(u, {
        phone: su.phone, first: su.first || "", last: su.last || "", gender: su.gender || "", dob: su.dob || "", email: su.email || "",
        company: su.company || "", city: su.city || "", address: su.address || "", role: su.role || "customer", roleLocked: !!su.roleLocked,
        profileDone: !!su.profileDone, createdAt: su.createdAt || u.createdAt || DB.now(),
        logins: su.logins || (su.lastLoginAt ? [su.lastLoginAt] : u.logins || []), caps: su.caps,
      });
      db.session = { userId: id };
      return u;
    },
    uid: (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    now: () => new Date().toISOString(),

    me() { const s = db.session; return (s && db.users.find((u) => u.id === s.userId)) || null; },
    role(u) { return S.roles.find((r) => r.id === (u && u.role)) || S.roles[S.roles.length - 1]; },
    /* دسترسی‌های کاربر واردشده را در حالت زنده خود سرور می‌دهد (caps) */
    can(cap, u = DB.me()) { return !!u && (u.caps || DB.role(u).caps).includes(cap); },
    isStaff(u = DB.me()) { return !!u && u.role !== "customer"; },
    name(u) { return u ? ((u.first || "") + " " + (u.last || "")).trim() || "کاربر " + fa(u.phone) : "کاربر حذف‌شده"; },
    status: (id) => (S.statuses.find((s) => s.id === id) || { label: id }).label,
    product: (id) => db.products.find((p) => p.id === id),
    user: (id) => db.users.find((u) => u.id === id),
    request: (id) => db.requests.find((r) => r.id === id),
    /* چه کسی یک رویداد را ثبت کرده: از سرور { role, name } می‌آید و در حالت نمایشی شناسه کاربر */
    who(by) {
      const u = by && typeof by === "object" ? by : DB.user(by);
      if (!u) return "";
      if (u.role === "customer") return "مشتری";
      return [DB.role(u).label, u.name != null ? u.name : DB.name(u)].filter(Boolean).join("، ");
    },
    /* نشانی دریافت فایل؛ در حالت نمایشی فایلی نگه داشته نمی‌شود */
    fileUrl: () => "",

    /* رویداد تازه در تاریخچه یک درخواست */
    event(req, type, x = {}) {
      const u = DB.me(), at = DB.now();
      req.timeline.push(Object.assign({ at, type, by: u ? u.id : "" }, x));
      req.updatedAt = at;
    },
    notify(userId, requestId, text) { db.notices.unshift({ id: DB.uid("n"), userId, requestId, text, at: DB.now(), read: false }); },
    /* درخواست‌هایی که طراح می‌بیند: نیاز به طراحی یا بازطراحی */
    forDesigner: (r) => r.design.wanted || r.status === "revision" || r.timeline.some((e) => e.type === "revision"),
    /* درخواست‌هایی که کارمند واردشده می‌بیند */
    scope: () => (DB.can("requests") ? db.requests : DB.can("requests.design") ? db.requests.filter(DB.forDesigner) : []),
    /* خلاصه داشبورد مدیریت: تعداد درخواست‌ها در هر وضعیت و تعداد مشتریان */
    summary() {
      const counts = {}, all = DB.scope();
      S.statuses.forEach((s) => { counts[s.id] = all.filter((r) => r.status === s.id).length; });
      return { counts, customers: db.users.filter((u) => u.role === "customer").length };
    },
    /* همه فایل‌های یک درخواست */
    files(r) {
      const out = [];
      r.answers.forEach((a) => { if (a.type === "file") (a.value || []).forEach((f) => out.push(Object.assign({ kind: a.label, at: r.createdAt }, f))); });
      (r.design.files || []).forEach((f) => out.push(Object.assign({ kind: "فایل مرجع طراحی", at: r.createdAt }, f)));
      r.timeline.forEach((e) => (e.files || []).forEach((f) => out.push(Object.assign({ kind: "فایل اصلاح‌شده", at: e.at }, f))));
      return out;
    },
  };

  /* ── فهرست‌های پنل مدیریت، با جستجو و صفحه‌بندی ──
     { ok, requests | users, total, counts } برمی‌گرداند؛ در حالت زنده همین را سرور می‌دهد. */
  DB.list = {
    requests({ status = "", q = "", offset = 0, limit = 50 } = {}) {
      const scope = DB.scope(), term = en(q).toLowerCase();
      const hit = (r) => { const u = DB.user(r.userId); return [r.code, r.productName, DB.name(u), u ? u.phone : "", u ? u.company : ""].join(" ").toLowerCase().includes(term); };
      const all = scope.filter((r) => (!status || r.status === status) && (!term || hit(r))).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return Promise.resolve({ ok: true, requests: all.slice(offset, offset + limit), total: all.length, counts: DB.summary().counts });
    },
    users({ role = "", q = "", offset = 0, limit = 50 } = {}) {
      const term = en(q).toLowerCase(), counts = {};
      const found = db.users.filter((u) => !term || [DB.name(u), u.phone, u.company].join(" ").toLowerCase().includes(term));
      S.roles.forEach((r) => { counts[r.id] = found.filter((u) => u.role === r.id).length; });
      const all = found.filter((u) => !role || u.role === role).reverse();
      const rows = all.slice(offset, offset + limit).map((u) => Object.assign({}, u, { reqCount: db.requests.filter((r) => r.userId === u.id).length }));
      return Promise.resolve({ ok: true, users: rows, total: all.length, counts });
    },
  };

  /* ── کارها در حالت نمایشی ──
     هر کار یک Promise برمی‌گرداند: { ok: true, … } یا { ok: false, message, field }.
     js/server.js همین نام‌ها را با درخواست به سرور پیاده می‌کند. */
  const done = (x = {}) => Promise.resolve(DB.save() ? Object.assign({ ok: true }, x) : { ok: false, message: "" });
  const no = (message, field) => Promise.resolve({ ok: false, message, field });
  const put = (list, item) => { const i = list.findIndex((x) => x.id === item.id); if (i < 0) list.push(item); else list[i] = item; };
  const feature = (id, on) => { const fl = db.settings.featuredProducts.filter((x) => x !== id); if (on) fl.push(id); db.settings.featuredProducts = fl; };

  DB.act = {
    /* ── مشتری ── */
    createRequest({ product: p, values, design }) {
      const u = DB.me(), n = db.seq++, at = DB.now(), A = window.A;
      const r = {
        id: "r" + n, code: "AT-" + n, userId: u.id, productId: p.id, productName: p.name, status: "pending",
        answers: p.form.map((f) => Object.assign({ id: f.id, label: f.label, type: f.type, value: values[f.id] }, A.isSize(f.type) ? { dims: A.dimsOf(f), unit: f.unit || "" } : {})),
        design, quote: null, createdAt: at, updatedAt: at, timeline: [{ at, type: "created", by: u.id }],
      };
      db.requests.unshift(r); delete db.draft;
      return done({ request: r });
    },
    resubmit({ id, files }) { const r = DB.request(id); r.status = "reviewing"; DB.event(r, "resubmit", { files, status: "reviewing" }); return done(); },
    cancel({ id }) { const r = DB.request(id); r.status = "cancelled"; DB.event(r, "cancel", { status: "cancelled" }); return done(); },
    readNotice({ id }) { const n = db.notices.find((x) => x.id === id); if (n) n.read = true; return done(); },
    readAllNotices() { const u = DB.me(); db.notices.forEach((n) => { if (n.userId === u.id) n.read = true; }); return done(); },
    saveProfile(v) { Object.assign(DB.me(), v, { profileDone: true }); return done(); },
    /* فایل‌های فرم؛ در حالت نمایشی فقط نام و حجم نگه داشته می‌شود */
    uploadFiles(list) { return Promise.resolve({ ok: true, files: list || [] }); },

    /* ── کارشناس ── */
    setStatus({ id, status, text }) {
      const r = DB.request(id);
      r.status = status; DB.event(r, status === "revision" ? "revision" : "status", { status, text });
      DB.notify(r.userId, r.id, `وضعیت درخواست ${r.code} به «${DB.status(status)}» تغییر کرد.`);
      return done();
    },
    setQuote({ id, amount, days, note }) {
      const r = DB.request(id);
      r.quote = { amount, days: days || "", note, at: DB.now() };
      DB.event(r, "quote", { text: `مبلغ ${money(amount)}${days ? `، تحویل ${fa(days)} روز کاری` : ""}` });
      DB.notify(r.userId, r.id, `پیش‌فاکتور درخواست ${r.code} ثبت شد.`);
      return done();
    },
    askRevision({ id, text }) {
      const r = DB.request(id);
      r.status = "revision"; DB.event(r, "revision", { status: "revision", text });
      DB.notify(r.userId, r.id, `برای درخواست ${r.code} بازطراحی خواسته شده است.`);
      return done();
    },
    addNote({ id, text }) {
      const r = DB.request(id);
      DB.event(r, "note", { text });
      DB.notify(r.userId, r.id, `یادداشت تازه‌ای برای درخواست ${r.code} ثبت شد.`);
      return done();
    },

    /* ── محصولات، فیلترها و محتوا ── */
    saveProduct({ product: p, featured }) {
      if (!p.id) { p.id = "p" + db.seq++; db.products.push(p); } else put(db.products, p);
      feature(p.id, featured);
      return done({ id: p.id });
    },
    deleteProduct({ id }) { db.products = db.products.filter((p) => p.id !== id); feature(id, false); return done(); },
    flagProduct({ id, active, featured }) {
      if (active !== undefined) DB.product(id).active = active;
      if (featured !== undefined) feature(id, featured);
      return done();
    },
    saveFilters({ filters }) {
      db.filters = clone(filters);
      db.products.forEach((p) => Object.keys(p.filters).forEach((gid) => {
        const g = db.filters.find((x) => x.id === gid);
        if (!g) delete p.filters[gid]; else p.filters[gid] = p.filters[gid].filter((o) => g.options.some((x) => x.id === o));
      }));
      return done();
    },
    saveArticle({ article: a }) { if (!a.id) { a.id = "a" + db.seq++; db.articles.push(a); } else put(db.articles, a); return done({ id: a.id }); },
    deleteArticle({ id }) { db.articles = db.articles.filter((a) => a.id !== id); return done(); },
    flagArticle({ id, published }) { db.articles.find((a) => a.id === id).published = published; return done(); },
    saveSamples({ samples }) { db.samples = clone(samples); return done(); },
    /* key: featured | faqs | about | contact | experts | clients */
    saveContent({ key, value }) {
      if (key === "featured") db.settings.featuredProducts = value.slice();
      else if (key === "about" || key === "contact") db.settings[key] = value;
      else db[key] = value;
      return done();
    },
    /* تصویر تازه برای سایت؛ در حالت نمایشی کوچک و در همین مرورگر ذخیره می‌شود */
    uploadImage(file) { return window.A.shrink(file).then((url) => ({ ok: true, url }), () => ({ ok: false, message: "این فایل تصویر نیست یا خوانده نشد." })); },

    /* ── کاربران ── */
    createUser(v) {
      if (db.users.some((u) => u.phone === v.phone)) return no("کاربری با این شماره قبلاً ثبت شده است.", "phone");
      const u = { id: DB.uid("u"), phone: v.phone, first: v.first, last: v.last, gender: "", dob: "", email: "", company: "", city: "", address: "", role: v.role || "customer", profileDone: false, createdAt: DB.now(), logins: [] };
      db.users.push(u);
      return done({ id: u.id });
    },
    setRole({ id, role }) { DB.user(id).role = role; return done(); },
  };
  window.DB = DB;
})();
