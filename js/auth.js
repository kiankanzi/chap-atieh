/* چاپ آتیه — ورود با کد یک‌بارمصرف و تکمیل مشخصات.
   حالت زنده: کد را سرور با پنل پیامک می‌فرستد و خودش بررسی می‌کند (پوشه api).
   حالت نمایشی: کد در همین صفحه ساخته و نشان داده می‌شود. */
(function () {
  const { S, DB, icon, fa, en, $, esc, on } = A;

  A.profileFields = [
    { id: "first", type: "text", label: "نام", required: true, half: true },
    { id: "last", type: "text", label: "نام خانوادگی", required: true, half: true },
    { id: "gender", type: "radio", label: "جنسیت", required: true, options: ["زن", "مرد", "ترجیح می‌دهم نگویم"] },
    { id: "dob", type: "date", label: "تاریخ تولد", required: true, past: true },
    { id: "email", type: "email", label: "ایمیل", half: true, placeholder: "name@example.com" },
    { id: "company", type: "text", label: "نام شرکت یا کسب‌وکار", half: true },
    { id: "city", type: "text", label: "شهر", half: true },
    { id: "address", type: "text", label: "نشانی و کد پستی", half: true },
  ];
  const phoneField = { id: "phone", type: "tel", label: "شماره موبایل", required: true, placeholder: "۰۹۱۲۰۰۰۰۰۰۰", check: (v) => /^09\d{9}$/.test(v) ? "" : "شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود." };
  A.phoneField = phoneField;

  A.logout = async function () {
    if (DB.live) {
      /* سرور نشست را می‌بندد؛ سپس محتوای سایت دوباره از نگاه بازدیدکننده خوانده می‌شود */
      const staff = DB.isStaff();
      await A.api("auth/logout", {});
      DB.forget(); if (staff) await DB.pull("site", 0);
    } else { DB.db.session = null; DB.save(); }
    A.shell();
    A.toast("از حساب خود خارج شدید."); A.go("home");
  };
  on(document, "click", "[data-logout]", () => A.logout());

  A.page("login", {
    nav: "login", title: "ورود",
    render() {
      const d = DB.db;
      const LIVE = DB.live;
      let user = DB.me(), step = user ? "profile" : "phone", phone = "", code = "", timer = 0;
      let digits = LIVE ? (window.ATIEH_CONFIG.digits || 5) : 5, wait = 60, pending = false;
      const finish = () => {
        const to = A.returnTo || (DB.isStaff(user) ? "admin" : "panel"); A.returnTo = "";
        A.toast(`خوش آمدید${user.first ? "، " + user.first : ""}.`); A.go(to, true);
      };
      if (user && user.profileDone) { finish(); return null; }

      return {
        html: `<section class="auth">
            <div class="auth-art"><img src="${S.hero.photo}" alt=""><div>
              <h2>پنل کاربری چاپ آتیه</h2>
              <ul><li>${icon("check")}ثبت درخواست چاپ و بارگذاری فایل</li><li>${icon("check")}دیدن پیش‌فاکتور و وضعیت هر سفارش</li><li>${icon("check")}تاریخچه سفارش‌ها و سفارش دوباره با یک کلیک</li></ul></div></div>
            <div class="auth-card tile" id="auth"></div></section>`,
        ready(view) {
          const box = $("#auth", view);
          A.onLeave = () => clearInterval(timer);

          function draw() {
            clearInterval(timer);
            if (step === "phone") {
              const demo = S.roles.map((r) => [r, d.users.find((u) => u.role === r.id)]).filter(([, u]) => u);
              box.innerHTML = `<span class="auth-step">گام ۱ از ۲</span><h1>ورود یا ثبت‌نام</h1>
                <p class="lead">شماره موبایل خود را وارد کنید تا کد تأیید برایتان پیامک شود.</p>
                <form id="f-phone" novalidate>${A.fieldHtml(phoneField, phone ? fa(phone) : "", "lg")}
                  <button class="btn btn--teal btn--lg" type="submit">دریافت کد تأیید${icon("go", "ic--go")}</button></form>
                ${LIVE ? "" : `<div class="demo"><b>${icon("info")}حساب‌های نمایشی</b><p>برای دیدن سایت از نگاه هر نقش، روی یکی بزنید. هر شماره دیگری هم یک مشتری تازه می‌سازد.</p>
                  <div>${demo.map(([r, u]) => `<button type="button" data-phone="${esc(u.phone)}"><span>${esc(r.label)}</span><small class="ltr">${fa(u.phone)}</small></button>`).join("")}</div></div>`}`;
              $("#lg-phone", box).focus();
            } else if (step === "code") {
              let left = wait;
              box.innerHTML = `<button class="textlink back" type="button" id="back">${icon("go")}ویرایش شماره</button>
                <span class="auth-step">گام ۲ از ۲</span><h1>کد تأیید را وارد کنید</h1>
                <p class="lead">کد ${fa(digits)} رقمی به شماره <b class="ltr">${fa(phone)}</b> ${LIVE ? "پیامک شد" : "فرستاده شد"}.</p>
                ${LIVE ? "" : `<div class="sms" role="status">${icon("sms")}<div><small>پیامک نمایشی (در نسخه نهایی به موبایل کاربر می‌رود)</small><p>چاپ آتیه؛ کد ورود شما: <b id="sms-code">${fa(code)}</b></p></div></div>`}
                <form id="f-code" novalidate><div class="field" data-fid="otp"><label class="lbl" for="otp">کد تأیید</label>
                  <input class="inp otp" id="otp" inputmode="numeric" maxlength="${digits}" autocomplete="one-time-code"><small class="err" hidden></small></div>
                  <button class="btn btn--teal btn--lg" type="submit">تأیید و ورود</button></form>
                <p class="resend"><span id="cd"></span><button class="textlink" type="button" id="resend" hidden>ارسال دوباره کد</button></p>`;
              const cd = $("#cd", box), tick = () => {
                if (left > 0) { cd.textContent = `ارسال دوباره تا ${fa(left--)} ثانیه دیگر`; return; }
                clearInterval(timer); cd.hidden = true; $("#resend", box).hidden = false;
              };
              tick(); timer = setInterval(tick, 1000);
              $("#otp", box).focus();
            } else {
              box.innerHTML = `<span class="auth-step">تکمیل حساب</span><h1>مشخصات خود را کامل کنید</h1>
                <p class="lead">این اطلاعات برای ثبت و پیگیری درخواست‌ها لازم است. موارد ستاره‌دار الزامی هستند.</p>
                <form id="f-prof" novalidate>${A.fieldsHtml(A.profileFields, user, "pf")}
                  <button class="btn btn--teal btn--lg" type="submit">ذخیره و ادامه${icon("go", "ic--go")}</button></form>`;
            }
          }
          /* تا رسیدن پاسخ سرور، دکمه‌های فرم خاموش می‌مانند */
          const busy = (on) => { pending = on; box.querySelectorAll("button").forEach((x) => { x.disabled = on; }); };
          const enter = async () => {
            /* حالت زنده: ورودهای اخیر را سرور نگه می‌دارد و کارکنان محتوای پنهان را هم می‌بینند */
            if (LIVE) { if (DB.isStaff(user)) { busy(true); await DB.pull("site", 0); busy(false); user = DB.me() || user; } }
            else { user.logins = [DB.now()].concat(user.logins || []).slice(0, 8); DB.save(); }
            A.shell();
            if (user.profileDone) return finish();
            step = "profile"; draw();
          };
          /* درخواست کد: نمایشی در همین صفحه ساخته می‌شود، زنده از سرور پیامک می‌شود */
          async function send(again) {
            if (!LIVE) { code = String(Math.floor(10000 + Math.random() * 90000)); wait = 60; step = "code"; draw(); if (again) A.toast("کد تازه فرستاده شد."); return; }
            if (pending) return;
            busy(true);
            const r = await A.api("auth/request", { phone });
            busy(false);
            if (r.ok || r.error === "wait") {
              digits = r.digits || digits; wait = r.wait || 60; step = "code"; draw();
              A.toast(r.ok ? (again ? "کد تازه پیامک شد." : "کد تأیید پیامک شد.") : "کد قبلی هنوز معتبر است؛ همان را وارد کنید.");
            } else if (step === "phone") A.setError(box, phoneField, r.message);
            else A.toast(r.message, "err");
          }

          on(box, "click", "[data-phone]", (e, b) => { phone = b.dataset.phone; send(); });
          on(box, "click", "#back", () => { step = "phone"; draw(); });
          on(box, "click", "#resend", () => send(true));
          box.addEventListener("submit", async (e) => {
            e.preventDefault();
            if (pending) return;
            if (e.target.id === "f-phone") {
              const v = A.readForm(box, [phoneField]); if (!v) return;
              phone = v.phone; send();
            } else if (e.target.id === "f-code") {
              const f = { id: "otp" }, typed = en($("#otp", box).value).trim();
              if (LIVE) {
                if (!/^\d+$/.test(typed)) return A.setError(box, f, "کد تأیید را وارد کنید.");
                busy(true);
                const r = await A.api("auth/verify", { phone, code: typed });
                busy(false);
                if (!r.ok) return A.setError(box, f, r.message + (r.error === "code" && r.left ? ` ${fa(r.left)} تلاش دیگر دارید.` : ""));
                user = DB.adopt(r.user);
                return enter();
              }
              if (typed !== code) return A.setError(box, f, "کد وارد شده درست نیست.");
              user = d.users.find((u) => u.phone === phone);
              if (!user) {
                user = { id: DB.uid("u"), phone, first: "", last: "", gender: "", dob: "", email: "", company: "", city: "", address: "", role: "customer", profileDone: false, createdAt: DB.now(), logins: [] };
                d.users.push(user);
              }
              d.session = { userId: user.id };
              enter();
            } else if (e.target.id === "f-prof") {
              const v = A.readForm(box, A.profileFields); if (!v) return;
              busy(true);
              const r = await DB.act.saveProfile(v);
              busy(false);
              if (!r.ok) return A.toast(r.message, "err");
              user = DB.me(); A.shell(); finish();
            }
          });
          draw();
        },
      };
    },
  });
})();
