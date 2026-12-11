/* چاپ آتیه — متن‌های ثابت و داده‌های اولیه نمایشی.
   در نسخه نهایی این داده‌ها از سرور می‌آید؛ اینجا یک‌بار در مرورگر ذخیره می‌شود. */
(function () {
  const IMG = "assets/img/";
  const fa = (v) => String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);

  window.ATIEH_STATIC = {
    brand: { name: "چاپ آتیه", tag: "چاپ افست و تبلیغات", logo: "assets/logo.png" },
    hero: {
      chip: "چاپ افست اختصاصی با دستگاه‌های هایدلبرگ",
      lines: [[["از"], ["ایده"], ["تا"], ["چاپ،"]], [["رنگ", true], ["دقیق", true], ["و"], ["تحویل"], ["به‌موقع"]]],
      text: "کاتالوگ، بروشور، ست اداری، جعبه، شاپینگ بگ و لیبل را با مشاوره رایگان کارشناس، ماکت اولیه و نظارت مستقیم بر رنگ سفارش دهید. ارسال به سراسر ایران.",
      photo: IMG + "hero-press.webp",
      fan: ["packaging", "catalog", "brochure", "shopping-bag", "labels"],
    },
    stats: [
      { n: 20, pre: "+", suf: " سال", label: "سابقه در بورس چاپ" },
      { n: 150, pre: "+", suf: "", label: "محصول چاپی" },
      { text: "رایگان", label: "مشاوره و کارشناسی اولیه" },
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
    statuses: [
      { id: "pending", label: "در انتظار بررسی" },
      { id: "reviewing", label: "در حال بررسی" },
      { id: "revision", label: "نیاز به بازطراحی" },
      { id: "approved", label: "تأیید شده" },
      { id: "printing", label: "در حال چاپ" },
      { id: "delivered", label: "تحویل شده" },
      { id: "cancelled", label: "لغو شده" },
    ],
    roles: [
      { id: "admin", label: "مدیر کل", caps: ["requests", "products", "filters", "users", "users.edit", "articles", "samples", "content"] },
      { id: "sales", label: "کارشناس فروش", caps: ["requests", "users"] },
      { id: "designer", label: "طراح", caps: ["requests.design"] },
      { id: "content", label: "مدیر محتوا", caps: ["products", "filters", "articles", "samples", "content"] },
      { id: "customer", label: "مشتری", caps: [] },
    ],
    fieldTypes: [
      { id: "text", label: "متن کوتاه" }, { id: "textarea", label: "متن بلند" }, { id: "number", label: "عدد" },
      { id: "select", label: "فهرست کشویی" }, { id: "radio", label: "تک‌انتخابی" }, { id: "checks", label: "چندانتخابی" },
      { id: "check", label: "تیک تأیید" }, { id: "date", label: "تاریخ" }, { id: "file", label: "بارگذاری فایل" },
    ],
  };

  /* ── سازنده فرم پیش‌فرض محصولات ── */
  const F = (id, type, label, x = {}) => Object.assign({ id, type, label, required: false, half: true, help: "", placeholder: "", options: [] }, x);
  const baseForm = (min, sizes, papers, finishes, sides = true) => [
    F("qty", "number", "تیراژ (تعداد)", { required: true, placeholder: "مثلاً " + fa(min), help: "حداقل سفارش " + fa(min) + " عدد" }),
    F("size", "select", "قطع / ابعاد", { required: true, options: sizes }),
    F("paper", "select", "جنس و گرماژ", { required: true, options: papers }),
    ...(sides ? [F("sides", "radio", "نوع چاپ", { required: true, options: ["یک‌رو", "دورو"] })] : []),
    F("finish", "checks", "خدمات تکمیلی", { half: false, options: finishes }),
    F("due", "date", "تاریخ تحویل مورد نظر"),
    F("file", "file", "فایل طرح", { help: "PDF، TIFF، PSD یا AI در حالت رنگ CMYK" }),
    F("desc", "textarea", "توضیحات", { half: false, placeholder: "هر نکته‌ای که به برآورد دقیق‌تر کمک می‌کند" }),
  ];
  const FIN = ["سلفون مات", "سلفون براق", "یووی موضعی", "طلاکوب"];

  const P = (id, name, summary, about, o) => Object.assign({
    id, name, summary, about, images: [], min: 500, specs: [], filters: {},
    price: { mode: "none", from: "", to: "", note: "" },
    notice: { on: false, title: "", text: "" }, design: { on: true }, form: [], active: true,
  }, o);
  const spec = (paper, delivery) => [{ k: "جنس کاغذ", v: paper }, { k: "زمان تحویل", v: delivery }];
  const fl = (cat, time, fin = []) => ({ cat: [cat], time: [time], fin });

  window.ATIEH_SEED = function () {
    const now = Date.now(), day = 864e5;
    const iso = (d) => new Date(now - d * day).toISOString();

    const products = [
      P("catalog", "کاتالوگ", "سیمی، منگنه‌ای و چسب گرم در قطع A4، A5 و خشتی",
        "کاتالوگ اولین چیزی است که مشتری از کسب‌وکار شما در دست می‌گیرد. در چاپ آتیه کاتالوگ را با صحافی سیمی، منگنه یا چسب گرم و در قطع‌های رایج یا اختصاصی چاپ می‌کنیم.\nپیش از چاپ، ماکت اولیه برای تأیید شما آماده می‌شود تا رنگ و صفحه‌آرایی دقیقاً همان باشد که می‌خواهید.",
        { images: [IMG + "catalog.webp"], specs: spec("گلاسه ۱۳۵ تا ۲۵۰ گرم", "۷ تا ۱۰ روز کاری"), filters: fl("c0", "t2", ["n1", "n4"]),
          notice: { on: true, title: "پیش از ثبت درخواست", text: "تعداد صفحات کاتالوگ باید مضربی از ۴ باشد. اگر فایل آماده ندارید، گزینه «نیاز به طراحی» را انتخاب کنید." },
          form: [F("pages", "number", "تعداد صفحات", { required: true, placeholder: "مثلاً ۱۶", help: "مضربی از ۴" }),
            F("bind", "select", "نوع صحافی", { required: true, options: ["سیمی", "منگنه", "چسب گرم"] }),
            ...baseForm(500, ["A4", "A5", "خشتی ۲۰×۲۰", "ابعاد دلخواه"], ["گلاسه ۱۳۵ گرم", "گلاسه ۱۷۰ گرم", "گلاسه ۲۵۰ گرم"], FIN, false)] }),
      P("brochure", "بروشور", "دولت، سه‌لت و آکاردئونی با برش و خط‌تای اختصاصی",
        "بروشور برای معرفی کوتاه و مؤثر محصول یا خدمات شماست. انواع تا (دولت، سه‌لت، آکاردئونی) و برش اختصاصی را با خط‌تای دقیق اجرا می‌کنیم.",
        { images: [IMG + "brochure.jpg"], specs: spec("گلاسه ۱۳۵ تا ۱۷۰ گرم", "۵ تا ۷ روز کاری"), filters: fl("c0", "t2", ["n1"]),
          form: [F("fold", "select", "نوع تا", { required: true, options: ["دولت", "سه‌لت", "آکاردئونی", "بدون تا"] }),
            ...baseForm(500, ["A4", "A5", "A3", "ابعاد دلخواه"], ["گلاسه ۱۳۵ گرم", "گلاسه ۱۷۰ گرم"], FIN)] }),
      P("packaging", "جعبه و بسته‌بندی", "جعبه مقوایی، کشویی و لوکس با طلاکوب و یووی موضعی",
        "بسته‌بندی بخشی از تجربه محصول شماست. جعبه مقوایی، کشویی و هارد باکس را بر اساس ابعاد محصول شما طراحی و قالب‌سازی می‌کنیم.\nبرای این محصول معمولاً ساخت نمونه اولیه پیش از تولید انجام می‌شود.",
        { images: [IMG + "packaging.png"], specs: spec("ایندربرد و پشت طوسی", "۱۰ تا ۱۵ روز کاری"), filters: fl("c2", "t3", ["n1", "n2", "n3"]),
          form: [F("box", "select", "نوع جعبه", { required: true, options: ["مقوایی تاشو", "کشویی", "هارد باکس", "فست‌فود"] }),
            F("dims", "text", "ابعاد داخلی (طول × عرض × ارتفاع)", { required: true, placeholder: "مثلاً ۲۰ × ۱۵ × ۸ سانتی‌متر" }),
            ...baseForm(500, [], ["ایندربرد ۳۰۰ گرم", "ایندربرد ۳۵۰ گرم", "پشت طوسی ۴۰۰ گرم"], FIN, false).filter((f) => f.id !== "size")] }),
      P("shopping-bag", "شاپینگ بگ", "ساک دستی کرافت و گلاسه با دسته طنابی یا روبانی",
        "ساک دستی تبلیغاتی نام شما را از فروشگاه تا خانه مشتری می‌برد. ساک کرافت و گلاسه را با دسته طنابی، روبانی یا کاغذی تولید می‌کنیم.",
        { images: [IMG + "shopping-bag.png"], specs: spec("کرافت و گلاسه ۲۰۰ گرم", "۱۰ تا ۱۴ روز کاری"), filters: fl("c2", "t3", ["n1", "n3"]),
          form: [F("handle", "radio", "نوع دسته", { required: true, options: ["طنابی", "روبانی", "کاغذی"] }),
            ...baseForm(500, ["کوچک ۲۰×۲۵", "متوسط ۳۰×۴۰", "بزرگ ۴۰×۵۰", "ابعاد دلخواه"], ["کرافت ۱۲۰ گرم", "گلاسه ۲۰۰ گرم"], FIN, false)] }),
      P("office-set", "ست اداری", "سربرگ، پاکت، کارت ویزیت و فولدر با هویت یکپارچه",
        "ست اداری هماهنگ، هویت سازمان شما را در هر نامه و ملاقات یکسان نشان می‌دهد. سربرگ، پاکت، کارت ویزیت و فولدر را با یک رنگ و یک کیفیت چاپ می‌کنیم.",
        { images: [IMG + "office-set.jpg"], min: 1000, specs: spec("تحریر و کتان ۱۰۰ گرم", "۵ تا ۷ روز کاری"), filters: fl("c1", "t2", ["n3"]),
          form: [F("items", "checks", "اقلام ست", { required: true, half: false, options: ["سربرگ A4", "سربرگ A5", "پاکت نامه", "کارت ویزیت", "فولدر"] }),
            ...baseForm(1000, [], ["تحریر ۱۰۰ گرم", "کتان ۱۰۰ گرم", "گلاسه ۳۰۰ گرم"], ["طلاکوب", "برجسته‌سازی"], false).filter((f) => f.id !== "size")] }),
      P("labels", "لیبل و برچسب", "لیبل کاغذی و PVC مقاوم در برابر رطوبت و حرارت",
        "لیبل محصول باید در برابر رطوبت، سرما و جابه‌جایی دوام بیاورد. لیبل کاغذی پشت‌چسب‌دار و PVC شفاف یا سفید را با برش دلخواه تولید می‌کنیم.",
        { images: [IMG + "labels.jpg"], min: 1000, specs: spec("کاغذ پشت‌چسب‌دار و PVC", "۵ تا ۱۰ روز کاری"), filters: fl("c3", "t2", ["n2", "n3"]),
          form: baseForm(1000, ["گرد", "مربع", "مستطیل", "برش اختصاصی"], ["کاغذ پشت‌چسب‌دار", "PVC سفید", "PVC شفاف", "متالایز"], ["سلفون مات", "سلفون براق", "طلاکوب"], false) }),
      P("poster", "پوستر", "چاپ پوستر تبلیغاتی در ابعاد متنوع با کاغذ گلاسه",
        "پوستر تبلیغاتی را در ابعاد A3 تا A1 و با رنگ‌های دقیق چاپ می‌کنیم؛ مناسب نمایشگاه، فروشگاه و رویداد.",
        { images: [IMG + "poster.webp"], specs: spec("گلاسه ۱۳۵ گرم", "۲ تا ۴ روز کاری"), filters: fl("c0", "t1", ["n1"]),
          price: { mode: "range", from: 2400000, to: 5200000, note: "برای ۵۰۰ عدد، بسته به ابعاد" },
          form: baseForm(500, ["A3", "A2", "A1", "ابعاد دلخواه"], ["گلاسه ۱۳۵ گرم", "گلاسه ۱۷۰ گرم"], ["سلفون مات", "سلفون براق"], false) }),
      P("desk-calendar", "تقویم رومیزی", "تقویم رومیزی اختصاصی با پایه مقوایی و صفحات رنگی",
        "تقویم رومیزی یک سال تمام روی میز مشتری شما می‌ماند. تقویم را با پایه مقوایی محکم، صحافی سیمی و طرح اختصاصی هر ماه تولید می‌کنیم.",
        { images: [IMG + "calendar.jpg", IMG + "calendar.webp"], specs: spec("گلاسه ۲۵۰ گرم + مقوا", "۱۰ تا ۱۴ روز کاری"), filters: fl("c0", "t3", ["n1", "n4"]),
          notice: { on: true, title: "سفارش تقویم سال جدید", text: "برای تحویل پیش از نوروز، درخواست خود را تا پایان دی ثبت کنید." },
          form: baseForm(500, ["ایستاده", "خوابیده"], ["گلاسه ۲۵۰ گرم", "کتان ۲۵۰ گرم"], ["سلفون مات", "یووی موضعی"], false) }),
      P("notebook", "دفتر یادداشت", "دفتر یادداشت تبلیغاتی با جلد اختصاصی و صحافی متنوع",
        "دفتر یادداشت تبلیغاتی با جلد سخت یا نرم، صحافی سیمی یا ته‌چسب و صفحات خط‌دار، ساده یا طرح اختصاصی.",
        { images: [IMG + "notebook.jpeg"], specs: spec("تحریر ۸۰ گرم + جلد سخت", "۱۰ تا ۱۴ روز کاری"), filters: fl("c0", "t3", ["n3", "n4"]),
          form: [F("cover", "radio", "نوع جلد", { required: true, options: ["جلد سخت", "جلد نرم"] }),
            ...baseForm(500, ["A5", "A6", "رقعی"], ["تحریر ۸۰ گرم", "کاهی ۷۰ گرم"], ["طلاکوب", "سلفون مات"], false)] }),
      P("business-card", "کارت ویزیت", "کارت ویزیت کتان و گلاسه با طلاکوب و برجسته‌سازی",
        "کارت ویزیت روی کتان یا گلاسه ۳۰۰ گرم، با امکان سلفون، طلاکوب و گوشه گرد.",
        { specs: spec("کتان و گلاسه ۳۰۰ گرم", "۳ تا ۵ روز کاری"), min: 1000, filters: fl("c0", "t1", ["n1", "n3"]),
          price: { mode: "range", from: 850000, to: 1400000, note: "برای ۱۰۰۰ عدد، بسته به جنس و خدمات تکمیلی" },
          form: baseForm(1000, ["۸٫۵ × ۴٫۸", "۹ × ۵", "مربع ۶ × ۶"], ["گلاسه ۳۰۰ گرم", "کتان ۳۰۰ گرم"], FIN) }),
      P("letterhead", "سربرگ", "سربرگ اداری روی تحریر و کتان",
        "سربرگ A4 و A5 روی تحریر یا کتان ۱۰۰ گرم با رنگ ثابت سازمانی.",
        { specs: spec("تحریر و کتان ۱۰۰ گرم", "۵ تا ۷ روز کاری"), min: 1000, filters: fl("c1", "t2"),
          price: { mode: "fixed", from: 1900000, to: "", note: "۱۰۰۰ برگ A4، تحریر ۱۰۰ گرم، چاپ چهاررنگ" },
          form: baseForm(1000, ["A4", "A5"], ["تحریر ۱۰۰ گرم", "کتان ۱۰۰ گرم"], ["طلاکوب"], false) }),
      P("envelope", "پاکت نامه", "پاکت ملخی، A4 و A5 با چاپ اختصاصی",
        "پاکت نامه در قطع‌های ملخی، A5 و A4 با چاپ لوگو و نشانی.",
        { specs: spec("تحریر ۱۰۰ تا ۱۲۰ گرم", "۵ تا ۷ روز کاری"), min: 1000, filters: fl("c1", "t2"),
          form: baseForm(1000, ["ملخی", "A5", "A4"], ["تحریر ۱۰۰ گرم", "تحریر ۱۲۰ گرم"], [], false) }),
      P("invoice", "فاکتور و قبض", "فاکتور کاربن‌لس دو و سه برگ",
        "فاکتور، قبض و فرم اداری کاربن‌لس با شماره‌زنی و پرفراژ.",
        { specs: spec("کاربن‌لس دو و سه برگ", "۵ تا ۷ روز کاری"), filters: fl("c1", "t2"),
          form: baseForm(500, ["A4", "A5", "A6"], ["کاربن‌لس دو برگ", "کاربن‌لس سه برگ"], ["شماره‌زنی", "پرفراژ"], false) }),
      P("folder", "فولدر و پوشه", "فولدر جیب‌دار با سلفون",
        "فولدر و پوشه تبلیغاتی با جیب داخلی، جای کارت ویزیت و سلفون مات یا براق.",
        { specs: spec("گلاسه ۳۰۰ گرم + سلفون", "۷ تا ۱۰ روز کاری"), filters: fl("c1", "t2", ["n1"]),
          form: baseForm(500, ["A4", "A5"], ["گلاسه ۳۰۰ گرم"], FIN, false) }),
      P("wrapping", "کاغذ بسته‌بندی", "کاغذ کرافت و مومی با چاپ اختصاصی",
        "کاغذ بسته‌بندی کرافت و مومی با طرح تکرارشونده اختصاصی؛ مناسب فروشگاه، رستوران و هدیه.",
        { specs: spec("کرافت و مومی", "۷ تا ۱۰ روز کاری"), filters: fl("c2", "t2"),
          form: baseForm(500, ["۳۵ × ۵۰", "۵۰ × ۷۰", "ابعاد دلخواه"], ["کرافت", "مومی"], [], false) }),
      P("tag", "تگ و اتیکت", "تگ پوشاک و اتیکت محصول",
        "تگ و اتیکت روی گلاسه و کتان ۳۵۰ گرم با سوراخ و نخ.",
        { specs: spec("گلاسه و کتان ۳۵۰ گرم", "۵ تا ۷ روز کاری"), min: 1000, filters: fl("c2", "t2", ["n3"]),
          form: baseForm(1000, ["۵ × ۹", "۴ × ۸", "برش اختصاصی"], ["گلاسه ۳۵۰ گرم", "کتان ۳۵۰ گرم"], ["طلاکوب", "سلفون مات"]) }),
      P("scratch-card", "کارت اسکرچ", "کارت قرعه‌کشی و تخفیف با لایه اسکرچ",
        "کارت اسکرچ برای قرعه‌کشی، تخفیف و باشگاه مشتریان با شماره‌زنی اختصاصی.",
        { specs: spec("گلاسه ۳۰۰ گرم + اسکرچ", "۱۰ تا ۱۴ روز کاری"), min: 1000, filters: fl("c3", "t3"),
          form: baseForm(1000, ["۸٫۵ × ۴٫۸", "ابعاد دلخواه"], ["گلاسه ۳۰۰ گرم"], ["شماره‌زنی"], false) }),
      P("exhibition", "اقلام نمایشگاهی", "استند مقوایی، وابلر و دنگلر",
        "اقلام نمایشگاهی و فروشگاهی روی مقوا و فوم‌برد.",
        { specs: spec("مقوا و فوم‌برد", "۷ تا ۱۰ روز کاری"), min: 100, filters: fl("c3", "t2"),
          form: [F("kind", "select", "نوع", { required: true, options: ["استند مقوایی", "وابلر", "دنگلر"] }), ...baseForm(100, [], ["مقوا", "فوم‌برد"], [], false).filter((f) => f.id !== "size")] }),
    ];

    const users = [
      { id: "u-admin", phone: "09120000001", first: "آتیه", last: "مدیر", gender: "", role: "admin" },
      { id: "u-sales", phone: "09120000002", first: "مریم", last: "احمدی", gender: "زن", role: "sales" },
      { id: "u-design", phone: "09120000003", first: "علی", last: "رحیمی", gender: "مرد", role: "designer" },
      { id: "u-content", phone: "09120000004", first: "سارا", last: "کریمی", gender: "زن", role: "content" },
      { id: "u-demo", phone: "09120000005", first: "نگار", last: "صادقی", gender: "زن", role: "customer", company: "کافه نگار", city: "تهران", email: "negar@example.com", dob: "1370/05/14" },
    ].map((u, i) => Object.assign({ email: "", company: "", city: "", address: "", dob: "", profileDone: true, createdAt: iso(60 - i * 3), logins: [iso(1)] }, u));

    const ans = (pid, vals) => products.find((p) => p.id === pid).form.filter((f) => vals[f.id] !== undefined).map((f) => ({ id: f.id, label: f.label, type: f.type, value: vals[f.id] }));
    const ev = (d, type, by, x = {}) => Object.assign({ at: iso(d), type, by }, x);
    const requests = [
      { id: "r1003", code: "AT-1003", userId: "u-demo", productId: "shopping-bag", productName: "شاپینگ بگ", status: "pending",
        answers: ans("shopping-bag", { handle: "طنابی", qty: 1000, size: "متوسط ۳۰×۴۰", paper: "کرافت ۱۲۰ گرم", finish: [], desc: "لوگو تک‌رنگ قهوه‌ای روی کرافت." }),
        design: { wanted: true, note: "لوگو داریم ولی فایل لایه‌باز نداریم.", files: [{ name: "logo-cafe.png", size: 184320 }] },
        quote: null, createdAt: iso(0.4), timeline: [ev(0.4, "created", "u-demo")] },
      { id: "r1002", code: "AT-1002", userId: "u-demo", productId: "catalog", productName: "کاتالوگ", status: "revision",
        answers: ans("catalog", { pages: 16, bind: "منگنه", qty: 500, size: "A4", paper: "گلاسه ۱۷۰ گرم", finish: ["سلفون مات"], file: [{ name: "menu-catalog.pdf", size: 8420000 }], desc: "" }),
        design: { wanted: false, note: "", files: [] },
        quote: { amount: 18500000, days: 9, note: "با سلفون مات جلد و صحافی منگنه", at: iso(3) }, createdAt: iso(6),
        timeline: [ev(6, "created", "u-demo"), ev(5, "status", "u-sales", { status: "reviewing" }), ev(3, "quote", "u-sales", { text: "مبلغ ۱۸٬۵۰۰٬۰۰۰ تومان، تحویل ۹ روز کاری" }),
          ev(1, "revision", "u-design", { status: "revision", text: "تصاویر صفحه ۴ و ۹ رزولوشن پایینی دارند (زیر ۱۵۰ dpi). لطفاً فایل اصلاح‌شده را بارگذاری کنید." })] },
      { id: "r1001", code: "AT-1001", userId: "u-demo", productId: "business-card", productName: "کارت ویزیت", status: "delivered",
        answers: ans("business-card", { qty: 1000, size: "۹ × ۵", paper: "کتان ۳۰۰ گرم", sides: "دورو", finish: ["طلاکوب"], file: [{ name: "card-final.pdf", size: 1240000 }], desc: "" }),
        design: { wanted: false, note: "", files: [] },
        quote: { amount: 1250000, days: 4, note: "", at: iso(27) }, createdAt: iso(30),
        timeline: [ev(30, "created", "u-demo"), ev(29, "status", "u-sales", { status: "reviewing" }), ev(27, "quote", "u-sales", { text: "مبلغ ۱٬۲۵۰٬۰۰۰ تومان، تحویل ۴ روز کاری" }),
          ev(26, "status", "u-sales", { status: "approved" }), ev(25, "status", "u-sales", { status: "printing" }),
          ev(22, "status", "u-sales", { status: "delivered", text: "سفارش با پیک تحویل شد." })] },
    ];
    requests.forEach((r) => { r.updatedAt = r.timeline[r.timeline.length - 1].at; });

    return {
      v: 1, seq: 1004, session: null,
      settings: {
        contact: {
          phone: "۰۲۱-۳۶۰۵۸۷۲۸", tel: "+982136058728", whatsapp: "989101876181", email: "printatieh@gmail.com",
          address: "تهران، خیابان جمهوری، نرسیده به ظهیرالاسلام، کوچه مراغه، پلاک ۱۴",
          workshop: "تهران، نرسیده به خیابان ظهیرالاسلام، پلاک ۱۴",
          hours: "شنبه تا چهارشنبه: ۹:۰۰ تا ۱۷:۰۰\nپنج‌شنبه: ۹:۰۰ تا ۱۳:۰۰",
          instagram: "https://instagram.com/atiehprint", telegram: "https://t.me/989101876181", bale: "https://ble.ir/chapeatieh", eitaa: "https://eitaa.com/chapeatieh",
        },
        about: {
          title: "بیش از بیست سال در بورس چاپ تهران",
          body: "چاپ آتیه با بیش از بیست سال سابقه در خیابان جمهوری، تمام خدمات طراحی و چاپ افست اختصاصی را زیر یک سقف ارائه می‌دهد؛ از مشاوره و ماکت اولیه تا لیتوگرافی، چاپ، خدمات تکمیلی و ارسال.\nما با دستگاه‌های هایدلبرگ چاپ می‌کنیم و در هر سفارش، رنگ را مستقیم کنترل می‌کنیم تا نتیجه با ماکت تأییدشده یکی باشد.\nبیش از ۱۵۰ محصول چاپی، از کاتالوگ و ست اداری تا جعبه، شاپینگ بگ و لیبل، با قیمت مناسب و تحویل به‌موقع به سراسر ایران ارسال می‌شود.",
        },
        featuredProducts: ["catalog", "brochure", "packaging", "shopping-bag", "office-set", "labels", "poster", "desk-calendar", "notebook"],
      },
      filters: [
        { id: "cat", name: "دسته‌بندی", options: [{ id: "c0", label: "تبلیغاتی و بازاریابی" }, { id: "c1", label: "اداری و مالی" }, { id: "c2", label: "بسته‌بندی" }, { id: "c3", label: "لیبل و اقلام ویژه" }] },
        { id: "time", name: "زمان تحویل", options: [{ id: "t1", label: "تا ۵ روز کاری" }, { id: "t2", label: "۵ تا ۱۰ روز کاری" }, { id: "t3", label: "بیش از ۱۰ روز کاری" }] },
        { id: "fin", name: "خدمات تکمیلی", options: [{ id: "n1", label: "سلفون" }, { id: "n2", label: "یووی موضعی" }, { id: "n3", label: "طلاکوب" }, { id: "n4", label: "صحافی" }] },
      ],
      products,
      samples: [
        { id: "s1", title: "جعبه تبلیغاتی پپسی", tag: "بسته‌بندی", img: IMG + "packaging.png", featured: true },
        { id: "s2", title: "بروشور سه‌لت", tag: "تبلیغاتی", img: IMG + "brochure.jpg", featured: true },
        { id: "s3", title: "شاپینگ بگ نامی خودرو", tag: "بسته‌بندی", img: IMG + "shopping-bag.png", featured: true },
        { id: "s4", title: "طلاکوب روی مقوای مشکی", tag: "خدمات تکمیلی", img: IMG + "labels.jpg", featured: true },
        { id: "s5", title: "ست اداری", tag: "اداری", img: IMG + "office-set.jpg", featured: true },
        { id: "s6", title: "کاتالوگ سیمی شرکتی", tag: "تبلیغاتی", img: IMG + "catalog.webp", featured: true },
        { id: "s7", title: "تقویم رومیزی ۱۴۰۵", tag: "تبلیغاتی", img: IMG + "calendar.webp", featured: true },
        { id: "s8", title: "پوستر تاشو", tag: "تبلیغاتی", img: IMG + "poster.webp", featured: true },
        { id: "s9", title: "دفتر یادداشت و ماگ تبلیغاتی", tag: "تبلیغاتی", img: IMG + "notebook.jpeg", featured: true },
        { id: "s10", title: "تقویم رومیزی اداری", tag: "اداری", img: IMG + "calendar.jpg", featured: false },
      ],
      articles: [
        { id: "offset-vs-digital", title: "چاپ افست یا دیجیتال؛ کدام برای سفارش شما مناسب‌تر است؟", tag: "راهنمای چاپ", img: IMG + "hero-press.webp", date: iso(8), mins: 6, published: true,
          excerpt: "تیراژ، زمان تحویل و دقت رنگ سه عاملی هستند که روش چاپ را تعیین می‌کنند.",
          body: "انتخاب روش چاپ بیش از هر چیز به تیراژ بستگی دارد. در چاپ افست هزینه اولیه ساخت زینک ثابت است و با بالا رفتن تعداد، قیمت هر برگ به‌سرعت پایین می‌آید.\n## چه زمانی افست؟\n- تیراژ ۵۰۰ عدد و بیشتر\n- نیاز به رنگ یکدست در همه نسخه‌ها\n- استفاده از رنگ ساختگی (پنتون)، طلاکوب یا یووی\n## چه زمانی دیجیتال؟\n- تیراژ کم و فوری\n- نمونه‌گیری پیش از چاپ اصلی\n- چاپ با اطلاعات متغیر مثل نام یا شماره\nاگر مطمئن نیستید، مشخصات سفارش را برای کارشناسان ما بفرستید تا هر دو روش را برایتان برآورد کنند." },
        { id: "paper-weight", title: "راهنمای انتخاب گرماژ کاغذ برای کاتالوگ و بروشور", tag: "کاغذ و مقوا", img: IMG + "catalog.webp", date: iso(17), mins: 4, published: true,
          excerpt: "گلاسه ۱۳۵ یا ۲۵۰ گرم؟ تفاوت را در دست و در هزینه ببینید.",
          body: "گرماژ یعنی وزن یک متر مربع کاغذ. هرچه گرماژ بالاتر باشد، کاغذ ضخیم‌تر و محکم‌تر است اما هزینه و وزن ارسال هم بیشتر می‌شود.\n## پیشنهاد ما\n- صفحات داخلی کاتالوگ: گلاسه ۱۳۵ تا ۱۷۰ گرم\n- جلد کاتالوگ: گلاسه ۲۵۰ تا ۳۰۰ گرم با سلفون\n- بروشور تاشو: گلاسه ۱۳۵ تا ۱۷۰ گرم تا خط تا ترک نخورد\nدر شوروم ما می‌توانید نمونه همه گرماژها را از نزدیک لمس کنید." },
        { id: "print-ready-file", title: "فایل خود را چطور برای چاپ آماده کنیم؟", tag: "آماده‌سازی فایل", img: IMG + "brochure.jpg", date: iso(26), mins: 5, published: true,
          excerpt: "حالت رنگ CMYK، حاشیه برش و رزولوشن مناسب، به زبان ساده.",
          body: "بیشتر خطاهای چاپ از فایل شروع می‌شود. با رعایت چند نکته ساده، فایل شما بدون رفت‌وبرگشت تأیید می‌شود.\n## سه نکته اصلی\n- حالت رنگ را روی CMYK بگذارید، نه RGB\n- از هر طرف ۳ تا ۵ میلی‌متر حاشیه برش (بلید) در نظر بگیرید\n- رزولوشن تصاویر دست‌کم ۳۰۰ dpi باشد\n## قالب فایل\nPDF با فونت‌های تبدیل‌شده به منحنی بهترین انتخاب است. فایل لایه‌باز PSD یا AI هم پذیرفته می‌شود." },
        { id: "finishing", title: "طلاکوب، یووی موضعی و سلفون؛ خدمات تکمیلی را بشناسید", tag: "خدمات تکمیلی", img: IMG + "labels.jpg", date: iso(35), mins: 7, published: true,
          excerpt: "هر کدام چه جلوه‌ای می‌دهد و برای چه محصولی مناسب است.",
          body: "خدمات تکمیلی پس از چاپ انجام می‌شود و ظاهر و دوام کار را تغییر می‌دهد.\n## سلفون\nلایه‌ای محافظ که مات یا براق است و کار را در برابر خط و رطوبت مقاوم می‌کند.\n## یووی موضعی\nبرق‌انداختن بخشی از طرح، مثل لوگو، روی زمینه مات.\n## طلاکوب\nانتقال فویل طلایی، نقره‌ای یا رنگی با حرارت؛ مناسب کارت ویزیت، جعبه و جلد." },
      ],
      faqs: [
        { id: "q1", q: "چگونه سفارش چاپ خود را ثبت کنم؟", a: "محصول مورد نظر را انتخاب کنید، فرم درخواست را پر کنید و فایل خود را بفرستید. کارشناس ما پس از بررسی با شما تماس می‌گیرد و پیش‌فاکتور می‌دهد." },
        { id: "q2", q: "حداقل تیراژ چاپ افست چقدر است؟", a: "برای بیشتر محصولات از ۵۰۰ عدد و برای ست اداری و لیبل از ۱۰۰۰ عدد شروع می‌شود." },
        { id: "q3", q: "سفارش‌ها چند روزه تحویل داده می‌شوند؟", a: "بسته به محصول، از ۲ تا ۱۵ روز کاری. زمان هر محصول در صفحه همان محصول نوشته شده است." },
        { id: "q4", q: "آیا خدمات طراحی هم ارائه می‌دهید؟", a: "بله. هنگام ثبت درخواست گزینه «نیاز به طراحی دارم» را انتخاب کنید تا طراح ما با شما هماهنگ شود." },
        { id: "q5", q: "آیا قبل از سفارش می‌توانم نمونه کار و کاغذ را ببینم؟", a: "بله. در شوروم خیابان جمهوری می‌توانید نمونه‌های چاپ‌شده و انواع کاغذ و مقوا را از نزدیک ببینید." },
        { id: "q6", q: "آیا چاپ‌ها گارانتی کیفیت دارند؟", a: "هر سفارش پیش از تحویل کنترل کیفیت می‌شود. اگر نتیجه با ماکت تأییدشده مغایرت داشته باشد، آن را بررسی و جبران می‌کنیم." },
      ],
      experts: [
        { id: "e1", name: "مریم احمدی", role: "کارشناس محصولات تبلیغاتی", scope: "کاتالوگ، بروشور، تقویم و دفترچه", phone: "+982136058728", whatsapp: "989101876181" },
        { id: "e2", name: "علی رحیمی", role: "کارشناس بسته‌بندی", scope: "جعبه، شاپینگ بگ و کاغذ بسته‌بندی", phone: "+982136058728", whatsapp: "989101876181" },
        { id: "e3", name: "سارا کریمی", role: "کارشناس ست اداری و لیبل", scope: "سربرگ، پاکت، فاکتور و لیبل", phone: "+982136058728", whatsapp: "989101876181" },
      ],
      clients: [
        { id: "k1", name: "کوکاکولا", logo: "assets/clients/cocacola.svg", h: 2.3 },
        { id: "k2", name: "پپسی", logo: "assets/clients/pepsi.png", h: 1.25 },
        { id: "k3", name: "نامی خودرو", logo: "assets/clients/nami.webp", h: 1.1 },
        { id: "k4", name: "جوجو", logo: "assets/clients/jojo.webp", h: 1.45 },
        { id: "k5", name: "سداد", logo: "assets/clients/sadad.svg", h: 0.72 },
      ],
      users, requests,
      notices: [
        { id: "n3", userId: "u-demo", requestId: "r1002", text: "طراح برای درخواست AT-1002 بازطراحی خواسته است.", at: iso(1), read: false },
        { id: "n2", userId: "u-demo", requestId: "r1002", text: "پیش‌فاکتور درخواست AT-1002 ثبت شد.", at: iso(3), read: true },
        { id: "n1", userId: "u-demo", requestId: "r1001", text: "وضعیت درخواست AT-1001 به «تحویل شده» تغییر کرد.", at: iso(22), read: true },
      ],
    };
  };
})();
