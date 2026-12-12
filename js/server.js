/* چاپ آتیه — اتصال به سرور. فقط در حالت زنده کار می‌کند و تنها فایلی است که با سرور حرف می‌زند.
   - DB.api(route, body): یک درخواست به api/index.php
   - DB.boot(): محتوای سایت و کاربر واردشده، پیش از نمایش اولین صفحه
   - DB.pull(what, id): داده‌ای که یک صفحه لازم دارد را از سرور می‌آورد و در DB.db می‌گذارد
   - DB.list: فهرست درخواست‌ها و کاربران پنل مدیریت، با جستجو و صفحه‌بندی روی سرور
   - DB.act: همان کارهای js/store.js، این بار با درخواست به سرور
   شکل پاسخ‌های سرور در docs/API.md آمده است. */
(function () {
  const DB = window.DB, CFG = window.ATIEH_CONFIG || {};
  if (!DB.live) return;
  const d = () => DB.db, sid = (v) => (v == null ? "" : String(v));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ── یک درخواست به سرور. body: شیء (JSON) یا FormData (فایل)؛ بدون body یعنی GET ── */
  async function api(route, body, o = {}) {
    const form = typeof FormData !== "undefined" && body instanceof FormData;
    let res;
    try {
      res = await fetch(CFG.api + "?r=" + route, {
        method: body ? "POST" : "GET", credentials: "same-origin", cache: "no-store",
        signal: AbortSignal.timeout ? AbortSignal.timeout(o.timeout || 25000) : undefined,
        headers: body ? Object.assign({ "X-Requested-With": "atieh" }, form ? {} : { "Content-Type": "application/json" }) : {},
        body: body ? (form ? body : JSON.stringify(body)) : undefined,
      });
    } catch (e) { return { ok: false, error: "network", message: "اتصال به سرور برقرار نشد. اینترنت خود را بررسی کنید و دوباره تلاش کنید." }; }
    const j = await res.json().catch(() => null);
    if (!j || typeof j.ok !== "boolean") return { ok: false, error: "server", message: "پاسخ سرور خوانده نشد. کمی بعد دوباره تلاش کنید." };
    /* نشست روی سرور تمام شده ولی سایت هنوز کاربر را واردشده می‌داند.
       پیام را onAuthLost می‌دهد؛ پیام خالی یعنی «قبلاً گفته شده». */
    if (j.error === "auth" && DB.me()) { DB.forget(); if (DB.onAuthLost) DB.onAuthLost(); j.message = ""; }
    return j;
  }
  DB.api = api;
  DB.fileUrl = (f) => (f && f.id ? CFG.api + "?r=files/get&id=" + encodeURIComponent(f.id) : "");
  let summary = { counts: {}, customers: 0 }, siteAt = 0;
  /* خلاصه داشبورد و درخواست‌های در دسترس کارمند را سرور تعیین می‌کند */
  DB.summary = () => summary;
  DB.scope = () => d().requests;
  /* خروج: هر چه از کاربر در حافظه این صفحه مانده پاک می‌شود */
  DB.forget = () => { DB.adopt(null); Object.assign(d(), { users: [], requests: [], notices: [] }); delete d().draft; summary = { counts: {}, customers: 0 }; DB.blobs.clear(); DB.save(); };

  /* ── تبدیل شکل داده سرور به شکلی که صفحه‌ها می‌خوانند (شناسه‌ها رشته می‌شوند) ── */
  function person(c) {
    const id = sid(c.id);
    let u = d().users.find((x) => x.id === id);
    if (!u) { u = { id, gender: "", dob: "", email: "", city: "", address: "", profileDone: true, createdAt: "", logins: [] }; d().users.push(u); }
    Object.assign(u, { phone: c.phone, first: c.first || "", last: c.last || "", company: c.company || "", role: c.role || "customer" });
    return u;
  }
  function request(r) {
    if (r.customer) person(r.customer);
    const o = Object.assign({}, r, { id: sid(r.id), userId: sid(r.userId) });
    delete o.customer;
    /* ردیف‌های فهرست، پاسخ‌های فرم و تاریخچه ندارند */
    if (!o.answers) Object.assign(o, { partial: true, answers: [], timeline: [], design: Object.assign({ note: "", files: [] }, o.design) });
    return o;
  }
  const user = (u) => Object.assign({}, u, { id: sid(u.id), logins: u.lastLoginAt ? [u.lastLoginAt] : [], reqCount: u.requests });
  function putUser(u) {
    const me = DB.me(), list = d().users, i = list.findIndex((x) => x.id === u.id);
    if (me && me.id === u.id) Object.assign(me, u, { logins: me.logins }); else if (i < 0) list.push(u); else list[i] = u;
  }
  function putRequest(r) { const list = d().requests, i = list.findIndex((x) => x.id === r.id); if (i < 0) list.unshift(r); else list[i] = r; return r; }
  function site(j) {
    Object.assign(d(), j.site);
    if (j.meta) d().meta = j.meta;
    if ("me" in j) DB.adopt(j.me);
    siteAt = Date.now();
    return j;
  }

  DB.boot = async () => { const j = await api("site"); return j.ok ? site(j) : j; };

  /* ── داده هر صفحه ── */
  const pulls = {
    /* محتوای سایت؛ اگر همین چند لحظه پیش آمده باشد دوباره خواسته نمی‌شود */
    site: (maxAge = 4000) => (Date.now() - siteAt < maxAge ? Promise.resolve({ ok: true }) : api("site").then((j) => (j.ok ? site(j) : j))),
    async my() {
      const j = await api("my"), me = DB.me();
      if (!j.ok) return j;
      d().requests = j.requests.map(request);
      d().notices = j.notices.map((n) => ({ id: sid(n.id), userId: me ? me.id : "", requestId: sid(n.requestId), text: n.text, at: n.at, read: n.read }));
      return j;
    },
    async summary() {
      const j = await api("admin/summary");
      if (!j.ok) return j;
      summary = { counts: j.counts || {}, customers: j.customers || 0 };
      d().requests = (j.recent || []).map(request);
      return j;
    },
    /* نبودن درخواست یا کاربر (یا نداشتن دسترسی به آن) را خود صفحه نشان می‌دهد */
    async request(id) {
      const j = await api("request&id=" + encodeURIComponent(id));
      if (j.ok) putRequest(request(j.request));
      if (j.error !== "notfound") return j;
      d().requests = d().requests.filter((r) => r.id !== id);
      return { ok: true };
    },
    async user(id) {
      const j = await api("admin/user&id=" + encodeURIComponent(id));
      if (j.ok) { d().requests = j.requests.map(request); putUser(user(j.user)); }
      if (j.error !== "notfound") return j;
      d().users = d().users.filter((u) => u.id !== id || u === DB.me());
      return { ok: true };
    },
  };
  DB.pull = (what, x) => pulls[what](x);

  const qs = (o) => Object.keys(o).filter((k) => o[k] !== "" && o[k] != null).map((k) => "&" + k + "=" + encodeURIComponent(o[k])).join("");
  DB.list = {
    requests: ({ status = "", q = "", offset = 0, limit = 50 } = {}) => api("admin/requests" + qs({ status, q, offset, limit }))
      .then((j) => (j.ok ? Object.assign(j, { requests: j.requests.map(request) }) : j)),
    users: ({ role = "", q = "", offset = 0, limit = 50 } = {}) => api("admin/users" + qs({ role, q, offset, limit }))
      .then((j) => (j.ok ? Object.assign(j, { users: j.users.map(user) }) : j)),
  };

  /* ── بارگذاری فایل، تکه‌تکه ── */
  async function sendFile(file, onBytes) {
    const s = await api("files/start", { name: file.name, size: file.size });
    if (!s.ok) return s;
    let off = 0, tries = 0, fixes = 0;
    while (off < file.size) {
      const fd = new FormData();
      fd.append("chunk", file.slice(off, off + s.chunkBytes), "chunk");
      const r = await api(`files/chunk&id=${s.file.id}&offset=${off}`, fd, { timeout: 300000 });
      if (r.ok) { off = r.received; tries = 0; onBytes(off); continue; }
      /* سرور می‌گوید تا کجا رسیده؛ از همان‌جا ادامه می‌دهیم */
      if (r.error === "offset" && typeof r.received === "number" && ++fixes <= 20) { off = r.received; continue; }
      if ((r.error === "network" || r.error === "server") && ++tries <= 3) { await wait(1500 * tries); continue; }
      return r;
    }
    return api("files/finish", { id: s.file.id });
  }
  /** فایل‌های یک فیلد: آن‌هایی که هنوز روی سرور نیستند بارگذاری می‌شوند. onProgress(بایت فرستاده‌شده) */
  async function uploadFiles(list, onProgress) {
    const out = []; let sent = 0;
    for (const x of list || []) {
      if (x.id) { out.push({ id: x.id, name: x.name, size: x.size }); continue; }
      const file = DB.blobs.get(x.lid);
      if (!file) return { ok: false, message: `فایل «${x.name}» را دوباره انتخاب کنید.` };
      const r = await sendFile(file, (n) => { if (onProgress) onProgress(sent + n); });
      if (!r.ok) return r;
      sent += file.size; DB.blobs.delete(x.lid);
      out.push(r.file);
    }
    return { ok: true, files: out };
  }

  /* ── کارها ── */
  const content = (route, body) => api(route, body).then((j) => (j.ok ? site(j) : j));
  const onRequest = (route, body) => api(route, body).then((j) => { if (j.ok && j.request) putRequest(request(j.request)); return j; });
  const ids = (list) => (list || []).map((x) => x.id);
  const num = (id) => Number(id);

  Object.assign(DB.act, {
    uploadFiles,
    async createRequest({ product: p, values, design }) {
      const answers = {};
      p.form.forEach((f) => { answers[f.id] = f.type === "file" ? ids(values[f.id]) : values[f.id]; });
      const j = await onRequest("requests/create", { productId: p.id, answers, design: { wanted: !!design.wanted, note: design.note || "", files: ids(design.files) } });
      if (j.ok) { delete d().draft; DB.save(); j.request = DB.request(sid(j.request.id)); }
      return j;
    },
    resubmit: ({ id, files }) => onRequest("requests/resubmit", { id: num(id), files: ids(files) }),
    cancel: ({ id }) => onRequest("requests/cancel", { id: num(id) }),
    readNotice({ id }) { const n = d().notices.find((x) => x.id === id); if (n) n.read = true; return api("notices/read", { id: num(id) }); },
    readAllNotices() { d().notices.forEach((n) => { n.read = true; }); return api("notices/read", { all: true }); },
    saveProfile: (v) => api("auth/profile", v).then((j) => { if (j.ok) DB.adopt(j.user); return j; }),

    setStatus: ({ id, status, text }) => onRequest("requests/status", { id: num(id), status, text }),
    setQuote: ({ id, amount, days, note }) => onRequest("requests/quote", { id: num(id), amount, days, note }),
    askRevision: ({ id, text }) => onRequest("requests/revision", { id: num(id), text }),
    addNote: ({ id, text }) => onRequest("requests/note", { id: num(id), text }),

    saveProduct: ({ product, featured }) => content("admin/products/save", { product, featured: !!featured }),
    deleteProduct: ({ id }) => content("admin/products/delete", { id }),
    flagProduct: (x) => content("admin/products/flags", x),
    saveFilters: ({ filters }) => content("admin/filters/save", { filters }),
    saveArticle: ({ article }) => content("admin/articles/save", { article }),
    deleteArticle: ({ id }) => content("admin/articles/delete", { id }),
    flagArticle: (x) => content("admin/articles/flags", x),
    saveSamples: ({ samples }) => content("admin/samples/save", { samples }),
    saveContent: ({ key, value }) => content("admin/content/save", { key, value }),
    /* تصویر در مرورگر کوچک و سپس روی سرور ذخیره می‌شود */
    async uploadImage(file) {
      let blob;
      try { blob = await (await fetch(await window.A.shrink(file, 1600))).blob(); } catch (e) { return { ok: false, message: "این فایل تصویر نیست یا خوانده نشد." }; }
      const fd = new FormData();
      fd.append("image", blob, "image.webp");
      return api("admin/images/upload", fd, { timeout: 90000 });
    },

    createUser: (v) => api("admin/users/create", v).then((j) => { if (j.ok) { putUser(user(j.user)); j.id = sid(j.user.id); } return j; }),
    setRole: ({ id, role }) => api("admin/users/role", { id: num(id), role }).then((j) => { if (j.ok) putUser(user(Object.assign({ requests: (DB.user(id) || {}).reqCount }, j.user))); return j; }),
  });
})();
