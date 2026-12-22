/* چاپ آتیه — صفحه اصلی */
"use client";
import Link from "@/components/Link";
import { Fragment, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Clients, Loading, ProductCard, StatValue, Failed } from "@/components/ui";
import { useSite } from "@/lib/site";
import { fa, src, srcSet, tg } from "@/lib/format";
import { BRAND, HERO, HOME_PRODUCTS_MAX, STATS, STEPS, VIRTUAL_CONTACT_NUMBER, stepText } from "@/lib/static";
import type { CSSProperties } from "react";

/* جای هر برگه: [جابه‌جایی افقی، عمودی، چرخش، میزان واکنش به نشانگر] */
const SPANS = ["w2 h2", "", "h2", "", "", "w2", "", "w2", ""];
const v = (o: Record<string, string | number>) => o as CSSProperties;

function HomeHero() {
  const hero = useRef<HTMLElement>(null);
  /* عکس کم‌رنگ پس‌زمینه تزئینی است: پس از آماده شدن صفحه دریافت می‌شود و با رسیدنش آرام ظاهر می‌شود،
     تا در بار اول با نوشته‌ها و فونت‌ها برای اینترنت رقابت نکند */
  const [photo, setPhoto] = useState(false);
  useEffect(() => {
    const h = hero.current;
    if (!h) return;
    requestAnimationFrame(() => requestAnimationFrame(() => h.classList.add("go")));
    setPhoto(true);
    return () => h.classList.remove("go");
  }, []);
  let wi = 0;
  return (
    <section className="hero hero--ready" id="hero" ref={hero}>
      <div className="hero-bg" aria-hidden="true">{photo && <picture><source type="image/webp" srcSet={srcSet(HERO.photo)} sizes="(max-width: 760px) 100vw, 90vw" /><img className="hero-photo" src={HERO.photo} alt="" decoding="async" width="1312" height="816" onLoad={(e) => e.currentTarget.classList.add("on")} /></picture>}<span className="hero-shade" /><span className="blob blob--a" /><span className="blob blob--b" /></div>
      <div className="hero-logo"><img src={BRAND.logo} srcSet={srcSet(BRAND.logo)} sizes="120px" alt={`${BRAND.name}، ${BRAND.tag}`} width="474" height="356" /></div>
      <h1>{HERO.lines.map((line, li) => (
        <Fragment key={li}>{li > 0 && <br />}{line.map(([w, hi], i) => <Fragment key={i}>{i > 0 && " "}<span className={"w" + (hi ? " w--hi" : "")}><span style={v({ "--i": wi++ })}>{w}</span></span></Fragment>)}</Fragment>
      ))}</h1>
      <p className="hero-lead">{HERO.text}</p>
      <div className="cta-row">
        <Link className="btn btn--sand" href="/contact"><Icon n="chat" />مشاوره با کارشناس</Link>
        <Link className="btn btn--ghost-light" href="/products">مشاهده محصولات<Icon n="go" cls="ic--go" /></Link>
      </div>
    </section>
  );
}

function HomeStats() {
  return <section className="strip" aria-label="چاپ آتیه در یک نگاه"><dl>{STATS.map((s, i) => <div key={i} data-reveal="" style={v({ "--d": i * 90 + "ms" })}><dd><StatValue s={s} /></dd><dt>{s.label}</dt></div>)}</dl></section>;
}

function FeaturedProductsHeading() {
  return <div className="sec-hd"><div><h2>پرفروش‌ترین محصولات چاپی</h2><p>محبوب‌ترین سفارش‌های مشتریان ما. فهرست کامل را در صفحه محصولات ببینید.</p></div><Link className="btn btn--ink" href="/products">مشاهده همه محصولات<Icon n="go" cls="ic--go" /></Link></div>;
}

