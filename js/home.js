/* چاپ آتیه — صفحه اصلی */
(function () {
  const { D, icon, fa, $, $$, fill, reduced } = A;
  const IMG = D.img, L = D.links;

  A.shell();

  /* ── قهرمان ── */
  $("#hero-photo").src = IMG + D.hero.photo;
  fill("#h-chip", D.hero.chip);
  let wi = 0;
  fill("#h-title", D.hero.lines.map((line) => line.map(([word, hi]) =>
    `<span class="w${hi ? " w--hi" : ""}"><span style="--i:${wi++}">${word}</span></span>`).join(" ")).join("<br>"));
  fill("#h-text", D.hero.text);
  fill("#h-cta", `<a class="btn btn--sand" href="#contact">${icon("chat")}مشاوره با کارشناس</a>
    <a class="btn btn--ghost-light" href="${L.products}">مشاهده محصولات${icon("go", "ic--go")}</a>`);

  /* جای هر برگه: [جابه‌جایی افقی، عمودی، چرخش، میزان واکنش به نشانگر] */
  const place = [[-1.7, .30, -18, 26], [-.86, .08, -9, 16], [0, 0, 0, 8], [.86, .08, 9, 16], [1.7, .30, 18, 26]];
  fill("#fan", D.hero.fan.map((pi, i) => {
    const p = D.products[pi], [x, y, r, k] = place[i];
    return `<figure class="fc" style="--x:${x};--y:${y};--r:${r}deg;--k:${k};--i:${i};z-index:${3 - Math.abs(i - 2)}"><img src="${IMG + p.img}" alt="نمونه چاپ ${p.name}"><span>${p.name}</span></figure>`;
  }));
  const fan = $("#fan"), hero = $("#home");
  setTimeout(() => fan.classList.add("live"), 2600);
  if (!reduced && matchMedia("(hover:hover)").matches) hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    fan.style.setProperty("--mx", ((e.clientX - r.left) / r.width - .5).toFixed(3));
    fan.style.setProperty("--my", ((e.clientY - r.top) / r.height - .5).toFixed(3));
  });

  fill("#stats", D.stats.map((s, i) => `<div data-reveal style="--d:${i * 90}ms"><dd>${A.statHtml(s)}</dd><dt>${s.label}</dt></div>`));

  /* ── شروع سریع ── */
  fill("#picks", D.products.map((p) => `<a class="pick" href="#products" data-q="${p.name}">${p.name}</a>`).join("")
    + `<a class="pick pick--all" href="${L.products}">همه محصولات${icon("go")}</a>`);
  fill("#help-cta", `${icon("chat")}پیام در واتساپ`); $("#help-cta").href = D.contact.whatsapp;

  /* ── محصولات: فیلتر دسته + جستجوی نوار بالا ── */
  fill("#all-products", `مشاهده همه محصولات${icon("go", "ic--go")}`); $("#all-products").href = L.products;
  fill("#p-chips", [`<button class="chipbtn" aria-pressed="true" data-cat="all">همه</button>`]
    .concat(D.cats.map((c, i) => `<button class="chipbtn" aria-pressed="false" data-cat="${i}">${c}</button>`)));
  fill("#grid", D.products.map((p) => `
    <a class="pc" href="${L.products}" data-cat="${p.cat}" data-name="${p.name} ${p.desc}">
      <figure><img src="${IMG + p.img}" alt="نمونه چاپ ${p.name}" loading="lazy"><span class="pc-go" aria-hidden="true">مشاهده و ثبت درخواست${icon("go")}</span></figure>
      <div class="pc-hd"><h3>${p.name}</h3><span class="pc-min">از ${fa(p.min)} عدد</span></div>
      <p>${p.desc}</p>
    </a>`).join("")
    + `<a class="pc more" href="${L.products}" data-cat="more" data-name=""><div><span class="disp">+${fa(150)}</span><small>محصول چاپی دیگر</small></div><b>مشاهده همه محصولات${icon("go")}</b></a>
       <div class="empty" hidden><b>محصولی با این نام پیدا نشد</b>نام دیگری را امتحان کنید یا دسته «همه» را انتخاب کنید.</div>`);

  const q = $("#q"), grid = $("#grid");
  let cat = "all";
  function filter() {
    const term = q.value.trim(); let n = 0;
    $$(".pc", grid).forEach((c) => {
      const more = c.dataset.cat === "more";
      const show = more || ((cat === "all" || c.dataset.cat === cat) && (!term || c.dataset.name.includes(term)));
      if (show && !more) n++;
      if (c.hidden === show) { c.hidden = !show; if (show) { c.style.animation = "none"; c.offsetWidth; c.style.animation = ""; } }
    });
    $(".empty", grid).hidden = n > 0;
  }
  const setCat = (c) => { cat = c; $$("#p-chips .chipbtn").forEach((x) => x.setAttribute("aria-pressed", x.dataset.cat === c)); filter(); };
  $$("#p-chips .chipbtn").forEach((b) => b.addEventListener("click", () => setCat(b.dataset.cat)));
  q.addEventListener("input", filter);
  q.addEventListener("keydown", (e) => { if (e.key === "Enter") $("#products").scrollIntoView(); });
  $$(".pick[data-q]").forEach((p) => p.addEventListener("click", () => { q.value = p.dataset.q; setCat("all"); }));

  /* ── مراحل ── */
  fill("#steps", D.steps.map((s, i) => `<div class="st" data-reveal="scale" style="--d:${i * 70}ms"><span class="disp">${fa(i + 1)}</span><h3>${s.t}</h3><p>${s.d}</p></div>`).join("")
    + `<a class="st st-cta" href="#contact" data-reveal="scale" style="--d:490ms"><h3>از گام اول شروع کنید</h3><span class="btn btn--teal">${icon("chat")}مشاوره رایگان</span></a>`);

  /* ── نمونه کارها ── */
  fill("#all-samples", `مشاهده همه نمونه کارها${icon("go", "ic--go")}`); $("#all-samples").href = L.samples;
  const spans = ["w2 h2", "", "h2", "", "", "w2", "", "w2", ""];
  fill("#mosaic", D.samples.map((s, i) => `<figure class="mz ${spans[i] || ""}" tabindex="0" data-reveal="scale" style="--d:${(i % 4) * 70}ms"><img src="${IMG + s.img}" alt="${s.title}" loading="lazy"><figcaption>${s.title}</figcaption></figure>`).join("")
    + `<a class="mz-more" href="${L.samples}" data-reveal="scale" style="--d:140ms"><span class="disp">نمونه‌های بیشتر</span><b>همه نمونه کارها${icon("go")}</b></a>`);

  /* ── مشتریان ── */
  const cl = D.clients.map((c) => `<span class="cl" style="--h:${c.h}"><img src="${c.logo}" alt="${c.name}" loading="lazy"></span>`).join("");
  fill("#clients", cl + cl + cl + cl);

  /* ── مقاله‌ها و پرسش‌ها (سبک) ── */
  fill("#all-articles", `همه مقاله‌ها${icon("go")}`); $("#all-articles").href = L.articles;
  fill("#art-list", D.articles.map((a) => `<a class="al" href="${L.articles}"><b>${a.title}</b><small>${a.tag} | ${a.date} | ${fa(a.mins)} دقیقه مطالعه</small>${icon("go")}</a>`));
  fill("#all-faq", `همه پرسش‌ها${icon("go")}`); $("#all-faq").href = L.faq;
  fill("#faq-list", A.faqHtml(D.faqs));

  /* ── تماس ── */
  const c = D.contact;
  fill("#c-cta", `<a class="btn btn--sand" href="${c.tel}">${icon("phone")}<span class="ltr">${c.phone}</span></a>
    <a class="btn btn--ghost-light" href="${c.whatsapp}">${icon("chat")}پیام در واتساپ</a>`);
  fill("#c-info", `
    <li><span class="ib">${icon("pin")}</span><div><b>دفتر مرکزی و شوروم</b><span>${c.address}</span></div></li>
    <li><span class="ib">${icon("clock")}</span><div><b>ساعات کاری</b>${c.hours.map(([d, h]) => `<span>${d}: ${h}</span>`).join("")}</div></li>
    <li><span class="ib">${icon("mail")}</span><div><b>ایمیل</b><span class="ltr">${c.email}</span></div></li>`);

  A.init();
})();
