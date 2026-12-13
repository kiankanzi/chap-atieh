/* چاپ آتیه — نمونه کارها، مقاله‌ها، پرسش‌های رایج، درباره ما و تماس با ما */
"use client";
import Link from "@/components/Link";
import { useEffect, useState, type CSSProperties, type ReactElement } from "react";
import { Icon } from "@/components/Icon";
import { modal } from "@/components/Overlays";
import { Crumbs, Empty, ExpertCard, Failed, FaqList, Loading, PageHead, Paras, Prose, StatValue } from "@/components/ui";
import { dims, fa, jdate, src, srcSet, tg } from "@/lib/format";
import { useTitle, useRouteId } from "@/lib/route";
import { useSite } from "@/lib/site";
import { HERO, STATS, STEPS, VIRTUAL_CONTACT_NUMBER } from "@/lib/static";
import type { Article, Site } from "@/lib/types";

const v = (o: Record<string, string | number>) => o as CSSProperties;
const home: [string, string] = ["خانه", "/"];
/** صفحه منتظر محتوای سایت؛ اگر نرسید خطا با دکمه تلاش دوباره */
function useContent(): Site | ReactElement {
  const { site, error, reload } = useSite();
  if (site) return site;
  return error ? <Failed message={error} retry={reload} /> : <Loading />;
}
const isSite = (x: Site | ReactElement): x is Site => !!(x as Site).settings;

/* ════════ نمونه کارها ════════ */
export function SamplesPage() {
  const d = useContent();
  const [tag, setTag] = useState("");
  /* سرصفحه پیش از رسیدن محتوا هم دیده می‌شود */
  const head = <PageHead crumbs={[home, ["نمونه کارها"]]} title="نمونه کارهای چاپ‌شده" lead="گزیده‌ای از سفارش‌هایی که چاپ و تحویل داده‌ایم. برای دیدن در اندازه بزرگ روی هر تصویر بزنید." />;
  if (!isSite(d)) return <>{head}{d}</>;
  const list = d.samples, tags = [...new Set(list.map((s) => s.tag).filter(Boolean))];
  return (
    <>
      {head}
      <div className="sec-tools" style={{ marginTop: 20 }}><div className="chips" id="s-chips" role="group" aria-label="دسته نمونه کار">
        <button className="chipbtn" type="button" aria-pressed={!tag} onClick={() => setTag("")}>همه</button>
        {tags.map((t) => <button key={t} className="chipbtn" type="button" aria-pressed={tag === t} onClick={() => setTag(t)}>{t}</button>)}
      </div></div>
      <div className="sgrid" id="sgrid">
        {list.length ? list.map((s, i) => (
          <button key={s.id} className="sg" type="button" hidden={!!tag && s.tag !== tag} data-reveal="scale" style={v({ "--d": (i % 3) * 70 + "ms" })}
            onClick={() => modal(s.title, () => <figure className="lightbox"><img src={src(s.img)} alt={s.title} /><figcaption>{s.tag}</figcaption></figure>, true)}>
            <img src={src(s.img)} srcSet={srcSet(s.img)} sizes="(max-width: 760px) 100vw, 33vw" {...dims(s.img)} alt={s.title} loading="lazy" /><span><b>{s.title}</b><small>{s.tag}</small></span></button>
        )) : <Empty title="هنوز نمونه کاری ثبت نشده است" />}
      </div>
    </>
  );
}

