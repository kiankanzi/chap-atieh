/* چاپ آتیه — هسته سایت: ابزارها، قاب (نوار کناری، بالا، پایین، فوتر)، مسیریاب،
   پنجره و پیام، و فیلدهای فرم که هم در سایت و هم در پنل مدیریت استفاده می‌شوند. */
(function () {
  const DB = window.DB, S = DB.S, { fa, en } = DB;

  const icons = {
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    go: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    chat: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    up: '<path d="m18 15-6-6-6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.8 1.2V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-2.8-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.8H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.8-1.2V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 2.8 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.8h.2a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1z"/>',
    brush: '<path d="M18.4 2.6a2 2 0 0 1 3 3L11 16l-4 1 1-4z"/><path d="M7 17c-1.5 0-3 1-3 3 0 1-1 1.5-2 1.5 1 1 2.5 1.5 4 1.5 2.5 0 4-1.5 4-3.5"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><path d="M7 7h.01"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    reg: '<circle cx="12" cy="12" r="6"/><path d="M12 2v20M2 12h20"/>',
    refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>',
    money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
    sms: '<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M11 18h2"/>',
  };
  const icon = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${icons[n] || ""}</svg>`;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nl = (v) => esc(v).split(/\n+/).filter(Boolean).map((p) => `<p>${p}</p>`).join("");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pad = (n) => String(n).padStart(2, "0");
  /* شنونده واگذارشده: یک شنونده روی ریشه برای همه عناصر هم‌نوع */
  const on = (root, ev, sel, fn) => root.addEventListener(ev, (e) => { const t = e.target.closest(sel); if (t && root.contains(t)) fn(e, t); });

  /* ── پیام کوتاه و پنجره ── */
  function toast(msg, kind = "ok") {
    if (!msg) return; /* پیام خالی یعنی خطا قبلاً گفته شده است */
    let box = $("#toasts");
    if (!box) { box = document.createElement("div"); box.id = "toasts"; box.setAttribute("aria-live", "polite"); document.body.append(box); }
    const t = document.createElement("div");
    t.className = "toast toast--" + kind;
    t.innerHTML = icon(kind === "err" ? "alert" : "check") + `<span>${esc(msg)}</span>`;
    box.append(t);
    setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 400); }, 3600);
  }
  function modal(o) {
    const el = document.createElement("div");
    el.className = "modal";
    el.innerHTML = `<div class="modal-bg" data-close></div>
      <div class="modal-box${o.wide ? " wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(o.title)}">
        <header><h2>${esc(o.title)}</h2><button class="iconbtn" type="button" data-close aria-label="بستن">${icon("x")}</button></header>
        <div class="modal-body">${o.html}</div>
      </div>`;
    document.body.append(el);
    requestAnimationFrame(() => el.classList.add("open"));
    let done = false;
    const key = (e) => { if (e.key === "Escape") close(); };
    function close(v) {
      if (done) return; done = true;
      document.removeEventListener("keydown", key);
      el.classList.remove("open"); setTimeout(() => el.remove(), 260);
      if (o.onClose) o.onClose(v);
    }
    document.addEventListener("keydown", key);
    el.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) close(); });
    if (o.ready) o.ready(el, close);
    const f = $("input,select,textarea,button:not([data-close])", $(".modal-body", el));
    if (f) f.focus();
    return { el, close };
  }
  /* جایگزین confirm مرورگر */
  const ask = (text, ok = "تأیید", danger = false) => new Promise((res) => {
    modal({
      title: "تأیید", onClose: (v) => res(!!v),
      html: `<p class="ask">${esc(text)}</p><div class="row-end"><button class="btn btn--line" type="button" data-close>انصراف</button><button class="btn ${danger ? "btn--danger" : "btn--teal"}" type="button" data-ok>${esc(ok)}</button></div>`,
      ready: (el, close) => $("[data-ok]", el).addEventListener("click", () => close(true)),
    });
  });

  /* تا پایان یک کار دکمه خاموش می‌ماند تا دو بار فرستاده نشود؛ اگر کار در جریان باشد null برمی‌گرداند */
  async function run(btn, job) {
    if (btn && btn.disabled) return null;
    if (btn) { btn.disabled = true; btn.classList.add("is-busy"); }
    try { return await job(); }
    catch (e) { console.error(e); return { ok: false, message: "کار انجام نشد. دوباره تلاش کنید." }; }
    finally { if (btn) { btn.disabled = false; btn.classList.remove("is-busy"); } }
  }

  /* ── فیلدهای فرم ──
     هر فیلد: { id, type, label, required, half, help, placeholder, options }
     type: text | textarea | number | select | radio | checks | check | date | file | size2 | size3 | tel | email
     فیلدهای سایز علاوه بر این‌ها dims (نام هر بُعد) و unit (واحد) دارند. */
  const opts = (f) => (f.options || []).map((o) => Array.isArray(o) ? o : [o, o]);
  const SIZE = { size2: ["طول", "عرض"], size3: ["طول", "عرض", "ارتفاع"] };
  const isSize = (t) => t === "size2" || t === "size3";
  /* نام بُعدها؛ هر نامی که مدیر خالی گذاشته باشد با نام پیش‌فرض پر می‌شود */
  const dimsOf = (f) => SIZE[f.type].map((n, i) => ((f.dims || [])[i] || "").trim() || n);
  const dec = (n) => fa(String(n)).replace(".", "٫");
  const filesHtml = (list) => list.map((x, i) => `<li>${icon("file")}<span>${esc(x.name)}</span><small>${DB.size(x.size)}</small><button type="button" data-rmfile="${i}" aria-label="حذف ${esc(x.name)}">${icon("x")}</button></li>`).join("");
  /* فهرست فایل‌های ثبت‌شده؛ در حالت زنده هر فایل پیوند دریافت دارد */
  const fileName = (x) => { const url = DB.fileUrl(x); return url ? `<a href="${esc(url)}" download="${esc(x.name)}">${esc(x.name)}</a>` : `<span>${esc(x.name)}</span>`; };
  const fileList = (list) => (list || []).length ? `<ul class="files files--ro">${list.map((x) => `<li>${icon("file")}${fileName(x)}<small>${DB.size(x.size)}</small></li>`).join("")}</ul>` : "";
  /* محدودیت‌های بارگذاری را سرور می‌گوید (فقط حالت زنده) */
  const limits = () => (DB.db.meta || {}).upload || null;
  const setFiles = (el, list) => { el.dataset.files = JSON.stringify(list); $(".files", el).innerHTML = filesHtml(list); };

  function fieldHtml(f, v, ns = "f") {
    const id = `${ns}-${f.id}`, req = f.required ? '<i class="req" aria-hidden="true">*</i>' : "";
    const ph = f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : "";
    const help = f.help ? `<small class="help">${esc(f.help)}</small>` : "";
    const wrap = (inner, group) => `<div class="field${f.half ? "" : " full"}" data-fid="${esc(f.id)}" data-type="${f.type}">
      ${group ? `<span class="lbl" id="${id}-l">${esc(f.label)}${req}</span>` : `<label class="lbl" for="${id}">${esc(f.label)}${req}</label>`}${inner}${help}<small class="err" hidden></small></div>`;
    switch (f.type) {
      case "textarea": return wrap(`<textarea class="inp" id="${id}" rows="${f.rows || 4}"${ph}>${esc(v)}</textarea>`);
      case "number": return wrap(`<input class="inp" id="${id}" inputmode="numeric" autocomplete="off"${ph} value="${v === 0 || v ? fa(v) : ""}">`);
      case "select": return wrap(`<select class="inp" id="${id}"><option value="">انتخاب کنید</option>${opts(f).map(([val, l]) => `<option value="${esc(val)}"${val === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`);
      case "radio": case "checks": {
        const t = f.type === "radio" ? "radio" : "checkbox";
        return wrap(`<div class="opts" role="group" aria-labelledby="${id}-l">${opts(f).map(([val, l]) =>
          `<label class="opt"><input type="${t}" name="${id}" value="${esc(val)}"${(t === "radio" ? v === val : (v || []).includes(val)) ? " checked" : ""}><span>${esc(l)}</span></label>`).join("")}</div>`, true);
      }
      case "check": return `<div class="field field--check${f.half ? "" : " full"}" data-fid="${esc(f.id)}" data-type="check">
        <label class="chk"><input type="checkbox" id="${id}"${v ? " checked" : ""}><span>${esc(f.label)}${req}</span></label>${help}<small class="err" hidden></small></div>`;
      case "date": {
        const [y, m, d] = String(v || "").split("/").map(Number), now = DB.jparts().year;
        const years = f.past ? Array.from({ length: 86 }, (_, i) => now - 5 - i) : [now, now + 1, now + 2];
        const sel = (name, list, cur) => `<select class="inp" aria-label="${name}"><option value="">${name}</option>${list.map(([val, l]) => `<option value="${val}"${val === cur ? " selected" : ""}>${l}</option>`).join("")}</select>`;
        return wrap(`<div class="date3" role="group" aria-labelledby="${id}-l">
          ${sel("روز", Array.from({ length: 31 }, (_, i) => [i + 1, fa(i + 1)]), d)}
          ${sel("ماه", DB.months.map((n, i) => [i + 1, n]), m)}
          ${sel("سال", years.map((n) => [n, fa(n)]), y)}</div>`, true);
      }
      case "size2": case "size3": {
        const cur = Array.isArray(v) ? v : [];
        return wrap(`<div class="dims" role="group" aria-labelledby="${id}-l">${dimsOf(f).map((n, i) =>
          `${i ? '<i aria-hidden="true">×</i>' : ""}<label class="dim"><span>${esc(n)}</span><input class="inp" inputmode="decimal" autocomplete="off" value="${cur[i] || cur[i] === 0 ? dec(cur[i]) : ""}"></label>`).join("")}
          ${f.unit ? `<span class="dim-unit">${esc(f.unit)}</span>` : ""}</div>`, true);
      }
      case "file": {
        /* فایلی که هنوز به سرور نرفته فقط تا وقتی صفحه باز است در دسترس است */
        const list = (Array.isArray(v) ? v : []).filter((x) => !x.lid || DB.blobs.has(x.lid)), lim = limits();
        return `<div class="field${f.half ? "" : " full"}" data-fid="${esc(f.id)}" data-type="file" data-files="${esc(JSON.stringify(list))}">
          <span class="lbl" id="${id}-l">${esc(f.label)}${req}</span>
          <div class="filebox"><input type="file" id="${id}" multiple class="sr-only" aria-labelledby="${id}-l"${lim ? ` accept="${lim.types.map((t) => "." + t).join(",")}"` : ""}><label class="btn btn--line" for="${id}">${icon("upload")}انتخاب فایل</label><ul class="files">${filesHtml(list)}</ul></div>
          ${help}${lim ? `<small class="help">حجم هر فایل تا ${DB.size(lim.maxBytes)}</small>` : ""}<small class="err" hidden></small></div>`;
      }
      default: return wrap(`<input class="inp${f.type === "tel" || f.type === "email" ? " ltr" : ""}" id="${id}" type="${f.type === "email" ? "email" : "text"}"${f.type === "tel" ? ' inputmode="tel"' : ""}${ph} value="${esc(v)}" autocomplete="off">`);
    }
  }
  const fieldEl = (root, f) => $(`.field[data-fid="${CSS.escape(f.id)}"]`, root);
  function readField(root, f) {
    const el = fieldEl(root, f);
    if (!el) return undefined;
    switch (f.type) {
      case "number": { const s = en($("input", el).value).replace(/[,٬\s]/g, ""); return s === "" ? "" : (isNaN(+s) ? NaN : +s); }
      case "radio": { const c = $("input:checked", el); return c ? c.value : ""; }
      case "checks": return $$("input:checked", el).map((i) => i.value);
      case "check": return $("input", el).checked;
      case "date": { const [d, m, y] = $$("select", el).map((s) => s.value); return !d && !m && !y ? "" : (!d || !m || !y ? null : `${y}/${pad(m)}/${pad(d)}`); }
      case "file": return JSON.parse(el.dataset.files || "[]");
      case "size2": case "size3": {
        /* خالی: ""، ناقص یا نادرست: null، درست: آرایه‌ای از عددها */
        const raw = $$("input", el).map((i) => en(i.value).replace(/[,٬\s]/g, "").replace(/[٫\/]/g, "."));
        if (raw.every((x) => x === "")) return "";
        const nums = raw.map((x) => (x === "" || isNaN(+x) ? NaN : +x));
        return nums.every((n) => n > 0) ? nums : null;
      }
      case "tel": return en($(".inp", el).value).replace(/[\s-]/g, "");
      default: return $(".inp", el).value.trim();
    }
  }
  function fieldError(f, v) {
    if (f.type === "number" && Number.isNaN(v)) return "فقط عدد وارد کنید.";
    if (f.type === "date" && v === null) return "روز، ماه و سال را کامل انتخاب کنید.";
    if (isSize(f.type) && v === null) return "همه بُعدها را با عدد بزرگ‌تر از صفر وارد کنید.";
    const empty = v === "" || v === false || v == null || (Array.isArray(v) && !v.length);
    if (f.required && empty) return f.type === "check" ? "تأیید این گزینه الزامی است." : "پر کردن این مورد الزامی است.";
    if (f.type === "email" && v && !/^\S+@\S+\.\S+$/.test(v)) return "نشانی ایمیل درست نیست.";
    if (f.check && !empty) return f.check(v) || "";
    return "";
  }
  function setError(root, f, msg) {
    const el = fieldEl(root, f); if (!el) return;
    el.classList.toggle("bad", !!msg);
    const s = $(".err", el); s.textContent = msg || ""; s.hidden = !msg;
  }
  /* همه فیلدها را می‌خواند؛ اگر خطایی باشد null برمی‌گرداند و به اولین خطا می‌رود */
  function readForm(root, fields) {
    const values = {}; let first = null;
    fields.forEach((f) => {
      const v = readField(root, f), e = fieldError(f, v);
      values[f.id] = v; setError(root, f, e);
      if (e && !first) first = fieldEl(root, f);
    });
    if (!first) return values;
    first.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    const i = $("input:not(.sr-only),select,textarea", first); if (i) i.focus({ preventScroll: true });
    return null;
  }
  const fieldsHtml = (fields, vals = {}, ns = "f") => `<div class="fields">${fields.map((f) => fieldHtml(f, vals[f.id], ns)).join("")}</div>`;
  /* فایل‌های انتخاب‌شده در فیلدهای فایل را پیش از ثبت فرم به سرور می‌فرستد و در values جای
     هر کدام مشخصات فایل ذخیره‌شده را می‌گذارد. درصد پیشرفت روی دکمه دیده می‌شود.
     در حالت نمایشی چیزی فرستاده نمی‌شود. */
  async function sendFiles(root, fields, values, btn) {
    const jobs = fields.filter((f) => f.type === "file" && (values[f.id] || []).length);
    const todo = (l) => l.reduce((n, x) => n + (x.id ? 0 : x.size), 0), total = jobs.reduce((n, f) => n + todo(values[f.id]), 0);
    const label = btn ? btn.innerHTML : "";
    let base = 0;
    try {
      for (const f of jobs) {
        const r = await DB.act.uploadFiles(values[f.id], (n) => { if (btn && total) btn.textContent = `در حال بارگذاری فایل‌ها… ${fa(Math.min(99, Math.floor(((base + n) / total) * 100)))}٪`; });
        if (!r.ok) { setError(root, f, r.message); toast(r.message, "err"); return r; }
        base += todo(values[f.id]); values[f.id] = r.files;
        /* اگر ثبت فرم بعداً خطا بدهد، این فایل‌ها دوباره فرستاده نمی‌شوند */
        const el = fieldEl(root, f); if (el) setFiles(el, r.files);
      }
      return { ok: true };
    } finally { if (btn) btn.innerHTML = label; }
  }

  /* نمایش یک پاسخ ثبت‌شده */
  function answerText(a) {
    const v = a.value;
    if (a.type === "file") return fileList(v) || "—";
    if (isSize(a.type)) { const d = dimsOf(a); return Array.isArray(v) && v.length ? v.map((n, i) => `${esc(d[i] || "")} ${dec(n)}`).join(" × ") + (a.unit ? " " + esc(a.unit) : "") : "—"; }
    if (Array.isArray(v)) return v.length ? esc(v.join("، ")) : "—";
    if (typeof v === "boolean") return v ? "بله" : "خیر";
    if (v === "" || v == null) return "—";
    return a.type === "number" ? DB.num(v) : (a.type === "date" ? fa(v) : esc(v).replace(/\n/g, "<br>"));
  }

  /* ── تصویر: کوچک‌کردن عکس بارگذاری‌شده تا در حافظه مرورگر جا شود ── */
  const shrink = (file, max = 1100) => new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = () => rej(new Error("read"));
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => rej(new Error("image"));
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.naturalWidth || max, im.naturalHeight || max));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round((im.naturalWidth || max) * k)); c.height = Math.max(1, Math.round((im.naturalHeight || max) * k));
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL("image/webp", 0.84));
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
  /* کتابخانه تصاویر: همه عکس‌هایی که در سایت استفاده شده + بارگذاری عکس تازه */
  const pickImage = (title = "انتخاب تصویر") => new Promise((res) => {
    const d = DB.db, set = new Set();
    d.products.forEach((p) => p.images.forEach((i) => set.add(i)));
    d.samples.forEach((s) => set.add(s.img)); d.articles.forEach((a) => a.img && set.add(a.img));
    modal({
      title, wide: true, onClose: (v) => res(v || null),
      html: `<label class="btn btn--teal" for="pick-up">${icon("upload")}بارگذاری تصویر تازه</label><input type="file" id="pick-up" accept="image/*" class="sr-only">
        <p class="help" style="margin-block:10px">یا یکی از تصاویر موجود را انتخاب کنید. تصویر بارگذاری‌شده کوچک و ${DB.live ? "روی سرور" : "در همین مرورگر"} ذخیره می‌شود.</p>
        <div class="lib">${[...set].map((s) => `<button type="button" data-src="${esc(s)}"><img src="${esc(s)}" alt="" loading="lazy"></button>`).join("")}</div>`,
      ready: (el, close) => {
        on(el, "click", "[data-src]", (e, b) => close(b.dataset.src));
        $("#pick-up", el).addEventListener("change", async (e) => {
          const f = e.target.files[0], lbl = $('label[for="pick-up"]', el); if (!f || lbl.classList.contains("is-busy")) return;
          lbl.classList.add("is-busy");
          const r = await DB.act.uploadImage(f);
          lbl.classList.remove("is-busy"); e.target.value = "";
          if (r.ok) close(r.url); else toast(r.message, "err");
        });
      },
    });
  });

  /* ── تکه‌های مشترک صفحه‌ها ── */
  const statHtml = (s) => s.text ? s.text : `<span data-count="${s.n}" data-pre="${s.pre}" data-suf="${s.suf}">${s.pre}${fa(s.n)}${s.suf}</span>`;
  const faqHtml = (list, ns = "faq") => list.map((f, i) => `
    <div class="faq-item">
      <h3><button class="faq-q" type="button" aria-expanded="false" aria-controls="${ns}-${i}"><span>${esc(f.q)}</span><span class="faq-ic">${icon("plus")}</span></button></h3>
      <div class="faq-a" id="${ns}-${i}" role="region"><div><p>${esc(f.a)}</p></div></div>
    </div>`).join("");
  const badge = (st) => `<span class="badge badge--${st}">${esc(DB.status(st))}</span>`;
  const head = (o) => `<header class="ph${o.light ? " ph--light" : ""}">
      ${o.crumbs ? `<nav class="crumbs" aria-label="مسیر">${o.crumbs.map(([l, h]) => h ? `<a href="#${h}">${esc(l)}</a><i>/</i>` : `<span>${esc(l)}</span>`).join("")}</nav>` : ""}
      <div class="ph-row"><div><h1>${esc(o.title)}</h1>${o.lead ? `<p>${esc(o.lead)}</p>` : ""}</div>${o.side || ""}</div></header>`;
  /* تصویر محصول؛ اگر عکسی نداشته باشد کاشی رنگی با نام محصول */
  const pimg = (p, i = 0) => p.images[i] ? `<img src="${esc(p.images[i])}" alt="نمونه چاپ ${esc(p.name)}" loading="lazy">` : `<span class="noimg"><b class="disp">${esc(p.name)}</b></span>`;
  function priceText(p) {
    const pr = p.price || {};
    if (pr.mode === "fixed" && pr.from) return DB.money(pr.from);
    if (pr.mode === "range" && pr.from && pr.to) return `از ${DB.num(pr.from)} تا ${DB.money(pr.to)}`;
    if (pr.mode === "range" && pr.from) return `از ${DB.money(pr.from)}`;
    return "";
  }
  const productCard = (p) => `
    <a class="pc" href="#product-${esc(p.id)}">
      <figure>${pimg(p)}<span class="pc-go" aria-hidden="true">مشاهده و ثبت درخواست${icon("go")}</span></figure>
      <div class="pc-hd"><h3>${esc(p.name)}</h3><span class="pc-min">از ${DB.num(p.min)} عدد</span></div>
      <p>${esc(p.summary)}</p>${priceText(p) ? `<span class="pc-price">${priceText(p)}</span>` : ""}
    </a>`;
  const expertCard = (e) => `
    <div class="exp tile" data-reveal="scale">
      <span class="avatar">${esc((e.name || "؟").trim()[0])}</span>
      <div><h3>${esc(e.name)}</h3><b>${esc(e.role)}</b><p>${esc(e.scope)}</p></div>
      <div class="exp-act"><a class="btn btn--line" href="tel:${esc(e.phone)}">${icon("phone")}تماس</a><a class="btn btn--teal" href="https://wa.me/${esc(e.whatsapp)}" target="_blank" rel="noopener">${icon("chat")}واتساپ</a></div>
    </div>`;
  const empty = (title, text = "", cta = "") => `<div class="empty"><b>${esc(title)}</b>${esc(text)}${cta ? `<div style="margin-top:14px">${cta}</div>` : ""}</div>`;

  /* ── قاب سایت ── */
  const NAV = [
    { id: "home", label: "خانه", icon: "home" }, { id: "products", label: "محصولات", icon: "grid" },
    { id: "samples", label: "نمونه کارها", icon: "image" }, { id: "articles", label: "مقاله‌ها", icon: "book" },
    { id: "about", label: "درباره ما", icon: "info" }, { id: "contact", label: "تماس با ما", icon: "phone" },
  ];
  function shell() {
    const c = DB.db.settings.contact, u = DB.me(), acc = u ? "panel" : "login", b = S.brand;
    const first = u ? esc(u.first || "حساب من") : "";
    $("#side").innerHTML = `
      <a class="side-logo" href="#home" aria-label="${b.name}"><img src="${b.logo}" alt=""></a>
      <nav aria-label="منوی اصلی">${NAV.map((n) => `<a class="sn" href="#${n.id}" data-nav="${n.id}"><span>${icon(n.icon)}</span>${n.label}</a>`).join("")}
        ${DB.isStaff() ? `<a class="sn sn--adm" href="#admin" data-nav="admin"><span>${icon("cog")}</span>مدیریت</a>` : ""}</nav>
      <a class="side-user" href="#${acc}" data-nav="panel login"><span>${u ? `<b>${esc((u.first || "؟")[0])}</b>` : icon("user")}</span>${u ? first : "ورود"}</a>`;
    $("#topbar").innerHTML = `
      <a class="top-logo" href="#home"><img src="${b.logo}" alt=""><span>${b.name}</span></a>
      <label class="search"><span class="sr-only">جستجو در محصولات</span>
        <input type="search" id="q" placeholder="جستجو در محصولات؛ مثلاً کاتالوگ" autocomplete="off" value="${esc(A.query || "")}">${icon("search")}</label>
      <span class="top-sp"></span>
      <a class="top-tel" href="tel:${esc(c.tel)}" aria-label="تماس تلفنی">${icon("phone")}<b class="ltr">${esc(c.phone)}</b></a>
      ${DB.isStaff() ? `<a class="btn btn--line top-adm" href="#admin">${icon("cog")}<span>پنل مدیریت</span></a>` : ""}
      <a class="btn ${u ? "btn--ink" : "btn--teal"}" href="#${acc}">${icon("user")}<span>${u ? first : "ورود / ثبت‌نام"}</span></a>`;
    $("#tabbar").innerHTML = NAV.slice(0, 4).map((n) => `<a class="tb" href="#${n.id}" data-nav="${n.id}">${icon(n.icon)}${n.label.replace(" کارها", "‌ها")}</a>`).join("")
      + `<a class="tb" href="#${acc}" data-nav="panel login admin">${icon("user")}${u ? "حساب من" : "ورود"}</a>`;
    $("#footer").innerHTML = `
      <div class="ft-top">
        <div class="ft-brand"><img src="${b.logo}" alt=""><p><b>${b.name}</b>ارائه تمام خدمات طراحی و چاپ افست اختصاصی با قیمت مناسب، کیفیت تضمینی و تحویل سریع.</p></div>
        <nav aria-label="دسترسی سریع">${NAV.slice(1).map((n) => `<a href="#${n.id}">${n.label}</a>`).join("")}<a href="#faq">پرسش‌های رایج</a><a href="#${acc}">${u ? "پنل کاربری" : "ورود / ثبت‌نام"}</a></nav>
        <div class="ft-c"><a class="ltr" href="tel:${esc(c.tel)}">${esc(c.phone)}</a><span>${esc(c.address)}</span></div>
      </div>
      <div class="ft-bot"><span>© ۱۴۰۵ چاپخانه ${b.name}. تمامی حقوق محفوظ است.</span><span>${DB.live ? "طراحی و چاپ افست اختصاصی" : "نسخه نمایشی؛ داده‌ها فقط در همین مرورگر ذخیره می‌شوند."}</span></div>`;
    setNav();
  }
  function setNav() {
    const nav = (pages[A.cur.name] || {}).nav || "";
    $$("[data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav.split(" ").includes(nav)));
  }

  /* ── مسیریاب: نشانی‌ها فقط #نام یا #نام-شناسه هستند ── */
  const pages = {};
  const page = (name, o) => { pages[name] = o; };
  function parse() {
    let h = location.hash.slice(1);
    try { h = decodeURIComponent(h); } catch (e) { /* همان مقدار خام */ }
    if (!h) return ["home", ""];
    if (pages[h]) return [h, ""];
    let best = "";
    for (const n in pages) if (pages[n].param && h.startsWith(n + "-") && n.length > best.length) best = n;
    return best ? [best, h.slice(best.length + 1)] : ["404", h];
  }
  function go(hash, replace) {
    if (replace) { try { history.replaceState(null, "", "#" + hash); return render(); } catch (e) { /* در قاب محدود */ } }
    if (location.hash.slice(1) === hash) render(); else location.hash = hash;
  }
  /* هر صفحه می‌تواند load داشته باشد: در حالت زنده پیش از نمایش، داده‌اش را از سرور می‌آورد.
     render(false) همان صفحه را با داده‌های فعلی دوباره می‌کشد (پس از کاری که پاسخش داده تازه را آورده). */
  let turn = 0;
  const loading = (on) => document.documentElement.classList.toggle("loading", on);
  async function render(fresh) {
    const [name, param] = parse(), p = pages[name], mine = ++turn;
    loading(false);
    if (p.auth && !DB.me()) { A.returnTo = location.hash.slice(1); return go("login", true); }
    const denied = p.cap && !p.cap.some((c) => DB.can(c));
    let failed = null;
    if (DB.live && p.load && !denied && fresh !== false) {
      loading(true);
      const r = await p.load(param);
      if (mine !== turn) return; /* در این فاصله صفحه دیگری خواسته شده */
      loading(false);
      if (p.auth && !DB.me()) return; /* نشست تمام شده؛ صفحه ورود باز می‌شود */
      if (!r.ok) failed = r;
    }
    if (A.onLeave) { A.onLeave(); A.onLeave = null; }
    A.cur = { name, param }; A.onQuery = null;
    if (name !== "products") { A.query = ""; const q = $("#q"); if (q) q.value = ""; }
    $$(".modal").forEach((m) => m.remove());
    let out = failed ? head({ title: "اطلاعات این صفحه دریافت نشد", lead: failed.message || "کمی بعد دوباره تلاش کنید.", crumbs: [["خانه", "home"], ["خطا"]], side: `<button class="btn btn--sand" type="button" data-retry>${icon("refresh")}تلاش دوباره</button>` })
      : denied ? head({ title: "دسترسی ندارید", lead: "نقش کاربری شما اجازه دیدن این بخش را ندارد.", crumbs: [["خانه", "home"], ["دسترسی"]] })
      : p.render(param);
    if (out == null) return;
    if (typeof out === "string") out = { html: out };
    /* عنصر تازه برای هر صفحه، تا شنونده‌های صفحه قبلی باقی نمانند */
    const old = $("#view"), view = old.cloneNode(false);
    view.className = "view in"; view.innerHTML = out.html; old.replaceWith(view);
    document.title = (out.title || p.title ? (out.title || p.title) + " | " : "") + "چاپ آتیه | چاپ افست و تبلیغات";
    setNav();
    if (fresh !== false) scrollTo({ top: 0, behavior: "instant" });
    if (out.ready) out.ready(view);
    live(view);
  }

  /* ── رفتارهای زنده: ظاهرشدن هنگام اسکرول و شمارنده ── */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target; el.classList.add("is-in"); io.unobserve(el);
    setTimeout(() => { el.removeAttribute("data-reveal"); el.classList.remove("is-in"); }, 2200);
  }), { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
  const cio = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    if (reduced) return;
    const el = e.target, n = +el.dataset.count, pre = el.dataset.pre || "", suf = el.dataset.suf || "", t0 = performance.now();
    const tick = (t) => {
      const k = clamp((t - t0) / 1400);
      el.textContent = pre + fa(Math.round(n * (1 - Math.pow(1 - k, 3)))) + suf;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  function live(root = document) {
    $$("[data-reveal]", root).forEach((el) => io.observe(el));
    $$("[data-count]", root).forEach((el) => cio.observe(el));
  }

  function start() {
    document.documentElement.classList.add("js");
    DB.onFail = () => toast("حافظه مرورگر پر است؛ تغییر ذخیره نشد. چند تصویر بارگذاری‌شده را حذف کنید.", "err");
    shell();
    /* رفتارهای سراسری */
    on(document, "click", ".faq-q", (e, b) => {
      const item = b.closest(".faq-item"), open = !item.classList.contains("open");
      $$(".faq-item.open", item.parentNode).forEach((o) => { o.classList.remove("open"); $(".faq-q", o).setAttribute("aria-expanded", "false"); });
      if (open) { item.classList.add("open"); b.setAttribute("aria-expanded", "true"); }
    });
    const clear = (e) => { const f = e.target.closest && e.target.closest(".field.bad"); if (f) { f.classList.remove("bad"); $(".err", f).hidden = true; } };
    document.addEventListener("input", clear); document.addEventListener("change", clear);
    /* انتخاب فایل: در حالت نمایشی فقط نام و حجم نگه داشته می‌شود؛ در حالت زنده خود فایل تا
       لحظه ثبت فرم در DB.blobs می‌ماند و نوع و حجمش با محدودیت‌های سرور سنجیده می‌شود */
    document.addEventListener("change", (e) => {
      const inp = e.target; if (!inp.matches || !inp.matches('.filebox input[type="file"]')) return;
      const f = inp.closest(".field"), list = JSON.parse(f.dataset.files || "[]"), lim = limits(), bad = [];
      [...inp.files].forEach((x) => {
        if (!lim) return list.push({ name: x.name, size: x.size });
        const ext = (/\.([^.]+)$/.exec(x.name) || [])[1] || "";
        if (!lim.types.includes(ext.toLowerCase())) return bad.push(`نوع فایل «${x.name}» پذیرفته نمی‌شود.`);
        if (!x.size) return bad.push(`فایل «${x.name}» خالی است.`);
        if (x.size > lim.maxBytes) return bad.push(`حجم «${x.name}» بیشتر از ${DB.size(lim.maxBytes)} است.`);
        if (list.length >= lim.maxFilesPerField) return bad.push(`حداکثر ${fa(lim.maxFilesPerField)} فایل برای هر مورد پذیرفته می‌شود.`);
        const lid = DB.uid("l"); DB.blobs.set(lid, x); list.push({ lid, name: x.name, size: x.size });
      });
      setFiles(f, list); inp.value = "";
      [...new Set(bad)].slice(0, 3).forEach((m) => toast(m, "err"));
    });
    on(document, "click", "[data-rmfile]", (e, b) => {
      const f = b.closest(".field"), list = JSON.parse(f.dataset.files || "[]");
      const [x] = list.splice(+b.dataset.rmfile, 1); if (x && x.lid) DB.blobs.delete(x.lid);
      setFiles(f, list);
    });
    on(document, "click", "[data-retry]", () => render());
    document.addEventListener("input", (e) => {
      if (e.target.id !== "q") return;
      A.query = e.target.value.trim();
      if (A.cur.name !== "products") go("products"); else if (A.onQuery) A.onQuery();
    });
    document.addEventListener("submit", (e) => { if (!e.defaultPrevented) e.preventDefault(); }, false);
    const show = () => requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add("ready")));
    const boot = () => { addEventListener("hashchange", render); render(); show(); };
    if (!DB.live) return boot();
    /* حالت زنده: پیش از نمایش اولین صفحه، محتوای سایت و کاربر واردشده از سرور می‌آید */
    DB.onAuthLost = () => {
      shell(); toast("نشست شما تمام شده است؛ دوباره وارد شوید.", "err");
      if ((pages[A.cur.name] || {}).auth) { A.returnTo = location.hash.slice(1); go("login"); }
    };
    const open = async () => {
      loading(true);
      const r = await DB.boot();
      loading(false);
      if (r.ok) { shell(); return boot(); }
      $("#view").innerHTML = head({ title: "سایت باز نشد", lead: r.message || "کمی بعد دوباره تلاش کنید.", side: `<button class="btn btn--sand" type="button" id="boot-retry">${icon("refresh")}تلاش دوباره</button>` });
      $("#boot-retry").addEventListener("click", () => { $("#view").innerHTML = ""; open(); });
      show();
    };
    open();
  }

  const A = window.A = {
    S, DB, icon, fa, en, $, $$, esc, nl, on, clamp, reduced, pad,
    toast, modal, ask, run, shrink, pickImage,
    fieldHtml, fieldsHtml, readField, readForm, setError, answerText, fileList, fileName, sendFiles, isSize, dimsOf, SIZE,
    statHtml, faqHtml, badge, head, pimg, priceText, productCard, expertCard, empty,
    page, go, render, redraw: () => render(false), shell, live, start, api: DB.api,
    cur: { name: "home", param: "" }, query: "", returnTo: "", onQuery: null, onLeave: null,
  };
  page("404", { title: "صفحه پیدا نشد", render: () => head({ title: "این صفحه پیدا نشد", lead: "نشانی را بررسی کنید یا از منو به بخش دلخواه بروید.", crumbs: [["خانه", "home"], ["۴۰۴"]], side: `<a class="btn btn--sand" href="#home">بازگشت به خانه${icon("go", "ic--go")}</a>` }) });
})();
