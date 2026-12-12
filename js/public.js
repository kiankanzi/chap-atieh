/* چاپ آتیه — صفحه‌های عمومی: محصولات، صفحه محصول و فرم درخواست، نمونه کارها،
   مقاله‌ها، پرسش‌ها، درباره ما و تماس */
(function () {
  const { S, DB, icon, fa, $, $$, esc, nl, on } = A;
  const home = ["خانه", "home"];
  const gone = (title, back, label) => A.head({ title, lead: "ممکن است حذف یا پنهان شده باشد.", crumbs: [home, [title]], side: `<a class="btn btn--sand" href="#${back}">${label}${icon("go", "ic--go")}</a>` });

  /* ════════ فهرست محصولات ════════
     گروه اول فیلترها (دسته‌بندی) با کاشی‌های بزرگ و بقیه گروه‌ها با برچسب نمایش داده می‌شوند؛
     با هر کلیک فیلتر همان لحظه اعمال می‌شود. پایین صفحه توضیح هر فیلتر آمده است.
     نشانی #products-<شناسه گزینه> صفحه را با همان فیلتر باز می‌کند. */
  A.page("products", {
    nav: "products", title: "محصولات", param: true,
    render(pre) {
      const d = DB.db, all = d.products.filter((p) => p.active), sel = {};
      const [cat, ...rest] = d.filters;
      const inOpt = (g, o) => all.filter((p) => (p.filters[g.id] || []).includes(o.id));
      d.filters.forEach((g) => { sel[g.id] = g.options.some((o) => o.id === pre) ? [pre] : []; });
      const thumb = (g, o) => { const p = inOpt(g, o).find((x) => x.images[0]); return p ? `<img src="${esc(p.images[0])}" alt="" loading="lazy">` : icon("grid"); };
      const guide = d.filters.map((g) => ({ g, list: g.options.filter((o) => (o.desc || "").trim()) })).filter((x) => x.list.length);

      const html = A.head({ crumbs: [home, ["محصولات"]], title: "محصولات چاپی", lead: `${fa(all.length)} محصول چاپی. دسته دلخواه را انتخاب کنید تا محصولات همان دسته نمایش داده شود.` }) + `
        ${cat ? `<section class="cats" id="cats" role="group" aria-label="${esc(cat.name)}">
          <button class="cat cat--all" type="button" data-g="${esc(cat.id)}" data-o="" aria-pressed="true"><span class="cat-img">${icon("grid")}</span><span class="cat-tx"><b>همه محصولات</b><small>${fa(all.length)} محصول</small></span></button>
          ${cat.options.map((o) => `<button class="cat" type="button" data-g="${esc(cat.id)}" data-o="${esc(o.id)}" aria-pressed="false"><span class="cat-img">${thumb(cat, o)}</span><span class="cat-tx"><b>${esc(o.label)}</b><small>${fa(inOpt(cat, o).length)} محصول</small></span></button>`).join("")}
        </section>` : ""}
        ${rest.length ? `<section class="fbar tile" id="fbar" aria-label="فیلترهای بیشتر">${rest.map((g) => `<div class="frow" role="group" aria-label="${esc(g.name)}"><b>${esc(g.name)}</b>
          <div class="chips">${g.options.map((o) => `<button class="chipbtn" type="button" data-g="${esc(g.id)}" data-o="${esc(o.id)}" aria-pressed="false">${esc(o.label)}<small>${fa(inOpt(g, o).length)}</small></button>`).join("")}</div></div>`).join("")}</section>` : ""}
        <div class="plist-bar" id="plist"><b id="p-count" aria-live="polite"></b><div class="chips" id="p-on"></div><button class="textlink" type="button" id="flt-clear" hidden>${icon("x")}حذف همه فیلترها</button></div>
        <div class="grid" id="pgrid"></div>
        ${guide.length ? `<section class="sec fguide" id="fguide">
          <div class="sec-hd" data-reveal><div><h2>راهنمای دسته‌ها و فیلترها</h2><p>هر فیلتر چه محصولاتی را نشان می‌دهد؟ روی هر مورد بزنید تا همان فیلتر اعمال شود.</p></div></div>
          ${guide.map(({ g, list }) => `<div class="fg" data-reveal><h3>${esc(g.name)}</h3><div class="fg-list">${list.map((o) => `<button class="fg-it" type="button" data-g="${esc(g.id)}" data-o="${esc(o.id)}" data-up aria-pressed="false"><b>${esc(o.label)}</b><span>${esc(o.desc)}</span><small>${fa(inOpt(g, o).length)} محصول${icon("go")}</small></button>`).join("")}</div></div>`).join("")}
        </section>` : ""}`;
      return {
        html,
        ready(view) {
          const grid = $("#pgrid", view);
          function apply() {
            const q = A.query, groups = Object.keys(sel).filter((g) => sel[g].length);
            const list = all.filter((p) => groups.every((g) => (p.filters[g] || []).some((o) => sel[g].includes(o)))
              && (!q || (p.name + " " + p.summary).includes(q)));
            grid.innerHTML = list.map(A.productCard).join("") || A.empty("محصولی با این مشخصات پیدا نشد", "فیلترها را کمتر کنید یا نام دیگری را جستجو کنید.");
            $("#p-count", view).textContent = `${fa(list.length)} محصول`;
            $("#p-on", view).innerHTML = q ? `<button class="chipbtn chip-x" type="button" data-q>جستجو: ${esc(q)}${icon("x")}</button>` : "";
            $("#flt-clear", view).hidden = !groups.length && !q;
            $$("[data-g][data-o]", view).forEach((b) => b.setAttribute("aria-pressed", b.dataset.o ? sel[b.dataset.g].includes(b.dataset.o) : !sel[b.dataset.g].length));
          }
          /* دسته‌بندی تک‌انتخابی است؛ بقیه گروه‌ها چندانتخابی */
          on(view, "click", "[data-g][data-o]", (e, b) => {
            const g = b.dataset.g, o = b.dataset.o, a = sel[g];
            if (!o) sel[g] = [];
            else if (cat && g === cat.id) sel[g] = a.includes(o) ? [] : [o];
            else if (a.includes(o)) a.splice(a.indexOf(o), 1); else a.push(o);
            apply();
            if ("up" in b.dataset) $("#plist", view).scrollIntoView({ behavior: A.reduced ? "auto" : "smooth" });
          });
          on(view, "click", "[data-q]", () => { A.query = ""; $("#q").value = ""; apply(); });
          $("#flt-clear", view).addEventListener("click", () => { Object.keys(sel).forEach((g) => { sel[g] = []; }); A.query = ""; $("#q").value = ""; apply(); });
          A.onQuery = apply;
          apply();
        },
      };
    },
  });

  /* ════════ صفحه محصول و فرم درخواست ════════ */
  const designFields = [
    { id: "d-note", type: "textarea", label: "چه طرحی می‌خواهید؟", required: true, rows: 3, placeholder: "مثلاً: لوگو داریم و یک کاتالوگ ۱۶ صفحه‌ای با رنگ سازمانی می‌خواهیم." },
    { id: "d-files", type: "file", label: "فایل مرجع (لوگو، طرح قبلی یا نمونه دلخواه)" },
  ];
  A.page("product", {
    nav: "products", param: true,
    /* فرم محصول باید همان باشد که سرور می‌شناسد؛ اگر محتوا کهنه شده باشد تازه می‌شود */
    load: () => DB.pull("site", 60000),
    render(id) {
      const d = DB.db, p = DB.product(id);
      if (!p || (!p.active && !DB.can("products"))) return gone("این محصول پیدا نشد", "products", "همه محصولات");
      const c = d.settings.contact, draft = d.draft && d.draft.pid === p.id ? d.draft : null;
      const tags = d.filters.flatMap((g) => g.options.filter((o) => (p.filters[g.id] || []).includes(o.id)).map((o) => o.label));
      const g0 = d.filters[0], related = g0 ? d.products.filter((x) => x.active && x.id !== p.id && (x.filters[g0.id] || []).some((o) => (p.filters[g0.id] || []).includes(o))).slice(0, 4) : [];
      const price = A.priceText(p);
      const html = `
        <nav class="crumbs crumbs--page" aria-label="مسیر"><a href="#home">خانه</a><i>/</i><a href="#products">محصولات</a><i>/</i><span>${esc(p.name)}</span></nav>
        ${p.active ? "" : `<p class="notice notice--warn">${icon("alert")}<span><b>این محصول پنهان است</b>فقط شما به‌عنوان مدیر آن را می‌بینید.</span></p>`}
        <section class="pd">
          <div class="pd-gal tile">
            <figure id="pd-main">${A.pimg(p)}</figure>
            ${p.images.length > 1 ? `<div class="pd-thumbs">${p.images.map((s, i) => `<button type="button" data-i="${i}" aria-label="تصویر ${fa(i + 1)}"${i ? "" : ' class="on"'}><img src="${esc(s)}" alt=""></button>`).join("")}</div>` : ""}
          </div>
          <div class="pd-info">
            <div class="tagrow">${tags.map((t) => `<span class="tagc">${esc(t)}</span>`).join("")}</div>
            <h1>${esc(p.name)}</h1>
            <p class="pd-sum">${esc(p.summary)}</p>
            <dl class="spec"><div><dt>حداقل سفارش</dt><dd>${DB.num(p.min)} عدد</dd></div>${p.specs.map((s) => `<div><dt>${esc(s.k)}</dt><dd>${esc(s.v)}</dd></div>`).join("")}</dl>
            ${price ? `<div class="pd-price"><small>${p.price.mode === "range" ? "بازه قیمت" : "قیمت"}</small><b>${price}</b>${p.price.note ? `<span>${esc(p.price.note)}</span>` : ""}</div>`
              : `<div class="pd-price pd-price--none">${icon("info")}<span>قیمت این محصول پس از بررسی درخواست، توسط کارشناس اعلام می‌شود.</span></div>`}
            <div class="cta-row"><button class="btn btn--teal" type="button" id="to-req">${icon("plus")}ثبت درخواست</button>
              <a class="btn btn--line" href="https://wa.me/${esc(c.whatsapp)}" target="_blank" rel="noopener">${icon("chat")}مشاوره در واتساپ</a></div>
          </div>
        </section>

        <section class="sec pd-about tile" data-reveal><h2>درباره ${esc(p.name)}</h2><div class="prose">${nl(p.about)}</div></section>

        <section class="sec reqsec" id="req">
          <div class="req-main">
            ${p.notice.on && (p.notice.title || p.notice.text) ? `<div class="notice" data-reveal>${icon("info")}<span><b>${esc(p.notice.title)}</b>${esc(p.notice.text).replace(/\n/g, "<br>")}</span></div>` : ""}
            <form class="tile req-form" id="req-form" novalidate data-reveal>
              <h2>فرم درخواست ${esc(p.name)}</h2>
              <p class="lead">مشخصات سفارش را وارد کنید؛ کارشناس پس از بررسی با شما تماس می‌گیرد.</p>
              ${draft ? `<p class="hint">${icon("check")}اطلاعاتی که قبلاً وارد کرده بودید در فرم قرار گرفت. <button class="textlink" type="button" id="draft-clear">پاک‌کردن فرم</button></p>` : ""}
              ${A.fieldsHtml(p.form, draft ? draft.values : {})}
              ${p.design.on ? `<div class="design">
                <label class="chk chk--big"><input type="checkbox" id="d-want"${draft && draft.design.wanted ? " checked" : ""}><span>نیاز به طراحی یا بازطراحی دارم<small>اگر فایل آماده چاپ ندارید یا می‌خواهید طرح فعلی‌تان اصلاح شود، طراح ما با شما هماهنگ می‌کند.</small></span></label>
                <div class="design-more" id="d-more"${draft && draft.design.wanted ? "" : " hidden"}>${A.fieldsHtml(designFields, draft ? { "d-note": draft.design.note, "d-files": draft.design.files } : {}, "d")}</div>
              </div>` : ""}
              <div class="req-submit"><button class="btn btn--teal btn--lg" type="submit">${icon("check")}ثبت درخواست</button>
                <small>${DB.me() ? "پس از ثبت، وضعیت درخواست را در پنل کاربری می‌بینید." : "برای ثبت نهایی از شما می‌خواهیم وارد شوید؛ اطلاعات فرم حفظ می‌شود."}</small></div>
            </form>
          </div>
          <aside class="req-side">
            <div class="tile after" data-reveal><h3>پس از ثبت چه می‌شود؟</h3>
              <ol><li><b>بررسی کارشناس</b>درخواست و فایل شما بررسی می‌شود.</li><li><b>پیش‌فاکتور</b>مبلغ و زمان تحویل در پنل شما ثبت می‌شود.</li><li><b>چاپ و تحویل</b>مراحل را در پنل کاربری دنبال می‌کنید.</li></ol></div>
            <div class="tile help-tile" data-reveal><h3>پرسشی دارید؟</h3><p>پیش از ثبت درخواست با کارشناس صحبت کنید.</p>
              <a class="btn btn--sand" href="tel:${esc(c.tel)}">${icon("phone")}<span class="ltr">${esc(c.phone)}</span></a></div>
          </aside>
        </section>

        ${related.length ? `<section class="sec"><div class="sec-hd" data-reveal><div><h2>محصولات مرتبط</h2></div><a class="textlink" href="#products">همه محصولات${icon("go")}</a></div><div class="grid">${related.map(A.productCard).join("")}</div></section>` : ""}`;

      return {
        html, title: p.name,
        ready(view) {
          const form = $("#req-form", view), want = $("#d-want", view);
          on(view, "click", ".pd-thumbs button", (e, b) => {
            $$(".pd-thumbs button", view).forEach((x) => x.classList.toggle("on", x === b));
            const fig = $("#pd-main", view); fig.innerHTML = A.pimg(p, +b.dataset.i); fig.classList.remove("swap"); void fig.offsetWidth; fig.classList.add("swap");
          });
          $("#to-req", view).addEventListener("click", () => $("#req", view).scrollIntoView({ behavior: A.reduced ? "auto" : "smooth" }));
          if (want) want.addEventListener("change", () => { $("#d-more", view).hidden = !want.checked; });
          const dc = $("#draft-clear", view);
          if (dc) dc.addEventListener("click", () => { delete d.draft; DB.save(); A.redraw(); });

          form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const btn = $("button[type=submit]", form); if (btn.disabled) return;
            const vals = A.readForm(form, p.form); if (!vals) return;
            let design = { wanted: false, note: "", files: [] }, dv = null;
            if (want && want.checked) {
              dv = A.readForm(form, designFields); if (!dv) return;
              design = { wanted: true, note: dv["d-note"], files: dv["d-files"] };
            }
            const u = DB.me();
            /* بدون ورود یا با مشخصات ناقص، فرم نگه داشته می‌شود تا پس از ورود ثبت شود */
            if (!u || !u.profileDone) {
              d.draft = { pid: p.id, values: vals, design }; DB.save();
              A.returnTo = "product-" + p.id;
              A.toast(u ? "ابتدا مشخصات حساب خود را کامل کنید؛ فرم شما حفظ شده است." : "برای ثبت درخواست وارد شوید؛ فرم شما حفظ شده است.");
              return A.go("login");
            }
            const res = await A.run(btn, async () => {
              /* اول فایل‌ها به سرور می‌روند، بعد خود درخواست ثبت می‌شود */
              let up = await A.sendFiles(form, p.form, vals, btn);
              if (up.ok && dv) { up = await A.sendFiles(form, designFields, dv, btn); design.files = dv["d-files"]; }
              return up.ok ? DB.act.createRequest({ product: p, values: vals, design }) : Object.assign(up, { shown: true });
            });
            if (!res || res.ok === false) {
              if (!res || res.shown) return;
              const f = p.form.concat(designFields).find((x) => x.id === res.field);
              if (!f) return A.toast(res.message, "err");
              A.setError(form, f, res.message);
              return $(`.field[data-fid="${CSS.escape(f.id)}"]`, form).scrollIntoView({ block: "center", behavior: A.reduced ? "auto" : "smooth" });
            }
            const r = res.request;
            $("#req", view).innerHTML = `<div class="tile okcard">
              <span class="done-ic">${icon("check")}</span><h2>درخواست شما ثبت شد</h2>
              <p>کد پیگیری: <b class="ltr">${esc(r.code)}</b></p>
              <p>کارشناس ما درخواست ${esc(p.name)} را بررسی می‌کند و نتیجه در پنل کاربری شما ثبت می‌شود.</p>
              <div class="cta-row"><a class="btn btn--teal" href="#panel-request-${r.id}">پیگیری درخواست${icon("go", "ic--go")}</a><a class="btn btn--line" href="#products">ثبت درخواست دیگر</a></div></div>`;
            $("#req", view).scrollIntoView({ block: "center", behavior: A.reduced ? "auto" : "smooth" });
          });
        },
      };
    },
  });

  /* ════════ نمونه کارها ════════ */
  A.page("samples", {
    nav: "samples", title: "نمونه کارها",
    render() {
      const list = DB.db.samples, tags = [...new Set(list.map((s) => s.tag).filter(Boolean))];
      const html = A.head({ crumbs: [home, ["نمونه کارها"]], title: "نمونه کارهای چاپ‌شده", lead: "گزیده‌ای از سفارش‌هایی که چاپ و تحویل داده‌ایم. برای دیدن در اندازه بزرگ روی هر تصویر بزنید." }) + `
        <div class="sec-tools" style="margin-top:20px"><div class="chips" id="s-chips" role="group" aria-label="دسته نمونه کار">
          <button class="chipbtn" type="button" aria-pressed="true" data-t="">همه</button>${tags.map((t) => `<button class="chipbtn" type="button" aria-pressed="false" data-t="${esc(t)}">${esc(t)}</button>`).join("")}</div></div>
        <div class="sgrid" id="sgrid">${list.map((s, i) => `<button class="sg" type="button" data-i="${i}" data-t="${esc(s.tag)}" data-reveal="scale" style="--d:${(i % 3) * 70}ms"><img src="${esc(s.img)}" alt="${esc(s.title)}" loading="lazy"><span><b>${esc(s.title)}</b><small>${esc(s.tag)}</small></span></button>`).join("") || A.empty("هنوز نمونه کاری ثبت نشده است")}</div>
        <section class="sec cta-band" data-reveal><div><h2>کار شما نمونه بعدی باشد</h2><p>محصول دلخواه را انتخاب و درخواست چاپ ثبت کنید.</p></div><a class="btn btn--sand" href="#products">مشاهده محصولات${icon("go", "ic--go")}</a></section>`;
      return {
        html,
        ready(view) {
          on(view, "click", "#s-chips .chipbtn", (e, b) => {
            $$("#s-chips .chipbtn", view).forEach((x) => x.setAttribute("aria-pressed", x === b));
            $$(".sg", view).forEach((g) => { g.hidden = !!b.dataset.t && g.dataset.t !== b.dataset.t; });
          });
          on(view, "click", ".sg", (e, b) => {
            const s = list[+b.dataset.i];
            A.modal({ title: s.title, wide: true, html: `<figure class="lightbox"><img src="${esc(s.img)}" alt="${esc(s.title)}"><figcaption>${esc(s.tag)}</figcaption></figure>` });
          });
        },
      };
    },
  });

  /* ════════ مقاله‌ها ════════ */
  const published = () => DB.db.articles.filter((a) => a.published).sort((a, b) => b.date.localeCompare(a.date));
  const artMeta = (a) => `${DB.jdate(a.date)} | ${fa(a.mins)} دقیقه مطالعه`;
  const artCard = (a, i = 0) => `<a class="ac tile" href="#article-${esc(a.id)}" data-reveal style="--d:${(i % 3) * 80}ms">
    <figure>${a.img ? `<img src="${esc(a.img)}" alt="" loading="lazy">` : ""}<span class="tagc">${esc(a.tag)}</span></figure>
    <div><h3>${esc(a.title)}</h3><p>${esc(a.excerpt)}</p><small>${artMeta(a)}</small></div></a>`;
  /* متن مقاله: «## » تیتر، «- » فهرست، بقیه خط‌ها بند */
  function prose(body) {
    const out = []; let list = null;
    const flush = () => { if (list) { out.push(`<ul>${list.join("")}</ul>`); list = null; } };
    esc(body).split("\n").forEach((line) => {
      line = line.trim();
      if (line.startsWith("- ")) { (list = list || []).push(`<li>${line.slice(2)}</li>`); return; }
      flush();
      if (line) out.push(line.startsWith("## ") ? `<h2>${line.slice(3)}</h2>` : `<p>${line}</p>`);
    });
    flush();
    return out.join("");
  }
  A.prose = prose;
  A.page("articles", {
    nav: "articles", title: "مقاله‌ها",
    render() {
      const list = published(), [first, ...rest] = list;
      return A.head({ crumbs: [home, ["مقاله‌ها"]], title: "مقاله‌ها و راهنمای چاپ", lead: "نکته‌هایی درباره کاغذ، آماده‌سازی فایل و خدمات تکمیلی که پیش از سفارش به کارتان می‌آید." })
        + (first ? `<a class="ac ac--lead tile" href="#article-${esc(first.id)}" data-reveal>
            <figure>${first.img ? `<img src="${esc(first.img)}" alt="">` : ""}</figure>
            <div><span class="tagc">${esc(first.tag)}</span><h2>${esc(first.title)}</h2><p>${esc(first.excerpt)}</p><small>${artMeta(first)}</small><span class="textlink">ادامه مطلب${icon("go")}</span></div></a>
          <div class="agrid">${rest.map(artCard).join("")}</div>` : A.empty("هنوز مقاله‌ای منتشر نشده است"));
    },
  });
  A.page("article", {
    nav: "articles", param: true,
    render(id) {
      const a = DB.db.articles.find((x) => x.id === id);
      if (!a || (!a.published && !DB.can("articles"))) return gone("این مقاله پیدا نشد", "articles", "همه مقاله‌ها");
      const more = published().filter((x) => x.id !== a.id).slice(0, 3);
      return {
        title: a.title,
        html: `<article class="art">
            <nav class="crumbs crumbs--page" aria-label="مسیر"><a href="#home">خانه</a><i>/</i><a href="#articles">مقاله‌ها</a><i>/</i><span>${esc(a.tag)}</span></nav>
            <h1>${esc(a.title)}</h1><p class="art-meta">${a.published ? "" : "<b>پیش‌نویس</b> | "}${esc(a.tag)} | ${artMeta(a)}</p>
            ${a.img ? `<figure class="art-img"><img src="${esc(a.img)}" alt=""></figure>` : ""}
            <p class="art-lead">${esc(a.excerpt)}</p>
            <div class="prose">${prose(a.body)}</div>
          </article>
          <section class="sec cta-band" data-reveal><div><h2>آماده سفارش هستید؟</h2><p>محصول را انتخاب کنید و درخواست چاپ ثبت کنید؛ مشاوره رایگان است.</p></div><a class="btn btn--sand" href="#products">مشاهده محصولات${icon("go", "ic--go")}</a></section>
          ${more.length ? `<section class="sec"><div class="sec-hd"><div><h2>مقاله‌های دیگر</h2></div><a class="textlink" href="#articles">همه مقاله‌ها${icon("go")}</a></div><div class="agrid">${more.map(artCard).join("")}</div></section>` : ""}`,
      };
    },
  });

  /* ════════ پرسش‌های رایج ════════ */
  A.page("faq", {
    nav: "", title: "پرسش‌های رایج",
    render() {
      const d = DB.db;
      return A.head({ crumbs: [home, ["پرسش‌های رایج"]], title: "پرسش‌های رایج", lead: "پاسخ پرسش‌هایی که مشتریان پیش از سفارش بیشتر می‌پرسند." }) + `
        <div class="faq-page"><div class="tile faq-box" data-reveal>${A.faqHtml(d.faqs, "faq") || A.empty("هنوز پرسشی ثبت نشده است")}</div>
          <aside class="tile help-tile" data-reveal style="--d:100ms"><h3>پاسخ خود را پیدا نکردید؟</h3><p>کارشناسان ما در ساعات کاری پاسخ‌گو هستند.</p>
            <a class="btn btn--sand" href="#contact">تماس با ما${icon("go", "ic--go")}</a></aside></div>`;
    },
  });

  /* ════════ درباره ما ════════ */
  const clientsHtml = (d) => { const cl = d.clients.map((k) => `<span class="cl" style="--h:${+k.h || 1}"><img src="${esc(k.logo)}" alt="${esc(k.name)}" loading="lazy"></span>`).join(""); return d.clients.length ? `<section class="sec tile clients" aria-label="مشتریان" data-reveal><h2>همکاری با برندهای برتر</h2><div class="marquee" style="--dur:36s"><div class="marquee-track">${cl + cl + cl + cl}</div></div></section>` : ""; };
  const expertsHtml = (d, title) => d.experts.length ? `<section class="sec"><div class="sec-hd" data-reveal><div><h2>${title}</h2><p>برای هر گروه محصول، مستقیم با کارشناس همان بخش صحبت کنید.</p></div></div><div class="exps">${d.experts.map(A.expertCard).join("")}</div></section>` : "";
  A.page("about", {
    nav: "about", title: "درباره ما",
    render() {
      const d = DB.db, ab = d.settings.about;
      return A.head({ crumbs: [home, ["درباره ما"]], title: "درباره چاپ آتیه", lead: "چاپخانه افست و تبلیغات در بورس چاپ تهران." }) + `
        <section class="about">
          <div class="tile about-text" data-reveal><h2>${esc(ab.title)}</h2><div class="prose">${nl(ab.body)}</div>
            <div class="cta-row"><a class="btn btn--teal" href="#products">مشاهده محصولات${icon("go", "ic--go")}</a><a class="btn btn--line" href="#contact">تماس با ما</a></div></div>
          <figure class="about-img" data-reveal style="--d:100ms"><img src="${S.hero.photo}" alt="دستگاه چاپ افست"><figcaption>${S.hero.chip}</figcaption></figure>
        </section>
        <section class="strip strip--flat" aria-label="چاپ آتیه در یک نگاه"><dl>${S.stats.map((s, i) => `<div data-reveal style="--d:${i * 90}ms"><dd>${A.statHtml(s)}</dd><dt>${s.label}</dt></div>`).join("")}</dl></section>
        <section class="sec"><div class="sec-hd" data-reveal><div><h2>روند کار ما</h2><p>از مشاوره تا تحویل، هفت گام روشن.</p></div></div>
          <div class="steps">${S.steps.map((s, i) => `<div class="st" data-reveal="scale" style="--d:${i * 60}ms"><span class="disp">${fa(i + 1)}</span><h3>${s.t}</h3><p>${s.d}</p></div>`).join("")}
            <a class="st st-cta" href="#products" data-reveal="scale" style="--d:420ms"><h3>از گام اول شروع کنید</h3><span class="btn btn--teal">${icon("plus")}ثبت درخواست چاپ</span></a></div></section>
        ${expertsHtml(d, "کارشناسان ما")}${clientsHtml(d)}`;
    },
  });

  /* ════════ تماس با ما ════════ */
  A.page("contact", {
    nav: "contact", title: "تماس با ما",
    render() {
      const d = DB.db, c = d.settings.contact;
      const soc = [["instagram", "اینستاگرام"], ["telegram", "تلگرام"], ["bale", "بله"], ["eitaa", "ایتا"]].filter(([k]) => c[k]);
      return A.head({ crumbs: [home, ["تماس با ما"]], title: "تماس با چاپ آتیه", lead: "برای استعلام قیمت، مشاوره یا هماهنگی بازدید از شوروم با ما در تماس باشید." }) + `
        <section class="cgrid">
          <div class="ct ct--dark" data-reveal><span class="ib">${icon("phone")}</span><h2>تلفن</h2><p class="ct-big ltr">${esc(c.phone)}</p><a class="btn btn--sand" href="tel:${esc(c.tel)}">${icon("phone")}تماس تلفنی</a></div>
          <div class="ct ct--teal" data-reveal style="--d:80ms"><span class="ib">${icon("chat")}</span><h2>واتساپ</h2><p class="ct-big ltr">+${esc(fa(c.whatsapp))}</p><a class="btn btn--white" href="https://wa.me/${esc(c.whatsapp)}" target="_blank" rel="noopener">${icon("chat")}پیام در واتساپ</a></div>
          <div class="ct tile" data-reveal style="--d:160ms"><span class="ib">${icon("clock")}</span><h2>ساعات کاری</h2>${esc(c.hours).split("\n").map((h) => `<p>${h}</p>`).join("")}</div>
          <div class="ct tile ct--w2" data-reveal><span class="ib">${icon("pin")}</span><h2>دفتر مرکزی و شوروم</h2><p>${esc(c.address)}</p>${c.workshop ? `<h2 style="margin-top:14px">کارگاه چاپ</h2><p>${esc(c.workshop)}</p>` : ""}</div>
          <div class="ct tile" data-reveal style="--d:80ms"><span class="ib">${icon("mail")}</span><h2>ایمیل</h2><p class="ltr">${esc(c.email)}</p>
            ${soc.length ? `<h2 style="margin-top:14px">شبکه‌های اجتماعی</h2><div class="socs">${soc.map(([k, l]) => `<a class="chipbtn" href="${esc(c[k])}" target="_blank" rel="noopener">${l}</a>`).join("")}</div>` : ""}</div>
        </section>
        ${expertsHtml(d, "مشاوره مستقیم با کارشناس")}
        <section class="sec cta-band" data-reveal><div><h2>می‌خواهید همین حالا سفارش دهید؟</h2><p>محصول را انتخاب کنید، فرم را پر کنید و درخواست خود را ثبت کنید.</p></div><a class="btn btn--sand" href="#products">ثبت درخواست چاپ${icon("go", "ic--go")}</a></section>`;
    },
  });
})();