/* ════════ مقاله‌ها ════════ */
const published = (d: Site) => d.articles.filter((a) => a.published).sort((a, b) => b.date.localeCompare(a.date));
const artMeta = (a: Article) => `${jdate(a.date)} | ${fa(a.mins)} دقیقه مطالعه`;
const artHref = (a: Article) => `/articles/${encodeURIComponent(a.id)}`;
function ArtCard({ a, i = 0 }: { a: Article; i?: number }) {
  return (
    <Link className="ac tile" href={artHref(a)} data-reveal="" style={v({ "--d": (i % 3) * 80 + "ms" })}>
      <figure>{a.img && <img src={src(a.img)} srcSet={srcSet(a.img)} sizes="(max-width: 760px) 100vw, 33vw" alt="" loading="lazy" />}<span className="tagc">{a.tag}</span></figure>
      <div><h3>{a.title}</h3><p>{a.excerpt}</p><small>{artMeta(a)}</small></div>
    </Link>
  );
}
export function ArticlesPage() {
  const d = useContent();
  /* سرصفحه پیش از رسیدن محتوا هم دیده می‌شود */
  const head = <PageHead crumbs={[home, ["مقاله‌ها"]]} title="مقاله‌ها و راهنمای چاپ" lead="نکته‌هایی درباره کاغذ، آماده‌سازی فایل و خدمات تکمیلی که پیش از سفارش به کارتان می‌آید." />;
  if (!isSite(d)) return <>{head}{d}</>;
  const [first, ...rest] = published(d);
  return (
    <>
      {head}
      {first ? <>
        <Link className="ac ac--lead tile" href={artHref(first)} data-reveal="">
          <figure>{first.img && <img src={src(first.img)} srcSet={srcSet(first.img)} sizes="(max-width: 760px) 100vw, 50vw" alt="" />}</figure>
          <div><span className="tagc">{first.tag}</span><h2>{first.title}</h2><p>{first.excerpt}</p><small>{artMeta(first)}</small><span className="textlink">ادامه مطلب<Icon n="go" /></span></div>
        </Link>
        <div className="agrid">{rest.map((a, i) => <ArtCard key={a.id} a={a} i={i} />)}</div>
      </> : <Empty title="هنوز مقاله‌ای منتشر نشده است" />}
    </>
  );
}
export function ArticlePage() {
  const { can } = useSite(), d = useContent(), id = useRouteId();
  const a = isSite(d) ? d.articles.find((x) => x.id === id) : undefined;
  useTitle(a?.title);
  if (!isSite(d)) return d;
  if (!a || (!a.published && !can("articles"))) {
    return <PageHead title="این مقاله پیدا نشد" lead="ممکن است حذف یا پنهان شده باشد." crumbs={[home, ["این مقاله پیدا نشد"]]}
      side={<Link className="btn btn--sand" href="/articles">همه مقاله‌ها<Icon n="go" cls="ic--go" /></Link>} />;
  }
  const more = published(d).filter((x) => x.id !== a.id).slice(0, 3);
  return (
    <>
      <article className="art">
        <Crumbs page items={[home, ["مقاله‌ها", "/articles"], [a.tag]]} />
        <h1>{a.title}</h1><p className="art-meta">{!a.published && <><b>پیش‌نویس</b> | </>}{a.tag} | {artMeta(a)}</p>
        {a.img && <figure className="art-img"><img src={src(a.img)} srcSet={srcSet(a.img)} sizes="(max-width: 860px) 100vw, 820px" alt="" /></figure>}
        <p className="art-lead">{a.excerpt}</p>
        <div className="prose"><Prose body={a.body} /></div>
      </article>
      {more.length > 0 && <section className="sec"><div className="sec-hd"><div><h2>مقاله‌های دیگر</h2></div><Link className="textlink" href="/articles">همه مقاله‌ها<Icon n="go" /></Link></div>
        <div className="agrid">{more.map((x, i) => <ArtCard key={x.id} a={x} i={i} />)}</div></section>}
    </>
  );
}

/* ════════ پرسش‌های رایج ════════ */
export function FaqPage() {
  const d = useContent();
  /* سرصفحه پیش از رسیدن محتوا هم دیده می‌شود */
  const head = <PageHead crumbs={[home, ["پرسش‌های رایج"]]} title="پرسش‌های رایج" lead="پاسخ پرسش‌هایی که مشتریان پیش از سفارش بیشتر می‌پرسند." />;
  if (!isSite(d)) return <>{head}{d}</>;
  return (
    <>
      {head}
      <div className="faq-page">
        <div className="tile faq-box" data-reveal="">{d.faqs.length ? <FaqList list={d.faqs} /> : <Empty title="هنوز پرسشی ثبت نشده است" />}</div>
        <aside className="tile help-tile" data-reveal="" style={v({ "--d": "100ms" })}><h3>پاسخ خود را پیدا نکردید؟</h3><p>کارشناسان ما در ساعات کاری پاسخ‌گو هستند.</p>
          <Link className="btn btn--sand" href="/contact">تماس با ما<Icon n="go" cls="ic--go" /></Link></aside>
      </div>
    </>
  );
}

