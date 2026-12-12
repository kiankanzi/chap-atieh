/* چاپ آتیه — پنل مدیریت: داشبورد، درخواست‌ها، محصولات و فرم‌ساز، فیلترها، کاربران،
   مقاله‌ها، نمونه کارها و محتوای سایت. دسترسی هر بخش به نقش کاربر بستگی دارد. */
(function () {
  const { S, DB, icon, fa, en, $, $$, esc, on } = A;
  const ANY = ["requests", "requests.design", "products", "users", "articles", "content"];
  const TABS = [
    ["admin", "داشبورد", "home", null], ["admin-requests", "درخواست‌ها", "inbox", ["requests", "requests.design"]],
    ["admin-products", "محصولات", "grid", ["products"]], ["admin-filters", "فیلترها", "filter", ["filters"]],
    ["admin-users", "کاربران", "users", ["users"]], ["admin-articles", "مقاله‌ها", "book", ["articles"]],
    ["admin-samples", "نمونه کارها", "image", ["samples"]], ["admin-content", "محتوای سایت", "cog", ["content"]],
  ];
  const CAPS = { requests: "همه درخواست‌ها", "requests.design": "درخواست‌های طراحی و بازطراحی", products: "محصولات و فرم‌ها", filters: "فیلترها", users: "دیدن و ثبت کاربران", "users.edit": "تعیین نقش کاربران", articles: "مقاله‌ها", samples: "نمونه کارها", content: "محتوای سایت" };
  const allowed = (caps) => !caps || caps.some((c) => DB.can(c));
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const page = (name, o) => A.page(name, Object.assign({ auth: true, nav: "admin" }, o));
  /* صفحه‌هایی که محتوای سایت را ویرایش می‌کنند، در حالت زنده با تازه‌ترین محتوا باز می‌شوند */
  const site = () => DB.pull("site");
  const sorted = (l) => l.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const PAGE = 50;

  function frame(cur, title, body, side = "") {
    const u = DB.me();
    return `<header class="pn-hd pn-hd--adm"><span class="avatar avatar--lg">${icon("shield")}</span>
        <div><h1>${esc(title)}</h1><p>پنل مدیریت | ${esc(DB.role(u).label)}: ${esc(DB.name(u))}</p></div><div class="pn-act">${side}</div></header>
      <nav class="tabs" aria-label="بخش‌های مدیریت">${TABS.filter((t) => allowed(t[3])).map(([h, l, ic]) => `<a href="#${h}"${h === cur ? ' class="on" aria-current="page"' : ""}>${icon(ic)}${l}</a>`).join("")}
        <a class="tab-out" href="#panel">${icon("user")}پنل کاربری</a></nav>
      <div class="pn-body">${body}</div>`;
  }

  /* ── ویرایشگر عمومی: وضعیت را از ورودی‌ها (data-k) می‌خواند و با دکمه‌های
        data-act (add, del, up, down, pick, addimg) فهرست‌ها را تغییر می‌دهد ── */
  function editor(host, st, tpl, blanks = {}) {
    const get = (path) => path.split(".").reduce((o, k) => o[k], st);
    const set = (path, v) => { const ks = path.split("."), last = ks.pop(); ks.reduce((o, k) => o[k], st)[last] = v; };
    const draw = () => { host.innerHTML = tpl(st); };
    const sync = (e) => {
      const el = e.target, ds = el.dataset || {};
      if (ds.in) {
        const arr = get(ds.in), i = arr.indexOf(el.value);
        if (el.checked && i < 0) arr.push(el.value); if (!el.checked && i >= 0) arr.splice(i, 1);
      } else if (ds.k) {
        if (el.type === "radio" && !el.checked) return;
        let v = el.type === "checkbox" ? el.checked : el.value;
        if ("num" in ds) { const s = en(v).replace(/[,٬\s]/g, ""); v = s === "" || isNaN(+s) ? "" : +s; }
        if ("lines" in ds) v = v.split("\n").map((s) => s.trim()).filter(Boolean);
        set(ds.k, v);
        if (ds.echo) { const t = $(ds.echo, host); if (t) t.textContent = v || "بدون عنوان"; }
      } else return;
      if ("redraw" in ds && e.type === "change") draw();
    };
    host.addEventListener("input", sync); host.addEventListener("change", sync);
    on(host, "click", "[data-act]", async (e, b) => {
      const { act, path } = b.dataset, i = +b.dataset.i;
      if (!path) return;
      if (act === "pick" || act === "addimg") {
        const src = await A.pickImage(); if (!src) return;
        if (act === "pick") set(path, src); else get(path).push(src);
        return draw();
      }
      const arr = get(path);
      if (act === "add") { const v = (blanks[path] || blanks[path.replace(/\.\d+\./g, ".*.")])(b); if (v === undefined || v === "") return; arr.push(v); }
      else if (act === "del") arr.splice(i, 1);
      else if (act === "up") { if (!i) return; arr.splice(i - 1, 0, arr.splice(i, 1)[0]); }
      else if (act === "down") { if (i >= arr.length - 1) return; arr.splice(i + 1, 0, arr.splice(i, 1)[0]); }
      else return;
      draw();
    });
    draw();
    return { draw, get, set };
  }
  const tools = (path, i, n) => `<div class="row-t">
    <button type="button" class="iconbtn" data-act="up" data-path="${path}" data-i="${i}" aria-label="بالاتر"${i ? "" : " disabled"}>${icon("up")}</button>
    <button type="button" class="iconbtn" data-act="down" data-path="${path}" data-i="${i}" aria-label="پایین‌تر"${i < n - 1 ? "" : " disabled"}>${icon("down")}</button>
    <button type="button" class="iconbtn danger" data-act="del" data-path="${path}" data-i="${i}" aria-label="حذف">${icon("trash")}</button></div>`;
  const inp = (k, label, v, o = {}) => {
    const cls = `field${o.full ? " full" : ""}`, help = o.help ? `<small class="help">${o.help}</small>` : "", ph = o.ph ? ` placeholder="${esc(o.ph)}"` : "";
    return o.area
      ? `<label class="${cls}"><span class="lbl">${label}</span><textarea class="inp" rows="${o.rows || 3}" data-k="${k}"${o.lines ? " data-lines" : ""}${ph}>${esc(o.lines ? (v || []).join("\n") : v)}</textarea>${help}</label>`
      : `<label class="${cls}"><span class="lbl">${label}</span><input class="inp${o.ltr ? " ltr" : ""}" data-k="${k}"${o.num ? ' data-num inputmode="numeric"' : ""}${o.echo ? ` data-echo="${o.echo}"` : ""}${ph} value="${esc(o.num && (v || v === 0) ? fa(v) : v)}" autocomplete="off">${help}</label>`;
  };
  const sw = (k, label, v, redraw) => `<label class="sw"><input type="checkbox" data-k="${k}"${v ? " checked" : ""}${redraw ? " data-redraw" : ""}><i></i><span>${label}</span></label>`;
  const imgBtn = (path, src) => `<button type="button" class="imgpick" data-act="pick" data-path="${path}">${src ? `<img src="${esc(src)}" alt="">` : icon("image")}<span>${src ? "تغییر تصویر" : "انتخاب تصویر"}</span></button>`;
  function rows(path, items, cols, addLabel) {
    return `<div class="rows">${items.map((it, i) => `<div class="row"><div class="fields">${cols.map((c) =>
        c.type === "image" ? `<div class="field"><span class="lbl">${c.label}</span>${imgBtn(`${path}.${i}.${c.k}`, it[c.k])}</div>`
        : c.type === "sw" ? `<div class="field field--sw">${sw(`${path}.${i}.${c.k}`, c.label, it[c.k])}</div>`
        : inp(`${path}.${i}.${c.k}`, c.label, it[c.k], c)).join("")}</div>${tools(path, i, items.length)}</div>`).join("")}
      <button type="button" class="btn btn--line" data-act="add" data-path="${path}">${icon("plus")}${addLabel}</button></div>`;
  }
  const savebar = (back, extra = "", label = "ذخیره") => `<div class="savebar"><a class="btn btn--line" href="#${back}">انصراف</a>${extra}<button class="btn btn--teal" type="button" data-do="save">${icon("check")}${label}</button></div>`;
  /* یک کار را انجام می‌دهد؛ اگر شد پیام می‌دهد و به صفحه to می‌رود یا همین صفحه را تازه می‌کند */
  async function commit(btn, job, msg, to) {
    const r = await A.run(btn, job);
    if (!r) return null;
    if (!r.ok) { A.toast(r.message, "err"); return r; }
    A.shell(); A.toast(msg);
    if (to) A.go(typeof to === "function" ? to(r) : to); else A.redraw();
    return r;
  }
  const more = (shown, total) => (shown < total ? `<div class="more"><button class="btn btn--line" type="button" data-more>${icon("down")}نمایش بیشتر (${fa(total - shown)} مورد دیگر)</button></div>` : "");

  /* ════════ داشبورد ════════ */
  page("admin", {
    title: "پنل مدیریت", cap: ANY, load: () => DB.pull("summary"),
    render() {
      const d = DB.db, u = DB.me(), reqs = DB.scope(), sum = DB.summary(), n = (st) => sum.counts[st] || 0;
      const kpi = [];
      if (allowed(["requests", "requests.design"])) kpi.push(["در انتظار بررسی", n("pending"), "inbox", "admin-requests"], ["در حال بررسی", n("reviewing"), "eye", "admin-requests"], ["نیاز به بازطراحی", n("revision"), "brush", "admin-requests"], ["در حال چاپ", n("printing"), "reg", "admin-requests"]);
      if (DB.can("users")) kpi.push(["مشتریان", sum.customers, "users", "admin-users"]);
      if (DB.can("products")) kpi.push(["محصولات فعال", d.products.filter((p) => p.active).length, "grid", "admin-products"]);
      if (DB.can("articles")) kpi.push(["مقاله‌های منتشرشده", d.articles.filter((a) => a.published).length, "book", "admin-articles"]);
      if (DB.can("samples")) kpi.push(["نمونه کارها", d.samples.length, "image", "admin-samples"]);
      const max = Math.max(1, ...S.statuses.map((s) => n(s.id)));
      return frame("admin", "داشبورد", `
        <div class="kpis">${kpi.map(([l, v, ic, h], i) => `<a class="kpi tile" href="#${h}" data-reveal="scale" style="--d:${i * 50}ms"><span>${icon(ic)}</span><b class="disp" data-count="${v}">${fa(v)}</b><small>${l}</small></a>`).join("")}</div>
        <div class="cols">
          ${reqs.length || allowed(["requests", "requests.design"]) ? `<section><div class="mini-hd"><h2>${DB.can("requests") ? "آخرین درخواست‌ها" : "درخواست‌های طراحی"}</h2><a class="textlink" href="#admin-requests">همه${icon("go")}</a></div>
            ${sorted(reqs).slice(0, 4).map((r) => A.reqCard(r, "admin-request-")).join("") || A.empty("درخواستی در صف نیست")}</section>
          <section><div class="mini-hd"><h2>درخواست‌ها بر اساس وضعیت</h2></div>
            <div class="tile box bars">${S.statuses.map((s) => `<div><span>${s.label}</span><i><b class="bar--${s.id}" style="width:${(n(s.id) / max) * 100}%"></b></i><em>${fa(n(s.id))}</em></div>`).join("")}</div></section>` : ""}
          <section class="${reqs.length || allowed(["requests", "requests.design"]) ? "span2" : "span2"}"><div class="mini-hd"><h2>نقش‌ها و دسترسی‌ها</h2><small class="help">نقش شما: ${esc(DB.role(u).label)}</small></div>
            <div class="tile box roles">${S.roles.map((r) => `<div${r.id === u.role ? ' class="me"' : ""}><b>${r.label}</b><span>${r.caps.map((c) => CAPS[c]).join("، ") || "فقط پنل کاربری"}</span></div>`).join("")}</div></section>
        </div>`);
    },
  });

  /* ════════ درخواست‌ها ════════ */
  page("admin-requests", {
    title: "درخواست‌ها", cap: ["requests", "requests.design"],
    render() {
      let st = "", q = "", rows = [], total = 0, turn = 0, timer = 0;
      return {
        html: frame("admin-requests", "درخواست‌ها", `
          <label class="search search--in"><span class="sr-only">جستجو در درخواست‌ها</span><input type="search" id="rq-q" placeholder="جستجو: کد پیگیری، نام مشتری، موبایل یا محصول" autocomplete="off">${icon("search")}</label>
          <div class="chips" id="st-chips" role="group" aria-label="وضعیت"></div>
          <div id="rq-tbl" aria-live="polite"><p class="wait">در حال دریافت…</p></div>`),
        ready(view) {
          const box = $("#rq-tbl", view);
          A.onLeave = () => clearTimeout(timer);
          function chips(counts) {
            const all = S.statuses.reduce((n, s) => n + (counts[s.id] || 0), 0);
            $("#st-chips", view).innerHTML = `<button class="chipbtn" type="button" data-st="" aria-pressed="${!st}">همه (${fa(all)})</button>`
              + S.statuses.map((s) => `<button class="chipbtn" type="button" data-st="${s.id}" aria-pressed="${st === s.id}">${s.label} (${fa(counts[s.id] || 0)})</button>`).join("");
          }
          function draw() {
            box.innerHTML = rows.length ? `<div class="tbl-wrap tile"><table class="tbl tbl--click"><thead><tr><th>کد</th><th>محصول</th><th>مشتری</th><th>ثبت</th><th>وضعیت</th><th>پیش‌فاکتور</th></tr></thead><tbody>
              ${rows.map((r) => { const u = DB.user(r.userId); return `<tr data-go="admin-request-${esc(r.id)}">
                <td data-l="کد"><a class="code ltr" href="#admin-request-${esc(r.id)}">${esc(r.code)}</a></td>
                <td data-l="محصول">${esc(r.productName)}${r.design.wanted ? `<span class="tagc tagc--sm">${icon("brush")}طراحی</span>` : ""}</td>
                <td data-l="مشتری">${esc(DB.name(u))}<small class="ltr">${u ? fa(u.phone) : ""}</small></td>
                <td data-l="ثبت">${DB.jdate(r.createdAt)}</td><td data-l="وضعیت">${A.badge(r.status)}</td>
                <td data-l="پیش‌فاکتور">${r.quote ? DB.money(r.quote.amount) : "—"}</td></tr>`; }).join("")}
              </tbody></table></div>${more(rows.length, total)}` : A.empty("درخواستی با این مشخصات پیدا نشد");
          }
          /* فهرست از سرور (یا در حالت نمایشی از مرورگر) خواسته می‌شود؛ add یعنی ادامه همان فهرست */
          async function query(add) {
            const mine = ++turn, r = await DB.list.requests({ status: st, q, offset: add ? rows.length : 0, limit: PAGE });
            if (mine !== turn || !view.isConnected) return;
            if (!r.ok) { if (!add) box.innerHTML = A.empty("فهرست درخواست‌ها دریافت نشد", r.message, `<button class="btn btn--teal" type="button" data-again>تلاش دوباره</button>`); else A.toast(r.message, "err"); return; }
            rows = add ? rows.concat(r.requests) : r.requests; total = r.total;
            chips(r.counts); draw();
          }
          on(view, "click", "#st-chips .chipbtn", (e, b) => { st = b.dataset.st; $$("#st-chips .chipbtn", view).forEach((x) => x.setAttribute("aria-pressed", x === b)); query(); });
          $("#rq-q", view).addEventListener("input", (e) => { q = e.target.value.trim(); clearTimeout(timer); timer = setTimeout(query, DB.live ? 350 : 0); });
          on(view, "click", "tr[data-go]", (e, tr) => { if (!e.target.closest("a")) A.go(tr.dataset.go); });
          on(view, "click", "[data-more]", (e, b) => { b.disabled = true; query(true); });
          on(view, "click", "[data-again]", () => query());
          query();
        },
      };
    },
  });

  const F = {
    status: [{ id: "st", type: "select", label: "وضعیت تازه", required: true, options: S.statuses.map((s) => [s.id, s.label]) }, { id: "stn", type: "textarea", label: "توضیح برای مشتری (اختیاری)", rows: 2 }],
    quote: [{ id: "amount", type: "number", label: "مبلغ (تومان)", required: true, half: true }, { id: "days", type: "number", label: "تحویل (روز کاری)", half: true }, { id: "qn", type: "textarea", label: "توضیح (اختیاری)", rows: 2 }],
    rev: [{ id: "rev", type: "textarea", label: "چه چیزی باید اصلاح شود؟", required: true, rows: 3, placeholder: "مثلاً: حاشیه برش ندارد یا رزولوشن تصاویر پایین است." }],
    note: [{ id: "note", type: "textarea", label: "یادداشت برای مشتری", required: true, rows: 3 }],
  };
  page("admin-request", {
    param: true, cap: ["requests", "requests.design"], load: (id) => DB.pull("request", id),
    render(id) {
      const r = DB.request(id), full = DB.can("requests");
      if (!r || !DB.scope().includes(r)) return frame("admin-requests", "درخواست‌ها", A.empty("این درخواست پیدا نشد یا در دسترس نقش شما نیست", "", `<a class="btn btn--teal" href="#admin-requests">بازگشت به درخواست‌ها</a>`));
      const u = DB.user(r.userId), closed = r.status === "cancelled" || r.status === "delivered";
      const form = (k, title, ic, btn, vals = {}) => `<form class="tile box act" data-f="${k}" novalidate><h3>${icon(ic)}${title}</h3>${A.fieldsHtml(F[k], vals, k)}<button class="btn btn--teal" type="submit">${btn}</button></form>`;
      return {
        title: "درخواست " + r.code,
        html: frame("admin-requests", "درخواست " + r.code, `
          <nav class="crumbs crumbs--page" aria-label="مسیر"><a href="#admin-requests">درخواست‌ها</a><i>/</i><span class="ltr">${esc(r.code)}</span></nav>
          <div class="rd-hd"><div><h2>${esc(r.productName)}</h2><p>ثبت در ${DB.jtime(r.createdAt)} | آخرین تغییر ${DB.ago(r.updatedAt)}</p></div>${A.badge(r.status)}</div>
          ${A.stepper(r)}
          <div class="rd">
            <div class="rd-main">
              ${A.quoteCard(r)}
              <section class="tile box"><h3>پاسخ‌های فرم درخواست</h3>${A.answers(r)}</section>
              <section class="tile box"><h3>تاریخچه و یادداشت‌ها</h3>${A.timeline(r)}</section>
            </div>
            <aside class="rd-side">
              <section class="tile box cust"><h3>${icon("user")}مشتری</h3><p><b>${esc(DB.name(u))}</b></p>
                ${u ? `<p class="ltr">${fa(u.phone)}</p>${u.company ? `<p>${esc(u.company)}</p>` : ""}${DB.can("users") ? `<a class="textlink" href="#admin-user-${esc(u.id)}">مشخصات و سابقه مشتری${icon("go")}</a>` : ""}` : ""}</section>
              ${full ? form("status", "تغییر وضعیت", "refresh", "ثبت وضعیت", { st: r.status }) : ""}
              ${full ? form("quote", r.quote ? "ویرایش پیش‌فاکتور" : "ثبت پیش‌فاکتور", "money", "ثبت پیش‌فاکتور", r.quote ? { amount: r.quote.amount, days: r.quote.days, qn: r.quote.note } : {}) : ""}
              ${closed ? "" : form("rev", "ارسال برای بازطراحی", "brush", "ارسال برای مشتری")}
              ${form("note", "یادداشت کارشناس", "chat", "ثبت یادداشت")}
            </aside>
          </div>`),
        ready(view) {
          on(view, "submit", "form[data-f]", (e, f) => {
            e.preventDefault();
            const k = f.dataset.f, v = A.readForm(f, F[k]); if (!v) return;
            let job;
            if (k === "status") {
              if (v.st === r.status && !v.stn) return A.toast("وضعیت تغییری نکرده است.", "err");
              if (v.st === "revision" && !v.stn) return A.setError(f, F.status[1], "برای بازطراحی بنویسید چه چیزی باید اصلاح شود.");
              job = () => DB.act.setStatus({ id: r.id, status: v.st, text: v.stn });
            } else if (k === "quote") {
              if (!(v.amount > 0)) return A.setError(f, F.quote[0], "مبلغ را به تومان وارد کنید.");
              job = () => DB.act.setQuote({ id: r.id, amount: v.amount, days: v.days || "", note: v.qn });
            } else if (k === "rev") job = () => DB.act.askRevision({ id: r.id, text: v.rev });
            else job = () => DB.act.addNote({ id: r.id, text: v.note });
            commit($("button[type=submit]", f), job, "ثبت شد و به مشتری اعلان داده شد.");
          });
        },
      };
    },
  });

  /* ════════ محصولات ════════ */
  const PRICE = { none: "بدون قیمت", fixed: "قیمت ثابت", range: "بازه قیمت" };
  page("admin-products", {
    title: "محصولات", cap: ["products"], load: site,
    render() {
      const d = DB.db, feat = d.settings.featuredProducts, g0 = d.filters[0];
      return {
        html: frame("admin-products", "محصولات", `<div class="tbl-wrap tile"><table class="tbl"><thead><tr><th>محصول</th><th>${g0 ? esc(g0.name) : "دسته"}</th><th>قیمت</th><th>فرم</th><th>صفحه اصلی</th><th>نمایش</th><th></th></tr></thead><tbody>
          ${d.products.map((p) => `<tr${p.active ? "" : ' class="off"'}>
            <td data-l="محصول"><a class="pcell" href="#admin-product-${esc(p.id)}"><span class="thumb">${A.pimg(p)}</span><b>${esc(p.name)}</b></a></td>
            <td data-l="${g0 ? esc(g0.name) : "دسته"}">${g0 ? esc(g0.options.filter((o) => (p.filters[g0.id] || []).includes(o.id)).map((o) => o.label).join("، ")) || "—" : "—"}</td>
            <td data-l="قیمت">${A.priceText(p) || PRICE.none}</td><td data-l="فرم">${fa(p.form.length)} فیلد</td>
            <td data-l="صفحه اصلی"><label class="sw sw--bare"><input type="checkbox" data-feat="${esc(p.id)}"${feat.includes(p.id) ? " checked" : ""} aria-label="نمایش ${esc(p.name)} در صفحه اصلی"><i></i></label></td>
            <td data-l="نمایش"><label class="sw sw--bare"><input type="checkbox" data-active="${esc(p.id)}"${p.active ? " checked" : ""} aria-label="نمایش ${esc(p.name)} در سایت"><i></i></label></td>
            <td class="tbl-act"><a class="iconbtn" href="#product-${esc(p.id)}" aria-label="دیدن در سایت">${icon("eye")}</a><a class="iconbtn" href="#admin-product-${esc(p.id)}" aria-label="ویرایش">${icon("edit")}</a></td></tr>`).join("")}
          </tbody></table></div>`, `<a class="btn btn--sand" href="#admin-product-new">${icon("plus")}محصول جدید</a>`),
        ready(view) {
          view.addEventListener("change", async (e) => {
            const t = e.target, id = t.dataset.active || t.dataset.feat; if (!id) return;
            const r = await A.run(t, () => DB.act.flagProduct(t.dataset.active ? { id, active: t.checked } : { id, featured: t.checked }));
            if (!r) return;
            if (!r.ok) { t.checked = !t.checked; return A.toast(r.message, "err"); }
            if (t.dataset.active) t.closest("tr").classList.toggle("off", !t.checked);
            A.toast("ذخیره شد.");
          });
        },
      };
    },
  });

  const TYPE = {}; S.fieldTypes.forEach((t) => { TYPE[t.id] = t.label; });
  const hasOpts = (t) => ["select", "radio", "checks"].includes(t), hasPh = (t) => ["text", "textarea", "number"].includes(t);
  const ORD = ["اول", "دوم", "سوم"];
  /* فیلد سایز همیشه به تعداد درست نام بُعد و یک واحد دارد */
  function fixSize(f) {
    if (!A.isSize(f.type)) return f;
    f.dims = A.SIZE[f.type].map((n, i) => (f.dims && f.dims[i] != null ? f.dims[i] : n));
    if (f.unit == null) f.unit = "سانتی‌متر";
    return f;
  }
  const newField = (type) => fixSize({ id: DB.uid("f"), type, label: "", required: false, half: !["textarea", "checks", "file", "check", "size3"].includes(type), help: "", placeholder: "", options: hasOpts(type) ? ["گزینه ۱", "گزینه ۲"] : [] });
  function productTpl(st) {
    const p = st.p, d = DB.db, mode = p.price.mode;
    p.form.forEach(fixSize);
    return `
      <section class="tile box"><h3>اطلاعات پایه</h3><div class="fields">
        ${inp("p.name", "نام محصول", p.name)}${inp("p.min", "حداقل سفارش (عدد)", p.min, { num: true })}
        ${inp("p.summary", "توضیح کوتاه (روی کارت و بالای صفحه محصول)", p.summary, { full: true })}
        ${inp("p.about", "درباره محصول", p.about, { area: true, full: true, rows: 5, help: "هر خط یک بند جدا می‌شود." })}</div></section>
      <section class="tile box"><h3>تصاویر</h3><p class="help">تصویر اول روی کارت محصول دیده می‌شود. بدون تصویر، کاشی رنگی با نام محصول نشان داده می‌شود.</p>
        <div class="imgs">${p.images.map((s, i) => `<figure><img src="${esc(s)}" alt="">${tools("p.images", i, p.images.length)}</figure>`).join("")}
          <button type="button" class="imgadd" data-act="addimg" data-path="p.images">${icon("plus")}افزودن تصویر</button></div></section>
      <section class="tile box"><h3>مشخصات فنی</h3>${rows("p.specs", p.specs, [{ k: "k", label: "عنوان", ph: "مثلاً جنس کاغذ" }, { k: "v", label: "مقدار" }], "افزودن مشخصه")}</section>
      <section class="tile box"><h3>فیلترها</h3><p class="help">این محصول با کدام گزینه‌ها در صفحه محصولات پیدا شود؟ <a class="textlink" href="#admin-filters">مدیریت فیلترها</a></p>
        ${d.filters.map((g) => `<div class="field full"><span class="lbl">${esc(g.name)}</span><div class="opts">${g.options.map((o) => `<label class="opt"><input type="checkbox" data-in="p.filters.${g.id}" value="${esc(o.id)}"${p.filters[g.id].includes(o.id) ? " checked" : ""}><span>${esc(o.label)}</span></label>`).join("")}</div></div>`).join("")}</section>
      <section class="tile box"><h3>قیمت</h3>
        <div class="opts">${Object.keys(PRICE).map((m) => `<label class="opt"><input type="radio" name="pmode" data-k="p.price.mode" data-redraw value="${m}"${mode === m ? " checked" : ""}><span>${PRICE[m]}</span></label>`).join("")}</div>
        ${mode === "none" ? `<p class="help" style="margin-top:10px">قیمتی نمایش داده نمی‌شود؛ مشتری فقط «ثبت درخواست» می‌کند و مبلغ را بعداً در پیش‌فاکتور می‌بیند.</p>`
          : `<div class="fields" style="margin-top:14px">${inp("p.price.from", mode === "range" ? "از (تومان)" : "قیمت (تومان)", p.price.from, { num: true })}${mode === "range" ? inp("p.price.to", "تا (تومان)", p.price.to, { num: true }) : ""}
              ${inp("p.price.note", "توضیح کنار قیمت", p.price.note, { full: true, ph: "مثلاً: برای ۱۰۰۰ عدد، بسته به جنس کاغذ" })}</div>`}</section>
      <section class="tile box"><h3>تابلوی اعلان پیش از فرم</h3>${sw("p.notice.on", "نمایش تابلوی اعلان بالای فرم درخواست", p.notice.on, true)}
        ${p.notice.on ? `<div class="fields" style="margin-top:14px">${inp("p.notice.title", "عنوان", p.notice.title, { full: true })}${inp("p.notice.text", "متن اعلان", p.notice.text, { area: true, full: true })}</div>` : ""}</section>
      <section class="tile box"><h3>طراحی و بازطراحی</h3>${sw("p.design.on", "نمایش گزینه «نیاز به طراحی یا بازطراحی دارم» در فرم", p.design.on)}</section>
      <section class="tile box"><h3>فرم درخواست</h3><p class="help">فیلدهایی که مشتری برای این محصول پر می‌کند. ترتیب، نوع، گزینه‌ها و الزامی‌بودن هر فیلد را آزادانه تغییر دهید.</p>
        <div class="fbs">${p.form.map((f, i) => `<div class="fb"><div class="fb-hd"><span class="fb-n">${fa(i + 1)}</span><b id="fb-t-${i}">${esc(f.label || "بدون عنوان")}</b><span class="tagc tagc--sm">${TYPE[f.type]}</span>${tools("p.form", i, p.form.length)}</div>
          <div class="fields">
            ${inp(`p.form.${i}.label`, "عنوان فیلد", f.label, { echo: `#fb-t-${i}` })}
            <label class="field"><span class="lbl">نوع فیلد</span><select class="inp" data-k="p.form.${i}.type" data-redraw>${S.fieldTypes.map((t) => `<option value="${t.id}"${t.id === f.type ? " selected" : ""}>${t.label}</option>`).join("")}</select></label>
            ${hasOpts(f.type) ? inp(`p.form.${i}.options`, "گزینه‌ها", f.options, { area: true, lines: true, full: true, rows: 4, help: "هر گزینه در یک خط" }) : ""}
            ${A.isSize(f.type) ? `<div class="field full fb-dims"><span class="lbl">نام بُعدها و واحد</span><p class="help">مشتری برای هر بُعد یک عدد وارد می‌کند. نام هر بُعد را به دلخواه تغییر دهید؛ مثلاً «عرض»، «ارتفاع» یا «عمق کف».</p>
              <div class="fields fields--dims">${f.dims.map((n, j) => inp(`p.form.${i}.dims.${j}`, `نام بُعد ${ORD[j]}`, n, { ph: A.SIZE[f.type][j] })).join("")}${inp(`p.form.${i}.unit`, "واحد اندازه", f.unit, { ph: "مثلاً سانتی‌متر" })}</div></div>` : ""}
            ${hasPh(f.type) ? inp(`p.form.${i}.placeholder`, "متن نمونه داخل فیلد", f.placeholder) : ""}
            ${inp(`p.form.${i}.help`, "راهنمای زیر فیلد", f.help)}
            <div class="field field--sw full">${sw(`p.form.${i}.required`, "الزامی", f.required)}${sw(`p.form.${i}.half`, "نیم‌عرض (دو فیلد کنار هم)", f.half)}</div>
          </div></div>`).join("") || `<p class="help">هنوز فیلدی ندارد؛ مشتری فقط دکمه «ثبت درخواست» را می‌بیند.</p>`}</div>
        <div class="fb-add"><b>افزودن فیلد</b><div class="chips">${S.fieldTypes.map((t) => `<button type="button" class="chipbtn" data-act="add" data-path="p.form" data-type="${t.id}">${icon("plus")}${t.label}</button>`).join("")}</div></div>
        <button type="button" class="btn btn--line" data-do="preview">${icon("eye")}پیش‌نمایش فرم</button></section>
      <section class="tile box"><h3>نمایش</h3><div class="field--sw">${sw("p.active", "نمایش در سایت", p.active)}${sw("featured", "نمایش در «پرفروش‌ترین‌ها»ی صفحه اصلی", st.featured)}</div></section>`;
  }
  page("admin-product", {
    param: true, cap: ["products"], load: site,
    render(id) {
      const d = DB.db, isNew = id === "new", src = isNew ? null : DB.product(id);
      if (!isNew && !src) return frame("admin-products", "محصولات", A.empty("این محصول پیدا نشد", "", `<a class="btn btn--teal" href="#admin-products">بازگشت به محصولات</a>`));
      const p = src ? clone(src) : {
        id: "", name: "", summary: "", about: "", images: [], min: 500, specs: [], filters: {}, price: { mode: "none", from: "", to: "", note: "" },
        notice: { on: false, title: "", text: "" }, design: { on: true }, active: true,
        form: [Object.assign(newField("number"), { label: "تیراژ (تعداد)", required: true }), Object.assign(newField("file"), { label: "فایل طرح" }), Object.assign(newField("textarea"), { label: "توضیحات" })],
      };
      d.filters.forEach((g) => { p.filters[g.id] = p.filters[g.id] || []; });
      const st = { p, featured: !isNew && d.settings.featuredProducts.includes(p.id) };
      return {
        title: isNew ? "محصول جدید" : "ویرایش " + p.name,
        html: frame("admin-products", isNew ? "محصول جدید" : "ویرایش " + p.name, `
          <nav class="crumbs crumbs--page" aria-label="مسیر"><a href="#admin-products">محصولات</a><i>/</i><span>${isNew ? "محصول جدید" : esc(p.name)}</span></nav>
          <div class="ed" id="ed"></div>
          ${savebar("admin-products", isNew ? "" : `<button class="btn btn--line danger" type="button" data-do="delete">${icon("trash")}حذف محصول</button>`, "ذخیره محصول")}`,
          isNew ? "" : `<a class="btn btn--ghost-light" href="#product-${esc(p.id)}">${icon("eye")}دیدن در سایت</a>`),
        ready(view) {
          editor($("#ed", view), st, productTpl, { "p.specs": () => ({ k: "", v: "" }), "p.form": (b) => newField(b.dataset.type) });
          on(view, "click", "[data-do]", async (e, b) => {
            const act = b.dataset.do;
            if (act === "preview") return A.modal({ title: "پیش‌نمایش فرم " + (p.name || "محصول"), wide: true, html: `${p.notice.on ? `<div class="notice">${icon("info")}<span><b>${esc(p.notice.title)}</b>${esc(p.notice.text)}</span></div>` : ""}${A.fieldsHtml(p.form, {}, "pv") }
              ${p.design.on ? `<div class="design"><label class="chk chk--big"><input type="checkbox"><span>نیاز به طراحی یا بازطراحی دارم</span></label></div>` : ""}<div class="req-submit"><button class="btn btn--teal btn--lg" type="button" data-close>${icon("check")}ثبت درخواست</button></div>` });
            if (act === "delete") {
              if (!(await A.ask(`محصول «${src.name}» حذف شود؟ درخواست‌های ثبت‌شده آن باقی می‌مانند.`, "حذف محصول", true))) return;
              return commit(b, () => DB.act.deleteProduct({ id: src.id }), "محصول حذف شد.", "admin-products");
            }
            if (act !== "save") return;
            p.name = p.name.trim();
            if (!p.name) return A.toast("نام محصول را وارد کنید.", "err");
            const bad = p.form.findIndex((f) => !f.label.trim() || (hasOpts(f.type) && !f.options.length));
            if (bad >= 0) return A.toast(`فیلد شماره ${fa(bad + 1)} فرم عنوان یا گزینه ندارد.`, "err");
            if (p.price.mode !== "none" && !(p.price.from > 0)) return A.toast("مبلغ قیمت را وارد کنید یا «بدون قیمت» را انتخاب کنید.", "err");
            if (p.price.mode === "range" && p.price.to && p.price.to < p.price.from) return A.toast("در بازه قیمت، «تا» باید بیشتر از «از» باشد.", "err");
            p.min = +p.min > 0 ? +p.min : 1;
            p.specs = p.specs.filter((s) => s.k.trim() && s.v.trim());
            p.form.forEach((f) => {
              if (!hasOpts(f.type)) f.options = [];
              if (A.isSize(f.type)) { f.dims = A.dimsOf(f); f.unit = (f.unit || "").trim(); } else { delete f.dims; delete f.unit; }
            });
            commit(b, () => DB.act.saveProduct({ product: clone(p), featured: st.featured }), "محصول ذخیره شد.", "admin-products");
          });
        },
      };
    },
  });

  /* ════════ فیلترها ════════ */
  page("admin-filters", {
    title: "فیلترها", cap: ["filters"], load: site,
    render() {
      const d = DB.db, st = { filters: clone(d.filters) };
      const tpl = (s) => `<p class="help">گروه‌ها و گزینه‌هایی که مشتری در صفحه محصولات با آن‌ها فیلتر می‌کند. گروه اول «دسته‌بندی» است: بالای صفحه محصولات با کاشی‌های بزرگ و در صفحه اصلی هم نمایش داده می‌شود. توضیح هر گزینه در پایین صفحه محصولات می‌آید.</p>
        ${s.filters.map((g, i) => `<section class="tile box"><div class="fb-hd"><span class="fb-n">${fa(i + 1)}</span><b id="fg-t-${i}">${esc(g.name || "بدون عنوان")}</b>${tools("filters", i, s.filters.length)}</div>
          <div class="fields">${inp(`filters.${i}.name`, "نام گروه فیلتر", g.name, { echo: `#fg-t-${i}`, full: true })}</div>
          <span class="lbl" style="display:block;margin:14px 0 8px">گزینه‌ها</span>${rows(`filters.${i}.options`, g.options, [{ k: "label", label: "عنوان گزینه", full: true }, { k: "desc", label: "توضیح (پایین صفحه محصولات)", area: true, full: true, rows: 2 }], "افزودن گزینه")}</section>`).join("")}
        <button type="button" class="btn btn--line" data-act="add" data-path="filters">${icon("plus")}افزودن گروه فیلتر</button>`;
      return {
        html: frame("admin-filters", "فیلترهای محصولات", `<div class="ed" id="ed"></div>${savebar("admin", "", "ذخیره فیلترها")}`),
        ready(view) {
          editor($("#ed", view), st, tpl, { filters: () => ({ id: DB.uid("g"), name: "", options: [] }), "filters.*.options": () => ({ id: DB.uid("o"), label: "", desc: "" }) });
          on(view, "click", '[data-do="save"]', (e, b) => {
            st.filters.forEach((g) => { g.name = g.name.trim(); g.options = g.options.filter((o) => (o.label = o.label.trim())); g.options.forEach((o) => { o.desc = (o.desc || "").trim(); }); });
            if (st.filters.some((g) => !g.name)) return A.toast("برای همه گروه‌ها نام بنویسید یا گروه خالی را حذف کنید.", "err");
            commit(b, () => DB.act.saveFilters({ filters: st.filters }), "فیلترها ذخیره شد.");
          });
        },
      };
    },
  });

  /* ════════ کاربران ════════ */
  const roleOpts = () => S.roles.map((r) => [r.id, r.label]);
  page("admin-users", {
    title: "کاربران", cap: ["users"],
    render() {
      let q = "", role = "", rows = [], total = 0, turn = 0, timer = 0;
      const newFields = [A.phoneField, { id: "first", type: "text", label: "نام", required: true, half: true }, { id: "last", type: "text", label: "نام خانوادگی", required: true, half: true }]
        .concat(DB.can("users.edit") ? [{ id: "role", type: "select", label: "نقش", required: true, options: roleOpts() }] : []);
      return {
        html: frame("admin-users", "کاربران", `
          <label class="search search--in"><span class="sr-only">جستجو در کاربران</span><input type="search" id="u-q" placeholder="جستجو: نام، موبایل یا شرکت" autocomplete="off">${icon("search")}</label>
          <div class="chips" id="u-chips" role="group" aria-label="نقش"></div>
          <div id="u-tbl" aria-live="polite"><p class="wait">در حال دریافت…</p></div>`, `<button class="btn btn--sand" type="button" id="u-new">${icon("plus")}کاربر جدید</button>`),
        ready(view) {
          const box = $("#u-tbl", view);
          A.onLeave = () => clearTimeout(timer);
          function chips(counts) {
            const all = S.roles.reduce((n, r) => n + (counts[r.id] || 0), 0);
            $("#u-chips", view).innerHTML = `<button class="chipbtn" type="button" data-r="" aria-pressed="${!role}">همه (${fa(all)})</button>`
              + S.roles.map((r) => `<button class="chipbtn" type="button" data-r="${r.id}" aria-pressed="${role === r.id}">${r.label} (${fa(counts[r.id] || 0)})</button>`).join("");
          }
          function draw() {
            box.innerHTML = rows.length ? `<div class="tbl-wrap tile"><table class="tbl tbl--click"><thead><tr><th>نام</th><th>موبایل</th><th>نقش</th><th>عضویت</th><th>درخواست‌ها</th></tr></thead><tbody>
              ${rows.map((u) => `<tr data-go="admin-user-${esc(u.id)}"><td data-l="نام"><a class="ucell" href="#admin-user-${esc(u.id)}"><span class="avatar">${esc((u.first || "؟")[0])}</span>${esc(DB.name(u))}</a></td>
                <td data-l="موبایل" class="ltr">${fa(u.phone)}</td><td data-l="نقش"><span class="tagc tagc--sm${u.role === "customer" ? "" : " tagc--staff"}">${esc(DB.role(u).label)}</span></td>
                <td data-l="عضویت">${DB.jdate(u.createdAt)}</td><td data-l="درخواست‌ها">${fa(u.reqCount || 0)}</td></tr>`).join("")}
              </tbody></table></div>${more(rows.length, total)}` : A.empty("کاربری با این مشخصات پیدا نشد");
          }
          async function query(add) {
            const mine = ++turn, r = await DB.list.users({ role, q, offset: add ? rows.length : 0, limit: PAGE });
            if (mine !== turn || !view.isConnected) return;
            if (!r.ok) { if (!add) box.innerHTML = A.empty("فهرست کاربران دریافت نشد", r.message, `<button class="btn btn--teal" type="button" data-again>تلاش دوباره</button>`); else A.toast(r.message, "err"); return; }
            rows = add ? rows.concat(r.users) : r.users; total = r.total;
            chips(r.counts); draw();
          }
          on(view, "click", "#u-chips .chipbtn", (e, b) => { role = b.dataset.r; $$("#u-chips .chipbtn", view).forEach((x) => x.setAttribute("aria-pressed", x === b)); query(); });
          $("#u-q", view).addEventListener("input", (e) => { q = e.target.value.trim(); clearTimeout(timer); timer = setTimeout(query, DB.live ? 350 : 0); });
          on(view, "click", "tr[data-go]", (e, tr) => { if (!e.target.closest("a")) A.go(tr.dataset.go); });
          on(view, "click", "[data-more]", (e, b) => { b.disabled = true; query(true); });
          on(view, "click", "[data-again]", () => query());
          $("#u-new", view).addEventListener("click", () => A.modal({
            title: "تعریف کاربر جدید",
            html: `<form id="nu" novalidate>${A.fieldsHtml(newFields, { role: "customer" }, "nu")}<p class="help" style="margin-top:10px">کاربر با همین شماره و کد پیامکی وارد می‌شود و بقیه مشخصات را خودش کامل می‌کند.</p>
              <div class="row-end"><button class="btn btn--line" type="button" data-close>انصراف</button><button class="btn btn--teal" type="submit">${icon("check")}ثبت کاربر</button></div></form>`,
            ready(el) {
              $("#nu", el).addEventListener("submit", async (e) => {
                e.preventDefault();
                const v = A.readForm(el, newFields); if (!v) return;
                const r = await A.run($("button[type=submit]", el), () => DB.act.createUser(v));
                if (!r) return;
                if (!r.ok) { const f = newFields.find((x) => x.id === r.field); return f ? A.setError(el, f, r.message) : A.toast(r.message, "err"); }
                A.toast("کاربر ثبت شد."); A.go("admin-user-" + r.id);
              });
            },
          }));
          query();
        },
      };
    },
  });
  page("admin-user", {
    param: true, cap: ["users"], load: (id) => DB.pull("user", id),
    render(id) {
      const d = DB.db, u = DB.user(id), me = DB.me();
      if (!u) return frame("admin-users", "کاربران", A.empty("این کاربر پیدا نشد", "", `<a class="btn btn--teal" href="#admin-users">بازگشت به کاربران</a>`));
      const reqs = sorted(d.requests.filter((r) => r.userId === u.id)), canRole = DB.can("users.edit") && u.id !== me.id && !u.roleLocked;
      const info = [["موبایل", `<span class="ltr">${fa(u.phone)}</span>`], ["جنسیت", esc(u.gender) || "—"], ["تاریخ تولد", u.dob ? fa(u.dob) : "—"], ["ایمیل", u.email ? `<span class="ltr">${esc(u.email)}</span>` : "—"],
        ["شرکت یا کسب‌وکار", esc(u.company) || "—"], ["شهر", esc(u.city) || "—"], ["نشانی", esc(u.address) || "—"], ["عضویت", DB.jdate(u.createdAt)],
        ["آخرین ورود", (u.logins || [])[0] ? DB.jtime(u.logins[0]) : "هنوز وارد نشده"], ["مشخصات", u.profileDone ? "کامل" : "ناقص"]];
      return {
        title: DB.name(u),
        html: frame("admin-users", DB.name(u), `
          <nav class="crumbs crumbs--page" aria-label="مسیر"><a href="#admin-users">کاربران</a><i>/</i><span>${esc(DB.name(u))}</span></nav>
          <div class="cols cols--wide">
            <div><section class="tile box"><h3>مشخصات</h3><dl class="ans">${info.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl></section>
              <div class="mini-hd" style="margin-top:22px"><h2>سابقه درخواست‌ها (${fa(reqs.length)})</h2></div>
              ${reqs.map((r) => DB.can("requests") ? A.reqCard(r, "admin-request-") : A.reqCard(r, "admin-request-").replace(/href="[^"]*"/, "")).join("") || A.empty("این کاربر هنوز درخواستی ثبت نکرده است")}</div>
            <section class="tile box"><h3>${icon("shield")}نقش و دسترسی</h3>
              ${canRole ? `<form id="role-form" novalidate>${A.fieldsHtml([{ id: "role", type: "select", label: "نقش کاربر", required: true, options: roleOpts() }], { role: u.role }, "rl")}
                  <button class="btn btn--teal" type="submit" style="margin-top:12px">${icon("check")}ذخیره نقش</button></form>`
                : `<p><b>${esc(DB.role(u).label)}</b></p><p class="help">${u.roleLocked ? "نقش این کاربر در فایل تنظیمات سرور تعیین شده است و از این‌جا تغییر نمی‌کند." : u.id === me.id ? "نقش خودتان را نمی‌توانید تغییر دهید." : "تغییر نقش فقط برای مدیر کل ممکن است."}</p>`}
              <p class="help" style="margin-top:12px">دسترسی این نقش: ${DB.role(u).caps.map((c) => CAPS[c]).join("، ") || "فقط پنل کاربری"}</p></section>
          </div>`),
        ready(view) {
          const f = $("#role-form", view);
          if (f) f.addEventListener("submit", (e) => {
            e.preventDefault();
            const v = A.readForm(f, [{ id: "role", type: "select", required: true }]); if (!v) return;
            commit($("button[type=submit]", f), () => DB.act.setRole({ id: u.id, role: v.role }), `نقش ${DB.name(u)} به «${DB.role({ role: v.role }).label}» تغییر کرد.`);
          });
        },
      };
    },
  });

  /* ════════ مقاله‌ها ════════ */
  page("admin-articles", {
    title: "مقاله‌ها", cap: ["articles"], load: site,
    render() {
      const d = DB.db, list = d.articles.slice().sort((a, b) => b.date.localeCompare(a.date));
      return {
        html: frame("admin-articles", "مقاله‌ها", list.length ? `<div class="tbl-wrap tile"><table class="tbl"><thead><tr><th>عنوان</th><th>دسته</th><th>تاریخ</th><th>انتشار</th><th></th></tr></thead><tbody>
          ${list.map((a) => `<tr${a.published ? "" : ' class="off"'}><td data-l="عنوان"><a class="pcell" href="#admin-article-${esc(a.id)}"><span class="thumb">${a.img ? `<img src="${esc(a.img)}" alt="">` : ""}</span><b>${esc(a.title)}</b></a></td>
            <td data-l="دسته">${esc(a.tag)}</td><td data-l="تاریخ">${DB.jdate(a.date)}</td>
            <td data-l="انتشار"><label class="sw sw--bare"><input type="checkbox" data-pub="${esc(a.id)}"${a.published ? " checked" : ""} aria-label="انتشار ${esc(a.title)}"><i></i></label></td>
            <td class="tbl-act"><a class="iconbtn" href="#article-${esc(a.id)}" aria-label="دیدن در سایت">${icon("eye")}</a><a class="iconbtn" href="#admin-article-${esc(a.id)}" aria-label="ویرایش">${icon("edit")}</a></td></tr>`).join("")}
          </tbody></table></div>` : A.empty("هنوز مقاله‌ای ندارید"), `<a class="btn btn--sand" href="#admin-article-new">${icon("plus")}مقاله جدید</a>`),
        ready(view) {
          view.addEventListener("change", async (e) => {
            const t = e.target, id = t.dataset.pub; if (!id) return;
            const r = await A.run(t, () => DB.act.flagArticle({ id, published: t.checked }));
            if (!r) return;
            if (!r.ok) { t.checked = !t.checked; return A.toast(r.message, "err"); }
            t.closest("tr").classList.toggle("off", !t.checked);
            A.toast(t.checked ? "مقاله منتشر شد." : "مقاله از سایت برداشته شد.");
          });
        },
      };
    },
  });
  page("admin-article", {
    param: true, cap: ["articles"], load: site,
    render(id) {
      const d = DB.db, isNew = id === "new", src = isNew ? null : d.articles.find((a) => a.id === id);
      if (!isNew && !src) return frame("admin-articles", "مقاله‌ها", A.empty("این مقاله پیدا نشد", "", `<a class="btn btn--teal" href="#admin-articles">بازگشت به مقاله‌ها</a>`));
      const st = { a: src ? clone(src) : { id: "", title: "", tag: "", img: "", date: DB.now(), mins: 5, published: false, excerpt: "", body: "" } };
      const tpl = ({ a }) => `<section class="tile box"><div class="fields">
          ${inp("a.title", "عنوان مقاله", a.title, { full: true })}${inp("a.tag", "دسته", a.tag, { ph: "مثلاً راهنمای چاپ" })}${inp("a.mins", "زمان مطالعه (دقیقه)", a.mins, { num: true })}
          ${inp("a.excerpt", "خلاصه (در فهرست مقاله‌ها دیده می‌شود)", a.excerpt, { area: true, full: true, rows: 2 })}
          <div class="field full"><span class="lbl">تصویر مقاله</span>${imgBtn("a.img", a.img)}</div>
          ${inp("a.body", "متن مقاله", a.body, { area: true, full: true, rows: 16, help: "هر خط یک بند است. خطی که با «## » شروع شود تیتر و خطی که با «- » شروع شود یک مورد فهرست می‌شود." })}
          <div class="field field--sw full">${sw("a.published", "منتشر شود", a.published)}</div></div></section>`;
      return {
        title: isNew ? "مقاله جدید" : "ویرایش مقاله",
        html: frame("admin-articles", isNew ? "مقاله جدید" : "ویرایش مقاله", `<nav class="crumbs crumbs--page" aria-label="مسیر"><a href="#admin-articles">مقاله‌ها</a><i>/</i><span>${isNew ? "مقاله جدید" : esc(src.title)}</span></nav>
          <div class="ed" id="ed"></div>${savebar("admin-articles", isNew ? "" : `<button class="btn btn--line danger" type="button" data-do="delete">${icon("trash")}حذف مقاله</button>`, "ذخیره مقاله")}`),
        ready(view) {
          editor($("#ed", view), st, tpl);
          on(view, "click", "[data-do]", async (e, b) => {
            const a = st.a;
            if (b.dataset.do === "delete") {
              if (!(await A.ask(`مقاله «${src.title}» حذف شود؟`, "حذف مقاله", true))) return;
              return commit(b, () => DB.act.deleteArticle({ id: src.id }), "مقاله حذف شد.", "admin-articles");
            }
            a.title = a.title.trim();
            if (!a.title || !a.body.trim()) return A.toast("عنوان و متن مقاله را بنویسید.", "err");
            a.mins = +a.mins > 0 ? +a.mins : 1;
            commit(b, () => DB.act.saveArticle({ article: clone(a) }), "مقاله ذخیره شد.", "admin-articles");
          });
        },
      };
    },
  });

  /* ════════ نمونه کارها ════════ */
  page("admin-samples", {
    title: "نمونه کارها", cap: ["samples"], load: site,
    render() {
      const d = DB.db, st = { samples: clone(d.samples) };
      const tpl = (s) => `<p class="help">نمونه‌هایی که «نمایش در صفحه اصلی» دارند در موزاییک صفحه اصلی دیده می‌شوند (تا ۹ مورد). ترتیب همین فهرست رعایت می‌شود.</p>
        <section class="tile box">${rows("samples", s.samples, [{ k: "img", label: "تصویر", type: "image" }, { k: "title", label: "عنوان" }, { k: "tag", label: "دسته", ph: "مثلاً بسته‌بندی" }, { k: "featured", label: "نمایش در صفحه اصلی", type: "sw" }], "افزودن نمونه کار")}</section>`;
      return {
        html: frame("admin-samples", "نمونه کارها", `<div class="ed" id="ed"></div>${savebar("admin", "", "ذخیره نمونه کارها")}`, `<a class="btn btn--ghost-light" href="#samples">${icon("eye")}دیدن در سایت</a>`),
        ready(view) {
          editor($("#ed", view), st, tpl, { samples: () => ({ id: DB.uid("s"), title: "", tag: "", img: "", featured: false }) });
          on(view, "click", '[data-do="save"]', (e, b) => {
            if (st.samples.some((s) => !s.title.trim() || !s.img)) return A.toast("هر نمونه کار باید عنوان و تصویر داشته باشد.", "err");
            commit(b, () => DB.act.saveSamples({ samples: st.samples }), "نمونه کارها ذخیره شد.");
          });
        },
      };
    },
  });

  /* ════════ محتوای سایت ════════ */
  /* «بازنشانی» فقط در حالت نمایشی معنا دارد: داده‌های مرورگر را به حالت اول برمی‌گرداند */
  const CT = [["home", "صفحه اصلی"], ["faq", "پرسش‌های رایج"], ["about", "درباره ما"], ["contact", "تماس و ساعات کاری"], ["experts", "کارشناسان"], ["clients", "لوگوی مشتریان"]].concat(DB.live ? [] : [["reset", "بازنشانی"]]);
  let ctTab = "home";
  page("admin-content", {
    title: "محتوای سایت", cap: ["content"], load: site,
    render() {
      const d = DB.db;
      const make = {
        home: () => ({ st: { featured: d.settings.featuredProducts.filter(DB.product) },
          tpl: (x) => `<section class="tile box"><h3>محصولات «پرفروش‌ترین‌ها» در صفحه اصلی</h3><p class="help">به همین ترتیب نمایش داده می‌شوند. نمونه کارهای صفحه اصلی را در بخش «نمونه کارها» انتخاب کنید.</p>
            <div class="rows">${x.featured.map((id, i) => `<div class="row row--line"><b>${fa(i + 1)}. ${esc(DB.product(id).name)}</b>${tools("featured", i, x.featured.length)}</div>`).join("")}</div>
            <div class="addline"><select class="inp" id="add-feat" aria-label="محصول"><option value="">افزودن محصول…</option>${d.products.filter((p) => p.active && !x.featured.includes(p.id)).map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}</select>
              <button type="button" class="btn btn--line" data-act="add" data-path="featured">${icon("plus")}افزودن</button></div></section>`,
          blanks: { featured: () => $("#add-feat").value }, key: "featured", value: (x) => x.featured.slice() }),
        faq: () => ({ st: { faqs: clone(d.faqs) },
          tpl: (x) => `<section class="tile box"><h3>پرسش‌های رایج</h3><p class="help">چهار پرسش اول در صفحه اصلی هم دیده می‌شوند.</p>${rows("faqs", x.faqs, [{ k: "q", label: "پرسش", full: true }, { k: "a", label: "پاسخ", area: true, full: true }], "افزودن پرسش")}</section>`,
          blanks: { faqs: () => ({ id: DB.uid("q"), q: "", a: "" }) }, key: "faqs", value: (x) => x.faqs.filter((f) => f.q.trim() && f.a.trim()) }),
        about: () => ({ st: { about: clone(d.settings.about) },
          tpl: (x) => `<section class="tile box"><h3>متن درباره ما</h3><div class="fields">${inp("about.title", "عنوان", x.about.title, { full: true })}${inp("about.body", "متن", x.about.body, { area: true, full: true, rows: 10, help: "هر خط یک بند جدا می‌شود." })}</div></section>`,
          key: "about", value: (x) => x.about }),
        contact: () => ({ st: { c: clone(d.settings.contact) },
          tpl: ({ c }) => `<section class="tile box"><h3>راه‌های تماس</h3><div class="fields">
              ${inp("c.phone", "تلفن (شکل نمایش)", c.phone)}${inp("c.tel", "تلفن برای دکمه تماس", c.tel, { ltr: true, ph: "+982136058728" })}
              ${inp("c.whatsapp", "شماره واتساپ (بدون +)", c.whatsapp, { ltr: true })}${inp("c.email", "ایمیل", c.email, { ltr: true })}
              ${inp("c.address", "نشانی دفتر مرکزی و شوروم", c.address, { full: true })}${inp("c.workshop", "نشانی کارگاه چاپ", c.workshop, { full: true })}
              ${inp("c.hours", "ساعات کاری", c.hours, { area: true, full: true, help: "هر خط یک ردیف" })}</div></section>
            <section class="tile box"><h3>شبکه‌های اجتماعی</h3><div class="fields">${inp("c.instagram", "اینستاگرام", c.instagram, { ltr: true })}${inp("c.telegram", "تلگرام", c.telegram, { ltr: true })}${inp("c.bale", "بله", c.bale, { ltr: true })}${inp("c.eitaa", "ایتا", c.eitaa, { ltr: true })}</div></section>`,
          key: "contact", value: (x) => x.c }),
        experts: () => ({ st: { experts: clone(d.experts) },
          tpl: (x) => `<section class="tile box"><h3>کارشناسان</h3><p class="help">در صفحه‌های «تماس با ما» و «درباره ما» نمایش داده می‌شوند.</p>${rows("experts", x.experts, [{ k: "name", label: "نام" }, { k: "role", label: "سمت" }, { k: "scope", label: "حوزه کاری", full: true }, { k: "phone", label: "تلفن", ltr: true }, { k: "whatsapp", label: "واتساپ (بدون +)", ltr: true }], "افزودن کارشناس")}</section>`,
          blanks: { experts: () => ({ id: DB.uid("e"), name: "", role: "", scope: "", phone: d.settings.contact.tel, whatsapp: d.settings.contact.whatsapp }) }, key: "experts", value: (x) => x.experts.filter((e) => e.name.trim()) }),
        clients: () => ({ st: { clients: clone(d.clients) },
          tpl: (x) => `<section class="tile box"><h3>لوگوی مشتریان</h3><p class="help">«اندازه نسبی» برای هم‌قدکردن لوگوهای کشیده و مربعی است (۱ یعنی اندازه معمول).</p>${rows("clients", x.clients, [{ k: "logo", label: "لوگو", type: "image" }, { k: "name", label: "نام برند" }, { k: "h", label: "اندازه نسبی", num: true }], "افزودن لوگو")}</section>`,
          blanks: { clients: () => ({ id: DB.uid("k"), name: "", logo: "", h: 1 }) }, key: "clients", value: (x) => x.clients.filter((k) => k.logo).map((k) => Object.assign(k, { h: +k.h > 0 ? +k.h : 1 })) }),
      };
      return {
        html: frame("admin-content", "محتوای سایت", `<div class="chips" id="ct-chips" role="group" aria-label="بخش محتوا">${CT.map(([k, l]) => `<button class="chipbtn" type="button" data-t="${k}" aria-pressed="${k === ctTab}">${l}</button>`).join("")}</div><div id="ct-wrap"></div>`, `<a class="btn btn--ghost-light" href="#home">${icon("eye")}دیدن سایت</a>`),
        ready(view) {
          let cur;
          function open() {
            const wrap = $("#ct-wrap", view);
            if (ctTab === "reset") {
              cur = null;
              wrap.innerHTML = `<section class="tile box"><h3>${icon("refresh")}بازنشانی داده‌های نمایشی</h3><p>همه تغییرها، کاربران و درخواست‌های ثبت‌شده در این مرورگر پاک می‌شود و سایت به داده‌های اولیه برمی‌گردد.</p>
                <button class="btn btn--line danger" type="button" data-do="reset" style="margin-top:12px">${icon("trash")}بازنشانی همه داده‌ها</button></section>`;
              return;
            }
            cur = make[ctTab]();
            wrap.innerHTML = `<div class="ed" id="ed"></div><div class="savebar"><button class="btn btn--teal" type="button" data-do="save">${icon("check")}ذخیره این بخش</button></div>`;
            editor($("#ed", wrap), cur.st, cur.tpl, cur.blanks || {});
          }
          on(view, "click", "#ct-chips .chipbtn", (e, b) => { ctTab = b.dataset.t; $$("#ct-chips .chipbtn", view).forEach((x) => x.setAttribute("aria-pressed", x === b)); open(); });
          on(view, "click", "[data-do]", async (e, b) => {
            if (b.dataset.do === "reset") {
              if (!(await A.ask("همه داده‌های این مرورگر پاک و سایت به حالت اولیه برگردانده شود؟", "بازنشانی", true))) return;
              DB.reset(); ctTab = "home"; A.shell(); A.toast("داده‌ها به حالت اولیه برگشت."); return A.go("home");
            }
            const r = await A.run(b, () => DB.act.saveContent({ key: cur.key, value: clone(cur.value(cur.st)) }));
            if (!r) return;
            if (!r.ok) return A.toast(r.message, "err");
            A.shell(); A.toast("ذخیره شد."); open();
          });
          open();
        },
      };
    },
  });
})();