export function HomePage() {
  const { site, error, reload } = useSite();
  const [cat, setCat] = useState("");

  if (!site) return error ? <Failed message={error} retry={reload} /> : <><HomeHero /><HomeStats /><section className="sec"><FeaturedProductsHeading /><Loading /></section></>;
  const c = site.settings.contact, byId = (id: string) => site.products.find((p) => p.id === id);
  const active = site.products.filter((p) => p.active);
  /* محصولاتی که مدیر برای صفحه اصلی انتخاب کرده (حداکثر ۹)، به همان ترتیب؛ اگر هیچ‌کدام نبود، محصولات اول فهرست */
  const chosen = site.settings.featuredProducts.map(byId).filter((p) => p && p.active) as typeof active;
  const feat = (chosen.length ? chosen : active).slice(0, HOME_PRODUCTS_MAX);
  const cats = site.filters[0] || { id: "", name: "", options: [] };
  const samples = site.samples.filter((s) => s.featured).slice(0, 9);
  let wi = 0;

  return (
    <>
      <HomeHero />

      <HomeStats />

      <section className="sec">
        <FeaturedProductsHeading />
        {cats.options.length > 0 && <div className="sec-tools" data-reveal=""><div className="chips" id="p-chips" role="group" aria-label={cats.name}>
          <button className="chipbtn" aria-pressed={!cat} onClick={() => setCat("")}>همه</button>
          {cats.options.map((o) => <button key={o.id} className="chipbtn" aria-pressed={cat === o.id} onClick={() => setCat(o.id)}>{o.label}</button>)}
        </div></div>}
        <div className="grid" id="grid">
          {feat.map((p, i) => <ProductCard key={p.id} p={p} priority={i === 0} cat={(p.filters[cats.id] || []).join(" ")} hidden={!!cat && !(p.filters[cats.id] || []).includes(cat)} />)}
          <Link className="pc more" href="/products"><div><span className="disp">{fa(active.length)}</span><small>محصول چاپی در فهرست کامل</small></div><b>مشاهده همه محصولات<Icon n="go" /></b></Link>
        </div>
      </section>

      {/* همکاری با برندهای برتر: میان پرفروش‌ترین‌ها و نمونه کارها */}
      <Clients list={site.clients} />

      <section className="sec">
        <div className="sec-hd" data-reveal="">
          <div><h2>نمونه کارهای چاپ‌شده</h2><p>چند نمونه از سفارش‌های تحویل‌شده. بقیه را در صفحه نمونه کارها ببینید.</p></div>
          <Link className="btn btn--ink" href="/samples">مشاهده همه نمونه کارها<Icon n="go" cls="ic--go" /></Link>
        </div>
        <div className="mosaic">
          {samples.map((s, i) => <Link key={s.id} className={"mz " + (SPANS[i] || "")} href="/samples" data-reveal="scale" style={v({ "--d": (i % 4) * 70 + "ms" })}><img src={src(s.img)} srcSet={srcSet(s.img)} sizes={(SPANS[i] || "").includes("w2") ? "(max-width: 760px) 100vw, 50vw" : "(max-width: 760px) 50vw, 25vw"} alt={s.title} loading="lazy" /><span className="cap">{s.title}</span></Link>)}
          <Link className="mz-more" href="/samples" data-reveal="scale" style={v({ "--d": "140ms" })}><span className="disp">نمونه‌های بیشتر</span><b>همه نمونه کارها<Icon n="go" /></b></Link>
        </div>
      </section>

      <section className="sec">
        <div className="sec-hd" data-reveal=""><div><h2>از مشاوره تا تحویل، در ۷ گام</h2><p>مسیر هر سفارش، از اولین گفت‌وگو تا رسیدن کار به دست شما.</p></div></div>
        <div className="steps" id="steps">
          {STEPS.map((s, i) => <div key={i} className="st" data-reveal="" style={v({ "--d": (i % 4) * 70 + "ms" })}><span className="disp">{fa(i + 1)}</span><h3>{s.t}</h3><p>{stepText(site.settings.steps, i)}</p></div>)}
          <div className="st st-cta" data-reveal="" style={v({ "--d": "210ms" })}><h3>سفارش‌تان را همین حالا ثبت کنید</h3><Link className="btn btn--ink" href="/products">ثبت درخواست چاپ<Icon n="go" cls="ic--go" /></Link></div>
        </div>
      </section>

      <section className="sec contact" data-reveal="">
        <div>
          <h2>سفارش و استعلام قیمت</h2>
          <p>برای استعلام قیمت یا هماهنگی بازدید از شوروم، تماس بگیرید یا در تلگرام پیام دهید.</p>
          <div className="cta-row">
            <a className="btn btn--sand" href={`tel:${c.tel}`}><Icon n="phone" /><span className="ltr">{c.phone}</span></a>
            <a className="btn btn--ghost-light" href={tg(VIRTUAL_CONTACT_NUMBER)} target="_blank" rel="noopener"><Icon n="telegram" />پیام در تلگرام</a>
            <Link className="btn btn--ghost-light" href="/contact">همه راه‌های تماس<Icon n="go" cls="ic--go" /></Link>
          </div>
        </div>
        <ul className="info">
          <li><span className="ib"><Icon n="pin" /></span><div><b>آدرس چاپخانه</b><span>تهران، خیابان جمهوری، نرسیده به ظهیرالاسلام، کوچه مراغه، پلاک ۱۴</span></div></li>
          <li><span className="ib"><Icon n="pin" /></span><div><b>آدرس دفترمرکزی و شوروم</b><span>تهران، خیابان جمهوری، نرسیده به ظهیرالاسلام، کوچه مراغه ساختمون خلیج فارس واحد 302</span></div></li>
          <li><span className="ib"><Icon n="clock" /></span><div><b>ساعات کاری</b>{String(c.hours || "").split("\n").map((h, i) => <span key={i}>{h}</span>)}</div></li>
          <li><span className="ib"><Icon n="mail" /></span><div><b>ایمیل</b><span className="ltr">{c.email}</span></div></li>
        </ul>
      </section>
    </>
  );
}
