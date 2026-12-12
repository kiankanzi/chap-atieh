/* چاپ آتیه — پنل کاربری: پیشخوان، درخواست‌ها و تاریخچه، اعلان‌ها، فایل‌ها، حساب */
(function () {
  const { S, DB, icon, fa, $, $$, esc, on } = A;
  const TABS = [["panel", "پیشخوان", "home"], ["panel-requests", "درخواست‌ها", "inbox"], ["panel-notices", "اعلان‌ها", "bell"], ["panel-files", "فایل‌ها", "file"], ["panel-account", "حساب کاربری", "user"]];
  const OPEN = ["pending", "reviewing", "revision", "approved", "printing"];
  const mine = (u) => DB.db.requests.filter((r) => r.userId === u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const notices = (u) => DB.db.notices.filter((n) => n.userId === u.id);

  function frame(cur, body) {
    const u = DB.me(), unread = notices(u).filter((n) => !n.read).length;
    return `<header class="pn-hd"><span class="avatar avatar--lg">${esc((u.first || "؟")[0])}</span>
        <div><h1>${esc(DB.name(u))}</h1><p>${esc(DB.role(u).label)} | <span class="ltr">${fa(u.phone)}</span></p></div>
        <div class="pn-act">${DB.isStaff(u) ? `<a class="btn btn--ghost-light" href="#admin">${icon("cog")}پنل مدیریت</a>` : ""}<a class="btn btn--sand" href="#products">${icon("plus")}درخواست جدید</a></div></header>
      <nav class="tabs" aria-label="بخش‌های پنل کاربری">${TABS.map(([h, l, ic]) => `<a href="#${h}"${h === cur ? ' class="on" aria-current="page"' : ""}>${icon(ic)}${l}${h === "panel-notices" && unread ? `<i class="dot">${fa(unread)}</i>` : ""}</a>`).join("")}
        <button type="button" class="tab-out" data-logout>${icon("logout")}خروج</button></nav>
      <div class="pn-body">${body}</div>`;
  }
  const reqCard = (r, base = "panel-request-") => `<a class="rq tile" href="#${base}${esc(r.id)}">
      <div><b class="code ltr">${esc(r.code)}</b><h3>${esc(r.productName)}</h3><small>ثبت: ${DB.jdate(r.createdAt)} | آخرین تغییر: ${DB.ago(r.updatedAt)}</small></div>
      <div class="rq-end">${r.quote ? `<span class="rq-q">${DB.money(r.quote.amount)}</span>` : ""}${A.badge(r.status)}${icon("go")}</div></a>`;
  A.reqCard = reqCard;

  /* رویدادهای تاریخچه؛ در پنل کاربر و پنل مدیریت یکسان است */
  const EV = { created: "درخواست ثبت شد", quote: "پیش‌فاکتور ثبت شد", note: "یادداشت کارشناس", revision: "درخواست بازطراحی", resubmit: "فایل اصلاح‌شده فرستاده شد", cancel: "درخواست لغو شد" };
  A.timeline = (r) => `<ol class="tl">${r.timeline.slice().reverse().map((e) => {
    const by = DB.user(e.by), who = !by ? "" : by.role === "customer" ? "مشتری" : `${DB.role(by).label}، ${DB.name(by)}`;
    return `<li class="tl-${e.type}"><i></i><div><b>${e.type === "status" ? `وضعیت به «${esc(DB.status(e.status))}» تغییر کرد` : EV[e.type] || e.type}</b>
      ${e.text ? `<p>${esc(e.text).replace(/\n/g, "<br>")}</p>` : ""}
      ${(e.files || []).length ? `<ul class="files files--ro">${e.files.map((x) => `<li>${icon("file")}<span>${esc(x.name)}</span><small>${DB.size(x.size)}</small></li>`).join("")}</ul>` : ""}
      <small>${DB.jtime(e.at)}${who ? " | " + esc(who) : ""}</small></div></li>`;
  }).join("")}</ol>`;
  A.answers = (r) => `<dl class="ans">${r.answers.map((a) => `<div><dt>${esc(a.label)}</dt><dd>${A.answerText(a)}</dd></div>`).join("")}</dl>
    ${r.design.wanted ? `<div class="ans-design">${icon("brush")}<div><b>نیاز به طراحی یا بازطراحی</b><p>${esc(r.design.note).replace(/\n/g, "<br>")}</p>${A.answerText({ type: "file", value: r.design.files }) !== "—" ? A.answerText({ type: "file", value: r.design.files }) : ""}</div></div>` : ""}`;
  A.quoteCard = (r) => r.quote ? `<div class="quote"><small>پیش‌فاکتور (${DB.jdate(r.quote.at)})</small><b>${DB.money(r.quote.amount)}</b>
    ${r.quote.days ? `<span>${icon("clock")}زمان تحویل: ${fa(r.quote.days)} روز کاری</span>` : ""}${r.quote.note ? `<p>${esc(r.quote.note)}</p>` : ""}</div>` : "";
  const FLOW = ["pending", "reviewing", "approved", "printing", "delivered"];
  A.stepper = (r) => {
    const off = r.status === "cancelled", rev = r.status === "revision", idx = rev ? 1 : FLOW.indexOf(r.status);
    return `<ol class="stepper${off ? " off" : ""}">${FLOW.map((s, i) => `<li class="${off ? "" : i < idx ? "done" : i === idx ? "cur" + (rev ? " warn" : "") : ""}"><i>${!off && i < idx ? icon("check") : fa(i + 1)}</i><span>${rev && i === 1 ? "نیاز به بازطراحی" : DB.status(s)}</span></li>`).join("")}</ol>`;
  };

  const page = (name, o) => A.page(name, Object.assign({ auth: true, nav: "panel" }, o));

  /* ════════ پیشخوان ════════ */
  page("panel", {
    title: "پنل کاربری",
    render() {
      const u = DB.me(), list = mine(u), act = list.filter((r) => r.status === "revision"), nts = notices(u).slice(0, 4);
      const kpi = [["درخواست‌های جاری", list.filter((r) => OPEN.includes(r.status)).length, "inbox"], ["منتظر اقدام شما", act.length, "alert"],
        ["تحویل‌شده", list.filter((r) => r.status === "delivered").length, "check"], ["همه درخواست‌ها", list.length, "file"]];
      return frame("panel", `
        <div class="kpis">${kpi.map(([l, n, ic], i) => `<div class="kpi tile${i === 1 && n ? " kpi--warn" : ""}" data-reveal="scale" style="--d:${i * 60}ms"><span>${icon(ic)}</span><b class="disp" data-count="${n}">${fa(n)}</b><small>${l}</small></div>`).join("")}</div>
        ${act.length ? `<div class="notice notice--warn" data-reveal>${icon("alert")}<span><b>این درخواست‌ها منتظر فایل اصلاح‌شده شما هستند</b>
          ${act.map((r) => `<a class="textlink" href="#panel-request-${esc(r.id)}">${esc(r.code)}، ${esc(r.productName)}${icon("go")}</a>`).join("")}</span></div>` : ""}
        <div class="cols">
          <section><div class="mini-hd"><h2>آخرین درخواست‌ها</h2><a class="textlink" href="#panel-requests">همه${icon("go")}</a></div>
            ${list.slice(0, 3).map((r) => reqCard(r)).join("") || A.empty("هنوز درخواستی ثبت نکرده‌اید", "یک محصول را انتخاب کنید و فرم درخواست را پر کنید.", `<a class="btn btn--teal" href="#products">مشاهده محصولات</a>`)}</section>
          <section><div class="mini-hd"><h2>اعلان‌های تازه</h2><a class="textlink" href="#panel-notices">همه${icon("go")}</a></div>
            <div class="tile nts">${nts.map(ntRow).join("") || `<p class="help" style="padding:18px">اعلانی ندارید.</p>`}</div></section>
        </div>`);
    },
  });
  const ntRow = (n) => `<a class="nt${n.read ? "" : " new"}" href="#panel-request-${esc(n.requestId)}" data-nt="${esc(n.id)}"><i></i><span>${esc(n.text)}<small>${DB.ago(n.at)}</small></span>${icon("go")}</a>`;
  on(document, "click", "[data-nt]", (e, a) => { const n = DB.db.notices.find((x) => x.id === a.dataset.nt); if (n && !n.read) { n.read = true; DB.save(); } });

  /* ════════ درخواست‌های من ════════ */
  page("panel-requests", {
    title: "درخواست‌های من",
    render() {
      const list = mine(DB.me());
      const sets = { open: list.filter((r) => OPEN.includes(r.status)), past: list.filter((r) => !OPEN.includes(r.status)), all: list };
      return {
        html: frame("panel-requests", `<div class="chips" id="rq-chips" role="group" aria-label="نوع درخواست">
            ${[["open", "جاری"], ["past", "گذشته"], ["all", "همه"]].map(([k, l], i) => `<button class="chipbtn" type="button" data-k="${k}" aria-pressed="${!i}">${l} (${fa(sets[k].length)})</button>`).join("")}</div>
          <div id="rq-list" class="rq-list"></div>`),
        ready(view) {
          const show = (k) => { $("#rq-list", view).innerHTML = sets[k].map((r) => reqCard(r)).join("") || A.empty("درخواستی در این بخش نیست", "", `<a class="btn btn--teal" href="#products">ثبت درخواست تازه</a>`); };
          on(view, "click", "#rq-chips .chipbtn", (e, b) => { $$("#rq-chips .chipbtn", view).forEach((x) => x.setAttribute("aria-pressed", x === b)); show(b.dataset.k); });
          show("open");
        },
      };
    },
  });

  /* ════════ جزئیات یک درخواست ════════ */
  const fixField = { id: "fix", type: "file", label: "فایل اصلاح‌شده", required: true, help: "در این نسخه نمایشی فقط نام و حجم فایل ثبت می‌شود." };
  page("panel-request", {
    param: true,
    render(id) {
      const u = DB.me(), d = DB.db, r = DB.request(id);
      if (!r || r.userId !== u.id) return frame("panel-requests", A.empty("این درخواست پیدا نشد", "", `<a class="btn btn--teal" href="#panel-requests">بازگشت به درخواست‌ها</a>`));
      const last = r.timeline.slice().reverse().find((e) => e.type === "revision");
      return {
        title: "درخواست " + r.code,
        html: frame("panel-requests", `
          <nav class="crumbs crumbs--page" aria-label="مسیر"><a href="#panel-requests">درخواست‌ها</a><i>/</i><span class="ltr">${esc(r.code)}</span></nav>
          <div class="rd-hd"><div><h2>${esc(r.productName)}</h2><p>کد پیگیری <b class="ltr">${esc(r.code)}</b> | ثبت در ${DB.jtime(r.createdAt)}</p></div>${A.badge(r.status)}</div>
          ${A.stepper(r)}
          <div class="rd">
            <div class="rd-main">
              ${r.status === "revision" ? `<form class="tile fix" id="fix-form" novalidate><h3>${icon("alert")}این درخواست به اصلاح فایل نیاز دارد</h3>
                ${last && last.text ? `<blockquote>${esc(last.text).replace(/\n/g, "<br>")}</blockquote>` : ""}
                ${A.fieldsHtml([fixField], {}, "fx")}<button class="btn btn--teal" type="submit">${icon("upload")}ارسال فایل اصلاح‌شده</button></form>` : ""}
              ${A.quoteCard(r)}
              <section class="tile box"><h3>مشخصات درخواست</h3>${A.answers(r)}</section>
              <div class="cta-row">
                <button class="btn btn--line" type="button" id="again">${icon("refresh")}ثبت مجدد همین سفارش</button>
                ${r.status === "pending" ? `<button class="btn btn--line danger" type="button" id="cancel">${icon("x")}لغو درخواست</button>` : ""}
              </div>
            </div>
            <aside class="rd-side"><section class="tile box"><h3>تاریخچه و یادداشت‌ها</h3>${A.timeline(r)}</section></aside>
          </div>`),
        ready(view) {
          const fx = $("#fix-form", view);
          if (fx) fx.addEventListener("submit", (e) => {
            e.preventDefault();
            const v = A.readForm(fx, [fixField]); if (!v) return;
            r.status = "reviewing"; DB.event(r, "resubmit", { files: v.fix, status: "reviewing" }); DB.save();
            A.toast("فایل اصلاح‌شده فرستاده شد."); A.render();
          });
          $("#again", view).addEventListener("click", () => {
            const p = DB.product(r.productId);
            if (!p || !p.active) return A.toast("این محصول دیگر در فهرست نیست.", "err");
            const values = {}; r.answers.forEach((a) => { values[a.id] = a.value; });
            d.draft = { pid: p.id, values, design: { wanted: r.design.wanted, note: r.design.note, files: r.design.files || [] } }; DB.save();
            A.go("product-" + p.id);
          });
          const c = $("#cancel", view);
          if (c) c.addEventListener("click", async () => {
            if (!(await A.ask(`درخواست ${r.code} لغو شود؟`, "لغو درخواست", true))) return;
            r.status = "cancelled"; DB.event(r, "cancel", { status: "cancelled" }); DB.save();
            A.toast("درخواست لغو شد."); A.render();
          });
        },
      };
    },
  });

  /* ════════ اعلان‌ها ════════ */
  page("panel-notices", {
    title: "اعلان‌ها",
    render() {
      const list = notices(DB.me());
      return {
        html: frame("panel-notices", `<div class="mini-hd"><h2>اعلان‌ها</h2>${list.some((n) => !n.read) ? `<button class="textlink" type="button" id="read-all">${icon("check")}همه را خوانده‌شده کن</button>` : ""}</div>
          <div class="tile nts">${list.map(ntRow).join("") || `<p class="help" style="padding:18px">اعلانی ندارید. تغییر وضعیت، پیش‌فاکتور و یادداشت کارشناس اینجا دیده می‌شود.</p>`}</div>`),
        ready(view) {
          const b = $("#read-all", view);
          if (b) b.addEventListener("click", () => { list.forEach((n) => { n.read = true; }); DB.save(); A.render(); });
        },
      };
    },
  });

  /* ════════ فایل‌های من ════════ */
  page("panel-files", {
    title: "فایل‌های من",
    render() {
      const rows = mine(DB.me()).flatMap((r) => DB.files(r).map((f) => Object.assign({ r }, f)));
      return frame("panel-files", `<div class="mini-hd"><h2>فایل‌های من</h2><small class="help">در این نسخه نمایشی فقط نام و حجم فایل نگه داشته می‌شود.</small></div>
        ${rows.length ? `<div class="tbl-wrap tile"><table class="tbl"><thead><tr><th>نام فایل</th><th>نوع</th><th>درخواست</th><th>تاریخ</th><th>حجم</th></tr></thead><tbody>
          ${rows.map((f) => `<tr><td data-l="نام فایل"><span class="fname">${icon("file")}${esc(f.name)}</span></td><td data-l="نوع">${esc(f.kind)}</td><td data-l="درخواست"><a class="textlink ltr" href="#panel-request-${esc(f.r.id)}">${esc(f.r.code)}</a></td><td data-l="تاریخ">${DB.jdate(f.at)}</td><td data-l="حجم">${DB.size(f.size)}</td></tr>`).join("")}
        </tbody></table></div>` : A.empty("هنوز فایلی نفرستاده‌اید", "فایل‌هایی که همراه درخواست‌ها می‌فرستید اینجا فهرست می‌شوند.")}`);
    },
  });

  /* ════════ حساب کاربری ════════ */
  page("panel-account", {
    title: "حساب کاربری",
    render() {
      const u = DB.me();
      return {
        html: frame("panel-account", `<div class="cols cols--wide">
          <form class="tile box" id="acc-form" novalidate><h3>مشخصات من</h3>
            <div class="field full"><span class="lbl">شماره موبایل (برای ورود)</span><p class="ro ltr">${fa(u.phone)}</p></div>
            ${A.fieldsHtml(A.profileFields, u, "ac")}
            <div class="row-end"><button class="btn btn--teal" type="submit">${icon("check")}ذخیره تغییرات</button></div></form>
          <div><section class="tile box"><h3>ورودهای اخیر</h3><ul class="logins">${(u.logins || []).map((t) => `<li>${icon("clock")}${DB.jtime(t)}</li>`).join("") || "<li>—</li>"}</ul></section>
            <section class="tile box" style="margin-top:var(--gap)"><h3>نقش و دسترسی</h3><p>${esc(DB.role(u).label)}</p><p class="help">عضویت از ${DB.jdate(u.createdAt)}</p>
              <button class="btn btn--line danger" type="button" data-logout style="margin-top:12px">${icon("logout")}خروج از حساب</button></section></div>
        </div>`),
        ready(view) {
          const f = $("#acc-form", view);
          f.addEventListener("submit", (e) => {
            e.preventDefault();
            const v = A.readForm(f, A.profileFields); if (!v) return;
            if (DB.live) {
              const btn = $("button[type=submit]", f); btn.disabled = true;
              return A.api("auth/profile", v).then((r) => {
                btn.disabled = false;
                if (!r.ok) return A.toast(r.message, "err");
                DB.adopt(r.user); A.shell(); A.toast("مشخصات ذخیره شد."); A.render();
              });
            }
            Object.assign(u, v, { profileDone: true }); DB.save(); A.shell(); A.toast("مشخصات ذخیره شد."); A.render();
          });
        },
      };
    },
  });
})();
