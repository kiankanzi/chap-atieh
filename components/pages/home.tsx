/* چاپ آتیه — صفحه اصلی */
"use client";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Loading, ProductCard, StatValue, Failed } from "@/components/ui";
import { useSite } from "@/lib/site";
import { fa, src, tg } from "@/lib/format";
import { BRAND, HERO, STATS, STEPS } from "@/lib/static";
import type { CSSProperties } from "react";

/* جای هر برگه: [جابه‌جایی افقی، عمودی، چرخش، میزان واکنش به نشانگر] */
const PLACE = [[-1.7, 0.24, -16, 26], [-0.86, 0.07, -8, 16], [0, 0, 0, 8], [0.86, 0.07, 8, 16], [1.7, 0.24, 16, 26]];
const SPANS = ["w2 h2", "", "h2", "", "", "w2", "", "w2", ""];
const v = (o: Record<string, string | number>) => o as CSSProperties;

export function HomePage() {
  const { site, error, reload } = useSite();
  const hero = useRef<HTMLElement>(null), fan = useRef<HTMLDivElement>(null);
  const [cat, setCat] = useState("");
  useEffect(() => {
    if (!site) return;
    const h = hero.current, f = fan.current;
    if (!h || !f) return;
    requestAnimationFrame(() => requestAnimationFrame(() => h.classList.add("go")));
    const t = setTimeout(() => f.classList.add("live"), 1700);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const move = (e: PointerEvent) => {
      const r = h.getBoundingClientRect();
      f.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      f.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    };
    if (!reduced && matchMedia("(hover:hover)").matches) h.addEventListener("pointermove", move);
    return () => { clearTimeout(t); h.removeEventListener("pointermove", move); };
  }, [site]);

  if (!site) return error ? <Failed message={error} retry={reload} /> : <Loading />;
  const c = site.settings.contact, byId = (id: string) => site.products.find((p) => p.id === id);
  const active = site.products.filter((p) => p.active);
  const feat = site.settings.featuredProducts.map(byId).filter((p) => p && p.active) as typeof active;
  const fanP = HERO.fan.map(byId).filter((p) => p && p.active && p.images[0]) as typeof active;
  active.forEach((p) => { if (fanP.length < 5 && p.images[0] && !fanP.includes(p)) fanP.push(p); });
  const cats = site.filters[0] || { id: "", name: "", options: [] };
  const samples = site.samples.filter((s) => s.featured).slice(0, 9);
  let wi = 0;

  return (
    <>
      <section className="hero" id="hero" ref={hero}>
        <div className="hero-bg" aria-hidden="true"><picture><source type="image/webp" srcSet="/assets/img/hero-press-640.webp 640w, /assets/img/hero-press-960.webp 960w, /assets/img/hero-press-1440.webp 1440w" sizes="(max-width: 760px) 100vw, 90vw" /><img className="hero-photo" src={HERO.photo} alt="" fetchPriority="high" decoding="async" width="1312" height="816" /></picture><span className="hero-shade" /><span className="blob blob--a" /><span className="blob blob--b" /></div>
        <div className="hero-logo"><img src={BRAND.logo} alt={`${BRAND.name}، ${BRAND.tag}`} /></div>
        <h1>{HERO.lines.map((line, li) => (
          <Fragment key={li}>{li > 0 && <br />}{line.map(([w, hi], i) => <Fragment key={i}>{i > 0 && " "}<span className={"w" + (hi ? " w--hi" : "")}><span style={v({ "--i": wi++ })}>{w}</span></span></Fragment>)}</Fragment>
        ))}</h1>
        <p className="hero-lead hero-fade" style={v({ "--d": "550ms" })}>{HERO.text}</p>
        <div className="cta-row hero-fade" style={v({ "--d": "650ms" })}>
          <Link className="btn btn--sand" href="/contact"><Icon n="chat" />مشاوره با کارشناس</Link>
          <Link className="btn btn--ghost-light" href="/products">مشاهده محصولات<Icon n="go" cls="ic--go" /></Link>
        </div>
        <div className="fan" id="fan" ref={fan}>
          {fanP.map((p, i) => {
            const [x, y, r, k] = PLACE[i];
            return <Link key={p.id} className="fc" href={`/product/${encodeURIComponent(p.id)}`} style={v({ "--x": x, "--y": y, "--r": r + "deg", "--k": k, "--i": i, zIndex: 3 - Math.abs(i - 2) })}>
              <img src={src(p.images[0])} alt={"نمونه چاپ " + p.name} /><span>{p.name}</span></Link>;
          })}
        </div>
      </section>

      <section className="strip" aria-label="چاپ آتیه در یک نگاه"><dl>{STATS.map((s, i) => <div key={i} data-reveal="" style={v({ "--d": i * 90 + "ms" })}><dd><StatValue s={s} /></dd><dt>{s.label}</dt></div>)}</dl></section>

      <section className="sec">
        <div className="sec-hd" data-reveal="">
          <div><h2>پرفروش‌ترین محصولات چاپی</h2><p>محبوب‌ترین سفارش‌های مشتریان ما. فهرست کامل را در صفحه محصولات ببینید.</p></div>
          <Link className="btn btn--ink" href="/products">مشاهده همه محصولات<Icon n="go" cls="ic--go" /></Link>
        </div>
        {cats.options.length > 0 && <div className="sec-tools" data-reveal=""><div className="chips" id="p-chips" role="group" aria-label={cats.name}>
          <button className="chipbtn" aria-pressed={!cat} onClick={() => setCat("")}>همه</button>
          {cats.options.map((o) => <button key={o.id} className="chipbtn" aria-pressed={cat === o.id} onClick={() => setCat(o.id)}>{o.label}</button>)}
        </div></div>}
        <div className="grid" id="grid">
          {feat.map((p) => <ProductCard key={p.id} p={p} cat={(p.filters[cats.id] || []).join(" ")} hidden={!!cat && !(p.filters[cats.id] || []).includes(cat)} />)}
          <Link className="pc more" href="/products"><div><span className="disp">{fa(active.length)}</span><small>محصول چاپی در فهرست کامل</small></div><b>مشاهده همه محصولات<Icon n="go" /></b></Link>
        </div>
      </section>

      <section className="sec">
        <div className="sec-hd" data-reveal="">
          <div><h2>نمونه کارهای چاپ‌شده</h2><p>چند نمونه از سفارش‌های تحویل‌شده. بقیه را در صفحه نمونه کارها ببینید.</p></div>
          <Link className="btn btn--ink" href="/samples">مشاهده همه نمونه کارها<Icon n="go" cls="ic--go" /></Link>
        </div>
        <div className="mosaic">
          {samples.map((s, i) => <Link key={s.id} className={"mz " + (SPANS[i] || "")} href="/samples" data-reveal="scale" style={v({ "--d": (i % 4) * 70 + "ms" })}><img src={src(s.img)} alt={s.title} loading="lazy" /><span className="cap">{s.title}</span></Link>)}
          <Link className="mz-more" href="/samples" data-reveal="scale" style={v({ "--d": "140ms" })}><span className="disp">نمونه‌های بیشتر</span><b>همه نمونه کارها<Icon n="go" /></b></Link>
        </div>
      </section>

      <section className="sec">
        <div className="sec-hd" data-reveal=""><div><h2>از مشاوره تا تحویل، در ۷ گام</h2></div><Link className="textlink" href="/products">ثبت درخواست چاپ<Icon n="go" /></Link></div>
        <ol className="steps-row" data-reveal="">{STEPS.map((s, i) => <li key={i} title={s.d}><span className="disp">{fa(i + 1)}</span>{s.t}</li>)}</ol>
      </section>

      <section className="sec contact" data-reveal="">
        <div>
          <h2>سفارش و استعلام قیمت</h2>
          <p>برای استعلام قیمت یا هماهنگی بازدید از شوروم، تماس بگیرید یا در تلگرام پیام دهید.</p>
          <div className="cta-row">
            <a className="btn btn--sand" href={`tel:${c.tel}`}><Icon n="phone" /><span className="ltr">{c.phone}</span></a>
            <a className="btn btn--ghost-light" href={tg(c.whatsapp)} target="_blank" rel="noopener"><Icon n="telegram" />پیام در تلگرام</a>
            <Link className="btn btn--ghost-light" href="/contact">همه راه‌های تماس<Icon n="go" cls="ic--go" /></Link>
          </div>
        </div>
        <ul className="info">
          <li><span className="ib"><Icon n="pin" /></span><div><b>دفتر مرکزی و شوروم</b><span>{c.address}</span></div></li>
          <li><span className="ib"><Icon n="clock" /></span><div><b>ساعات کاری</b>{String(c.hours || "").split("\n").map((h, i) => <span key={i}>{h}</span>)}</div></li>
          <li><span className="ib"><Icon n="mail" /></span><div><b>ایمیل</b><span className="ltr">{c.email}</span></div></li>
        </ul>
      </section>
    </>
  );
}
