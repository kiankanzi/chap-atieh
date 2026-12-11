/* چاپ آتیه — ابزارها و قاب مشترک همه صفحه‌ها (نوار کناری، نوار بالا، نوار پایین، فوتر) */
(function () {
  const D = window.ATIEH;

  const icons = {
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    go: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chat: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    reg: '<circle cx="12" cy="12" r="6"/><path d="M12 2v20M2 12h20"/>',
  };
  const icon = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${icons[n] || ""}</svg>`;
  const fa = (v) => String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fill = (sel, html) => { const el = $(sel); if (el) el.innerHTML = Array.isArray(html) ? html.join("") : html; return el; };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* عدد شمارنده: در HTML مقدار نهایی نوشته می‌شود و هنگام دیده‌شدن از صفر می‌شمارد */
  const statHtml = (s) => s.text ? s.text : `<span data-count="${s.n}" data-pre="${s.pre}" data-suf="${s.suf}">${s.pre}${fa(s.n)}${s.suf}</span>`;

  const faqHtml = (list) => list.map((f, i) => `
    <div class="faq-item">
      <h3><button class="faq-q" aria-expanded="false" aria-controls="faq-a-${i}"><span>${f.q}</span><span class="faq-ic">${icon("plus")}</span></button></h3>
      <div class="faq-a" id="faq-a-${i}" role="region"><div><p>${f.a}</p></div></div>
    </div>`).join("");

  /* قاب سایت را در جایگاه‌های #side ،#topbar ،#tabbar و #footer می‌سازد */
  function shell() {
    const c = D.contact;
    fill("#side", `
      <a class="side-logo" href="#home" aria-label="${D.brand.name}"><img src="${D.brand.logo}" alt=""></a>
      <nav aria-label="منوی اصلی">${D.nav.map((n) => `<a class="sn" href="${n.href}" data-spy="${n.spy}"><span>${icon(n.icon)}</span>${n.label}</a>`).join("")}</nav>
      <a class="side-user" href="${D.links.login}"><span>${icon("user")}</span>ورود</a>`);
    fill("#topbar", `
      <a class="top-logo" href="#home"><img src="${D.brand.logo}" alt=""><span>${D.brand.name}</span></a>
      <label class="search"><span class="sr-only">جستجو در محصولات</span>
        <input type="search" id="q" placeholder="جستجو در محصولات؛ مثلاً کاتالوگ" autocomplete="off">${icon("search")}</label>
      <span class="top-sp"></span>
      <a class="top-tel" href="${c.tel}" aria-label="تماس تلفنی">${icon("phone")}<b class="ltr">${c.phone}</b></a>
      <a class="btn btn--teal" href="${D.links.login}">${icon("user")}<span>ورود / ثبت‌نام</span></a>`);
    fill("#tabbar", D.nav.filter((n) => n.tab).map((n) => `<a class="tb" href="${n.href}" data-spy="${n.spy}">${icon(n.icon)}${n.label}</a>`));
    fill("#footer", `<span>© ۱۴۰۵ چاپخانه ${D.brand.name}. تمامی حقوق محفوظ است.</span>
      <nav aria-label="دسترسی سریع">${D.nav.slice(1).map((n) => `<a href="${n.href}">${n.label}</a>`).join("")}</nav>`);
  }

  /* رفتارهای مشترک؛ پس از ساخته‌شدن صفحه صدا زده می‌شود */
  function init() {
    document.documentElement.classList.add("js");

    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target; el.classList.add("is-in"); io.unobserve(el);
      /* پس از پایان ورود، ویژگی برداشته می‌شود تا با انیمیشن‌های هاور تداخل نکند */
      setTimeout(() => { el.removeAttribute("data-reveal"); el.classList.remove("is-in"); }, 2200);
    }), { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });
    $$("[data-reveal]").forEach((el) => io.observe(el));

    const cio = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      if (reduced) return;
      const el = e.target, n = +el.dataset.count, pre = el.dataset.pre || "", suf = el.dataset.suf || "";
      const t0 = performance.now(), dur = 1400;
      const tick = (t) => {
        const p = clamp((t - t0) / dur);
        el.textContent = pre + fa(Math.round(n * (1 - Math.pow(1 - p, 3)))) + suf;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: 0.6 });
    $$("[data-count]").forEach((el) => cio.observe(el));

    $$(".faq-q").forEach((b) => b.addEventListener("click", () => {
      const item = b.closest(".faq-item"), open = !item.classList.contains("open");
      $$(".faq-item.open").forEach((o) => { o.classList.remove("open"); $(".faq-q", o).setAttribute("aria-expanded", "false"); });
      if (open) { item.classList.add("open"); b.setAttribute("aria-expanded", "true"); }
    }));

    /* نشان‌دادن بخش فعلی در نوار کناری و نوار پایین */
    const ids = [...new Set($$("[data-spy]").map((a) => a.dataset.spy))].filter((id) => document.getElementById(id));
    const order = ids.map((id) => document.getElementById(id)).sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1);
    const spy = () => {
      let cur = order[0];
      order.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight * 0.4) cur = el; });
      $$("[data-spy]").forEach((a) => a.classList.toggle("on", !!cur && a.dataset.spy === cur.id));
    };
    addEventListener("scroll", spy, { passive: true }); spy();

    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add("ready")));
  }

  window.A = { D, icon, fa, $, $$, fill, clamp, reduced, statHtml, faqHtml, shell, init };
})();
