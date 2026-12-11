/* چاپ آتیه — محتوای مشترک و رفتارهای پایه برای هر سه طرح صفحه اصلی */
(function () {
  const IMG = "../assets/img/";

  const icons = {
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    go: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    corner: '<path d="M17 17 7 7M7 17V7h10"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chat: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    prev: '<path d="m9 18 6-6-6-6"/>',
    next: '<path d="m15 18-6-6 6-6"/>',
    reg: '<circle cx="12" cy="12" r="6"/><path d="M12 2v20M2 12h20"/>',
  };
  const icon = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${icons[n] || ""}</svg>`;

  const fa = (v) => String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);

  const A = {
    icon, fa, IMG,
    brand: { name: "چاپ آتیه", tag: "چاپ افست و تبلیغات", logo: "../assets/logo.png" },
    contact: {
      phone: "۰۲۱-۳۶۰۵۸۷۲۸", tel: "tel:+982136058728",
      whatsapp: "https://wa.me/989101876181",
      email: "printatieh@gmail.com",
      address: "تهران، خیابان جمهوری، نرسیده به ظهیرالاسلام، کوچه مراغه، پلاک ۱۴",
      hours: [["شنبه تا چهارشنبه", "۹:۰۰ تا ۱۷:۰۰"], ["پنج‌شنبه", "۹:۰۰ تا ۱۳:۰۰"]],
    },
    nav: [
      ["#products", "محصولات", "grid"],
      ["#samples", "نمونه کارها", "image"],
      ["#articles", "مقاله‌ها", "book"],
      ["#process", "مراحل چاپ", "reg"],
      ["#faq", "سوالات متداول", "info"],
      ["#contact", "تماس با ما", "phone"],
    ],
    hero: {
      chip: "چاپ افست اختصاصی با دستگاه‌های هایدلبرگ",
      lines: ["از ایده تا چاپ،", "رنگ دقیق", "و تحویل به‌موقع"],
      text: "کاتالوگ، بروشور، ست اداری، جعبه، شاپینگ بگ و لیبل را با مشاوره رایگان کارشناس، ماکت اولیه و نظارت مستقیم بر رنگ سفارش دهید. ارسال به سراسر ایران.",
    },
    stats: [
      { n: 20, pre: "+", suf: " سال", label: "سابقه در بورس چاپ" },
      { n: 150, pre: "+", suf: "", label: "محصول چاپی" },
      { text: "رایگان", label: "مشاوره و کارشناسی اولیه" },
    ],
    cats: ["تبلیغاتی و بازاریابی", "اداری و مالی", "بسته‌بندی", "لیبل و اقلام ویژه"],
    products: [
      { name: "کاتالوگ", desc: "سیمی، منگنه‌ای و چسب گرم در قطع A4، A5 و خشتی", min: 500, img: "catalog.webp", cat: 0 },
      { name: "بروشور", desc: "دولت، سه‌لت و آکاردئونی با برش و خط‌تای اختصاصی", min: 500, img: "brochure.jpg", cat: 0 },
      { name: "جعبه و بسته‌بندی", desc: "جعبه مقوایی، کشویی و لوکس با طلاکوب و یووی موضعی", min: 500, img: "packaging.png", cat: 2 },
      { name: "شاپینگ بگ", desc: "ساک دستی کرافت و گلاسه با دسته طنابی یا روبانی", min: 500, img: "shopping-bag.png", cat: 2 },
      { name: "ست اداری", desc: "سربرگ، پاکت، کارت ویزیت و فولدر با هویت یکپارچه", min: 1000, img: "office-set.jpg", cat: 1 },
      { name: "لیبل و برچسب", desc: "لیبل کاغذی و PVC مقاوم در برابر رطوبت و حرارت", min: 1000, img: "labels.jpg", cat: 3 },
      { name: "پوستر", desc: "چاپ پوستر تبلیغاتی در ابعاد متنوع با کاغذ گلاسه", min: 500, img: "poster.webp", cat: 0 },
      { name: "تقویم رومیزی", desc: "تقویم رومیزی اختصاصی با پایه مقوایی و صفحات رنگی", min: 500, img: "calendar.jpg", cat: 0 },
      { name: "دفتر یادداشت", desc: "دفتر یادداشت تبلیغاتی با جلد اختصاصی و صحافی متنوع", min: 500, img: "notebook.jpeg", cat: 0 },
    ],
    steps: [
      { t: "مشاوره رایگان", d: "نیازتان را می‌شنویم و کاغذ، قطع و خدمات تکمیلی مناسب را پیشنهاد می‌دهیم." },
      { t: "برآورد و پیش‌فاکتور", d: "بر اساس تیراژ و مشخصات سفارش، پیش‌فاکتور شفاف دریافت می‌کنید." },
      { t: "بررسی فنی و ماکت", d: "فایل شما از نظر فنی بررسی و ماکت اولیه برای تأیید آماده می‌شود." },
      { t: "لیتوگرافی و زینک", d: "پس از تأیید ماکت، زینک‌های چاپ ساخته می‌شود." },
      { t: "چاپ افست", d: "چاپ با دستگاه هایدلبرگ و نظارت مستقیم بر رنگ انجام می‌شود." },
      { t: "خدمات تکمیلی", d: "سلفون، یووی، طلاکوب، برش و صحافی طبق سفارش شما." },
      { t: "بسته‌بندی و ارسال", d: "سفارش بسته‌بندی و به سراسر ایران ارسال می‌شود." },
    ],
    sampleTags: ["بسته‌بندی", "تبلیغاتی", "اداری", "خدمات تکمیلی"],
    samples: [
      { title: "جعبه تبلیغاتی پپسی", tag: 0, img: "packaging.png" },
      { title: "بروشور سه‌لت", tag: 1, img: "brochure.jpg" },
      { title: "شاپینگ بگ نامی خودرو", tag: 0, img: "shopping-bag.png" },
      { title: "طلاکوب روی مقوای مشکی", tag: 3, img: "labels.jpg" },
      { title: "ست اداری", tag: 2, img: "office-set.jpg" },
      { title: "کاتالوگ سیمی شرکتی", tag: 1, img: "catalog.webp" },
      { title: "تقویم رومیزی ۱۴۰۵", tag: 1, img: "calendar.webp" },
      { title: "پوستر تاشو", tag: 1, img: "poster.webp" },
      { title: "دفتر یادداشت و ماگ تبلیغاتی", tag: 1, img: "notebook.jpeg" },
    ],
    articles: [
      { title: "چاپ افست یا دیجیتال؛ کدام برای سفارش شما مناسب‌تر است؟", excerpt: "تیراژ، زمان تحویل و دقت رنگ سه عاملی هستند که روش چاپ را تعیین می‌کنند. در این راهنما هر دو روش را کنار هم می‌گذاریم.", tag: "راهنمای چاپ", date: "۱۲ آذر ۱۴۰۵", mins: 6, img: "hero-press.webp" },
      { title: "راهنمای انتخاب گرماژ کاغذ برای کاتالوگ و بروشور", excerpt: "گلاسه ۱۳۵ یا ۲۵۰ گرم؟ تفاوت را در دست و در هزینه ببینید.", tag: "کاغذ و مقوا", date: "۳ آذر ۱۴۰۵", mins: 4, img: "catalog.webp" },
      { title: "فایل خود را چطور برای چاپ آماده کنیم؟", excerpt: "حالت رنگ CMYK، حاشیه برش و رزولوشن مناسب، به زبان ساده.", tag: "آماده‌سازی فایل", date: "۲۴ آبان ۱۴۰۵", mins: 5, img: "brochure.jpg" },
      { title: "طلاکوب، یووی موضعی و سلفون؛ خدمات تکمیلی را بشناسید", excerpt: "هر کدام چه جلوه‌ای می‌دهد و برای چه محصولی مناسب است.", tag: "خدمات تکمیلی", date: "۱۵ آبان ۱۴۰۵", mins: 7, img: "labels.jpg" },
    ],
    faqs: [
      { q: "چگونه سفارش چاپ خود را ثبت کنم؟", a: "محصول مورد نظر را انتخاب کنید، فرم درخواست را پر کنید و فایل خود را بفرستید. کارشناس ما پس از بررسی با شما تماس می‌گیرد و پیش‌فاکتور می‌دهد." },
      { q: "حداقل تیراژ چاپ افست چقدر است؟", a: "برای بیشتر محصولات از ۵۰۰ عدد و برای ست اداری و لیبل از ۱۰۰۰ عدد شروع می‌شود." },
      { q: "آیا قبل از سفارش می‌توانم نمونه کار و کاغذ را ببینم؟", a: "بله. در شوروم خیابان جمهوری می‌توانید نمونه‌های چاپ‌شده و انواع کاغذ و مقوا را از نزدیک ببینید." },
      { q: "سفارش‌ها چند روزه تحویل داده می‌شوند؟", a: "بسته به محصول، از ۲ تا ۱۵ روز کاری. زمان هر محصول در صفحه همان محصول نوشته شده است." },
      { q: "آیا چاپ‌ها گارانتی کیفیت دارند؟", a: "هر سفارش پیش از تحویل کنترل کیفیت می‌شود. اگر نتیجه با ماکت تأییدشده مغایرت داشته باشد، آن را بررسی و جبران می‌کنیم." },
      { q: "آیا خدمات طراحی هم ارائه می‌دهید؟", a: "بله. هنگام ثبت درخواست گزینه «نیاز به طراحی دارم» را انتخاب کنید تا طراح ما با شما هماهنگ شود." },
    ],
    clients: ["کوکاکولا", "پپسی", "نامی خودرو", "جوجو", "سداد"],
  };

  A.$ = (s, r = document) => r.querySelector(s);
  A.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  A.fill = (sel, html) => { const el = A.$(sel); if (el) el.innerHTML = Array.isArray(html) ? html.join("") : html; return el; };
  A.clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  A.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  A.faqHtml = () => A.faqs.map((f, i) => `
    <div class="faq-item" data-reveal style="--d:${i * 60}ms">
      <h3><button class="faq-q" aria-expanded="false" aria-controls="faq-a-${i}"><span>${f.q}</span><span class="faq-ic">${icon("plus")}</span></button></h3>
      <div class="faq-a" id="faq-a-${i}" role="region"><div><p>${f.a}</p></div></div>
    </div>`).join("");

  A.statHtml = (s) => s.text ? s.text : `<span data-count="${s.n}" data-pre="${s.pre}" data-suf="${s.suf}">${s.pre}${fa(s.n)}${s.suf}</span>`;

  /* رفتارهای مشترک؛ پس از ساخته‌شدن صفحه صدا زده می‌شود */
  A.init = function () {
    document.documentElement.classList.add("js");

    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target; el.classList.add("is-in"); io.unobserve(el);
      /* پس از پایان ورود، ویژگی برداشته می‌شود تا با انیمیشن‌های هاور تداخل نکند */
      setTimeout(() => { el.removeAttribute("data-reveal"); el.classList.remove("is-in"); }, 2200);
    }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    A.$$("[data-reveal]").forEach((el) => io.observe(el));

    const cio = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      const el = e.target, n = +el.dataset.count, pre = el.dataset.pre || "", suf = el.dataset.suf || "";
      if (A.reduced) return;
      const t0 = performance.now(), dur = 1400;
      const tick = (t) => {
        const p = A.clamp((t - t0) / dur), v = Math.round(n * (1 - Math.pow(1 - p, 3)));
        el.textContent = pre + fa(v) + suf;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: 0.6 });
    A.$$("[data-count]").forEach((el) => cio.observe(el));

    A.$$(".faq-q").forEach((b) => b.addEventListener("click", () => {
      const item = b.closest(".faq-item"), open = !item.classList.contains("open");
      A.$$(".faq-item.open").forEach((o) => { o.classList.remove("open"); A.$(".faq-q", o).setAttribute("aria-expanded", "false"); });
      if (open) { item.classList.add("open"); b.setAttribute("aria-expanded", "true"); }
    }));

    const onScroll = () => document.body.classList.toggle("scrolled", scrollY > 24);
    addEventListener("scroll", onScroll, { passive: true }); onScroll();

    A.$$("[data-menu-toggle]").forEach((b) => b.addEventListener("click", () => {
      const on = document.body.classList.toggle("menu-open");
      A.$$("[data-menu-toggle]").forEach((x) => x.setAttribute("aria-expanded", on));
    }));
    A.$$("[data-menu] a").forEach((a) => a.addEventListener("click", () => document.body.classList.remove("menu-open")));
    addEventListener("keydown", (e) => { if (e.key === "Escape") document.body.classList.remove("menu-open"); });

    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add("ready")));
  };

  window.A = A;
})();
