/* چاپ آتیه — صفحه اصلی */
(function () {
  const { S, DB, icon, fa, $, $$, esc, on, reduced } = A;

  A.page("home", {
    nav: "home",
    render() {
      const d = DB.db, c = d.settings.contact, H = S.hero;
      const active = d.products.filter((p) => p.active);
      const feat = d.settings.featuredProducts.map(DB.product).filter((p) => p && p.active);
      const fanP = H.fan.map(DB.product).filter((p) => p && p.active && p.images[0]);
      active.forEach((p) => { if (fanP.length < 5 && p.images[0] && !fanP.includes(p)) fanP.push(p); });
      const cats = (d.filters[0] || { options: [] }), samples = d.samples.filter((s) => s.featured).slice(0, 9);
      const arts = d.articles.filter((a) => a.published).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
      const wa = "https://wa.me/" + esc(c.whatsapp);
      let wi = 0;
      /* جای هر برگه: [جابه‌جایی افقی، عمودی، چرخش، میزان واکنش به نشانگر] */
      const place = [[-1.7, .30, -18, 26], [-.86, .08, -9, 16], [0, 0, 0, 8], [.86, .08, 9, 16], [1.7, .30, 18, 26]].slice(0, fanP.length);
      const spans = ["w2 h2", "", "h2", "", "", "w2", "", "w2", ""];
      const cl = d.clients.map((k) => `<span class="cl" style="--h:${+k.h || 1}"><img src="${esc(k.logo)}" alt="${esc(k.name)}" loading="lazy"></span>`).join("");

      const html = `
    <section class="hero" id="hero">
      <div class="hero-bg" aria-hidden="true"><img class="hero-photo" src="${H.photo}" alt=""><span class="hero-shade"></span><span class="blob blob--a"></span><span class="blob blob--b"></span></div>
      <p class="hero-chip hero-fade" style="--d:200ms"><i></i><span>${H.chip}</span></p>
      <h1>${H.lines.map((line) => line.map(([w, hi]) => `<span class="w${hi ? " w--hi" : ""}"><span style="--i:${wi++}">${w}</span></span>`).join(" ")).join("<br>")}</h1>
      <p class="hero-lead hero-fade" style="--d:900ms">${H.text}</p>
      <div class="cta-row hero-fade" style="--d:1050ms">
        <a class="btn btn--sand" href="#contact">${icon("chat")}مشاوره با کارشناس</a>
        <a class="btn btn--ghost-light" href="#products">مشاهده محصولات${icon("go", "ic--go")}</a>
      </div>
      <div class="fan" id="fan">${fanP.map((p, i) => { const [x, y, r, k] = place[i]; return `<a class="fc" href="#product-${esc(p.id)}" style="--x:${x};--y:${y};--r:${r}deg;--k:${k};--i:${i};z-index:${3 - Math.abs(i - 2)}"><img src="${esc(p.images[0])}" alt="نمونه چاپ ${esc(p.name)}"><span>${esc(p.name)}</span></a>`; }).join("")}</div>
    </section>

    <section class="strip" aria-label="چاپ آتیه در یک نگاه"><dl>${S.stats.map((s, i) => `<div data-reveal style="--d:${i * 90}ms"><dd>${A.statHtml(s)}</dd><dt>${s.label}</dt></div>`).join("")}</dl></section>

    <section class="duo-start">
      <div class="tile t-start" data-reveal><h2>چه چیزی می‌خواهید چاپ کنید؟</h2>
        <div class="picks">${active.slice(0, 12).map((p) => `<a class="pick" href="#product-${esc(p.id)}">${esc(p.name)}</a>`).join("")}<a class="pick pick--all" href="#products">همه محصولات${icon("go")}</a></div></div>
      <div class="t-help" data-reveal style="--d:100ms">
        <div><h2>مشاوره رایگان با کارشناس</h2><p>پیش از سفارش، درباره کاغذ، قطع و خدمات تکمیلی بپرسید.</p></div>
        <a class="btn btn--white" href="${wa}" target="_blank" rel="noopener">${icon("chat")}پیام در واتساپ</a>
      </div>
    </section>

    <section class="sec">
      <div class="sec-hd" data-reveal>
        <div><h2>پرفروش‌ترین محصولات چاپی</h2><p>محبوب‌ترین سفارش‌های مشتریان ما. فهرست کامل را در صفحه محصولات ببینید.</p></div>
        <a class="btn btn--ink" href="#products">مشاهده همه محصولات${icon("go", "ic--go")}</a>
      </div>
      ${cats.options.length ? `<div class="sec-tools" data-reveal><div class="chips" id="p-chips" role="group" aria-label="${esc(cats.name)}">
        <button class="chipbtn" aria-pressed="true" data-cat="">همه</button>${cats.options.map((o) => `<button class="chipbtn" aria-pressed="false" data-cat="${esc(o.id)}">${esc(o.label)}</button>`).join("")}</div></div>` : ""}
      <div class="grid" id="grid">${feat.map((p) => A.productCard(p).replace('<a class="pc"', `<a class="pc" data-cat="${esc((p.filters[cats.id] || []).join(" "))}"`)).join("")}
        <a class="pc more" href="#products"><div><span class="disp">${fa(active.length)}</span><small>محصول چاپی در فهرست کامل</small></div><b>مشاهده همه محصولات${icon("go")}</b></a>
      </div>
    </section>

    <section class="sec">
      <div class="sec-hd" data-reveal><div><h2>از مشاوره تا تحویل، در ۷ گام</h2><p>در هر گام می‌دانید سفارش‌تان کجاست و قدم بعدی چیست.</p></div></div>
      <div class="steps">${S.steps.map((s, i) => `<div class="st" data-reveal="scale" style="--d:${i * 70}ms"><span class="disp">${fa(i + 1)}</span><h3>${s.t}</h3><p>${s.d}</p></div>`).join("")}
        <a class="st st-cta" href="#products" data-reveal="scale" style="--d:490ms"><h3>از گام اول شروع کنید</h3><span class="btn btn--teal">${icon("plus")}ثبت درخواست چاپ</span></a></div>
    </section>

    <section class="sec">
      <div class="sec-hd" data-reveal>
        <div><h2>نمونه کارهای چاپ‌شده</h2><p>چند نمونه از سفارش‌های تحویل‌شده. بقیه را در صفحه نمونه کارها ببینید.</p></div>
        <a class="btn btn--ink" href="#samples">مشاهده همه نمونه کارها${icon("go", "ic--go")}</a>
      </div>
      <div class="mosaic">${samples.map((s, i) => `<a class="mz ${spans[i] || ""}" href="#samples" data-reveal="scale" style="--d:${(i % 4) * 70}ms"><img src="${esc(s.img)}" alt="${esc(s.title)}" loading="lazy"><span class="cap">${esc(s.title)}</span></a>`).join("")}
        <a class="mz-more" href="#samples" data-reveal="scale" style="--d:140ms"><span class="disp">نمونه‌های بیشتر</span><b>همه نمونه کارها${icon("go")}</b></a></div>
    </section>

    ${d.clients.length ? `<section class="sec tile clients" aria-label="مشتریان" data-reveal>
      <h2>همکاری با برندهای برتر</h2>
      <div class="marquee" style="--dur:36s"><div class="marquee-track">${cl + cl + cl + cl}</div></div>
    </section>` : ""}

    <section class="sec lite">
      <div class="lite-tile" data-reveal>
        <div class="lite-hd"><h2>تازه‌ترین مقاله‌ها</h2><a class="textlink" href="#articles">همه مقاله‌ها${icon("go")}</a></div>
        <div>${arts.map((a) => `<a class="al" href="#article-${esc(a.id)}"><b>${esc(a.title)}</b><small>${esc(a.tag)} | ${DB.jdate(a.date)} | ${fa(a.mins)} دقیقه مطالعه</small>${icon("go")}</a>`).join("")}</div>
      </div>
      <div class="lite-tile" data-reveal style="--d:100ms">
        <div class="lite-hd"><h2>پرسش‌های رایج</h2><a class="textlink" href="#faq">همه پرسش‌ها${icon("go")}</a></div>
        <div>${A.faqHtml(d.faqs.slice(0, 4), "hfaq")}</div>
      </div>
    </section>

    <section class="sec contact" data-reveal>
      <div>
        <h2>سفارش و استعلام قیمت</h2>
        <p>برای استعلام قیمت یا هماهنگی بازدید از شوروم، تماس بگیرید یا در واتساپ پیام دهید.</p>
        <div class="cta-row">
          <a class="btn btn--sand" href="tel:${esc(c.tel)}">${icon("phone")}<span class="ltr">${esc(c.phone)}</span></a>
          <a class="btn btn--ghost-light" href="${wa}" target="_blank" rel="noopener">${icon("chat")}پیام در واتساپ</a>
          <a class="btn btn--ghost-light" href="#contact">همه راه‌های تماس${icon("go", "ic--go")}</a>
        </div>
      </div>
      <ul class="info">
        <li><span class="ib">${icon("pin")}</span><div><b>دفتر مرکزی و شوروم</b><span>${esc(c.address)}</span></div></li>
        <li><span class="ib">${icon("clock")}</span><div><b>ساعات کاری</b>${esc(c.hours).split("\n").map((h) => `<span>${h}</span>`).join("")}</div></li>
        <li><span class="ib">${icon("mail")}</span><div><b>ایمیل</b><span class="ltr">${esc(c.email)}</span></div></li>
      </ul>
    </section>`;

      return {
        html,
        ready(view) {
          const hero = $("#hero", view), fan = $("#fan", view);
          requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add("go")));
          setTimeout(() => fan.classList.add("live"), 2600);
          if (!reduced && matchMedia("(hover:hover)").matches) hero.addEventListener("pointermove", (e) => {
            const r = hero.getBoundingClientRect();
            fan.style.setProperty("--mx", ((e.clientX - r.left) / r.width - .5).toFixed(3));
            fan.style.setProperty("--my", ((e.clientY - r.top) / r.height - .5).toFixed(3));
          });
          on(view, "click", "#p-chips .chipbtn", (e, b) => {
            const cat = b.dataset.cat;
            $$("#p-chips .chipbtn", view).forEach((x) => x.setAttribute("aria-pressed", x === b));
            $$("#grid .pc[data-cat]", view).forEach((c) => {
              const show = !cat || c.dataset.cat.split(" ").includes(cat);
              if (c.hidden === show) { c.hidden = !show; if (show) { c.style.animation = "none"; c.offsetWidth; c.style.animation = ""; } }
            });
          });
        },
      };
    },
  });
})();