/* ════════ درباره ما ════════ */
function Clients({ d }: { d: Site }) {
  if (!d.clients.length) return null;
  const logos = d.clients.map((k, i) => <span key={i} className="cl" style={v({ "--h": +k.h || 1 })}><img src={src(k.logo)} srcSet={srcSet(k.logo)} sizes="200px" alt={k.name} loading="lazy" /></span>);
  return (
    <section className="sec tile clients" aria-label="مشتریان" data-reveal=""><h2>همکاری با برندهای برتر</h2>
      <div className="marquee" style={v({ "--dur": "36s" })}><div className="marquee-track">{logos}{logos}{logos}{logos}</div></div></section>
  );
}
function Experts({ d, title }: { d: Site; title: string }) {
  if (!d.experts.length) return null;
  return (
    <section className="sec"><div className="sec-hd" data-reveal=""><div><h2>{title}</h2><p>برای هر گروه محصول، مستقیم با کارشناس همان بخش صحبت کنید.</p></div></div>
      <div className="exps">{d.experts.map((e) => <ExpertCard key={e.id} e={e} />)}</div></section>
  );
}
export function AboutPage() {
  const d = useContent();
  /* سرصفحه پیش از رسیدن محتوا هم دیده می‌شود */
  const head = <PageHead crumbs={[home, ["درباره ما"]]} title="درباره چاپ آتیه" lead="چاپخانه افست و تبلیغات در بورس چاپ تهران." />;
  if (!isSite(d)) return <>{head}{d}</>;
  const ab = d.settings.about;
  return (
    <>
      {head}
      <section className="about">
        <div className="tile about-text" data-reveal=""><h2>{ab.title}</h2><div className="prose"><Paras text={ab.body} /></div>
          <div className="cta-row"><Link className="btn btn--teal" href="/products">مشاهده محصولات<Icon n="go" cls="ic--go" /></Link><Link className="btn btn--line" href="/contact">تماس با ما</Link></div></div>
        <figure className="about-img" data-reveal="" style={v({ "--d": "100ms" })}><img src={HERO.photo} srcSet={srcSet(HERO.photo)} sizes="(max-width: 760px) 100vw, 50vw" alt="دستگاه چاپ افست" loading="lazy" fetchPriority="low" /><figcaption>{HERO.chip}</figcaption></figure>
      </section>
      <section className="strip strip--flat" aria-label="چاپ آتیه در یک نگاه"><dl>{STATS.map((s, i) => <div key={i} data-reveal="" style={v({ "--d": i * 90 + "ms" })}><dd><StatValue s={s} /></dd><dt>{s.label}</dt></div>)}</dl></section>
      <section className="sec"><div className="sec-hd" data-reveal=""><div><h2>روند کار ما</h2><p>از مشاوره تا تحویل، هفت گام روشن.</p></div></div>
        <div className="steps">{STEPS.map((s, i) => <div key={i} className="st" data-reveal="scale" style={v({ "--d": i * 60 + "ms" })}><span className="disp">{fa(i + 1)}</span><h3>{s.t}</h3><p>{s.d}</p></div>)}
          <Link className="st st-cta" href="/products" data-reveal="scale" style={v({ "--d": "420ms" })}><h3>از گام اول شروع کنید</h3><span className="btn btn--teal"><Icon n="plus" />ثبت درخواست چاپ</span></Link></div></section>
      <Experts d={d} title="کارشناسان ما" />
      <Clients d={d} />
    </>
  );
}

/* ════════ تماس با ما ════════ */
export function ContactPage() {
  const d = useContent();
  /* سرصفحه پیش از رسیدن محتوا هم دیده می‌شود */
  const head = <PageHead crumbs={[home, ["تماس با ما"]]} title="تماس با چاپ آتیه" lead="برای استعلام قیمت، مشاوره یا هماهنگی بازدید از شوروم با ما در تماس باشید." />;
  if (!isSite(d)) return <>{head}{d}</>;
  const c = d.settings.contact;
  const soc = ([["instagram", "اینستاگرام"], ["telegram", "تلگرام"], ["bale", "بله"], ["eitaa", "ایتا"]] as const).filter(([k]) => c[k]);
  const virtualLinks: Record<string, string> = {
    telegram: tg(VIRTUAL_CONTACT_NUMBER),
    bale: "https://ble.ir/" + VIRTUAL_CONTACT_NUMBER,
    eitaa: "https://eitaa.com/" + VIRTUAL_CONTACT_NUMBER,
  };
  return (
    <>
      {head}
      <section className="cgrid">
        <div className="ct ct--dark" data-reveal=""><span className="ib"><Icon n="phone" /></span><h2>تلفن</h2><p className="ct-big ltr">{c.phone}</p><a className="btn btn--sand" href={`tel:${c.tel}`}><Icon n="phone" />تماس تلفنی</a></div>
        <div className="ct ct--teal" data-reveal="" style={v({ "--d": "80ms" })}><span className="ib"><Icon n="telegram" /></span><h2>تلگرام</h2><p className="ct-big ltr">{VIRTUAL_CONTACT_NUMBER}</p><a className="btn btn--white" href={tg(VIRTUAL_CONTACT_NUMBER)} target="_blank" rel="noopener"><Icon n="telegram" />پیام در تلگرام</a></div>
        <div className="ct tile" data-reveal="" style={v({ "--d": "160ms" })}><span className="ib"><Icon n="clock" /></span><h2>ساعات کاری</h2>{String(c.hours || "").split("\n").map((h, i) => <p key={i}>{h}</p>)}</div>
        <div className="ct tile ct--w2" data-reveal=""><span className="ib"><Icon n="pin" /></span><h2>دفتر مرکزی و شوروم</h2><p>{c.address}</p>{c.workshop && <><h2 style={{ marginTop: 14 }}>کارگاه چاپ</h2><p>{c.workshop}</p></>}</div>
        <div className="ct tile" data-reveal="" style={v({ "--d": "80ms" })}><span className="ib"><Icon n="mail" /></span><h2>ایمیل</h2><p className="ltr">{c.email}</p>
          {soc.length > 0 && <><h2 style={{ marginTop: 14 }}>شبکه‌های اجتماعی</h2><div className="socs">{soc.map(([k, l]) => <a key={k} className={"soc soc--" + k} href={virtualLinks[k] || c[k]} target="_blank" rel="noopener" aria-label={l} title={l}><Icon n={k} /></a>)}</div></>}</div>
      </section>
      <Experts d={d} title="مشاوره مستقیم با کارشناس" />
    </>
  );
}
