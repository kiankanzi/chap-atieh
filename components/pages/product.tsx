/* چاپ آتیه — صفحه محصول و فرم درخواست */
"use client";
import Link from "@/components/Link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Crumbs, Failed, Lines, Loading, PageHead, Paras, Pimg, ProductCard, priceText } from "@/components/ui";
import { Fields, GroupedFields, scrollToField, sendFiles, shownFields, useForm, type FieldDef } from "@/components/fields";
import { api } from "@/lib/api";
import { clearDraft, getDraft, saveDraft, type Draft } from "@/lib/draft";
import { num, fa, src, srcSet, tg } from "@/lib/format";
import { useTitle, useRouteId } from "@/lib/route";
import { useSite } from "@/lib/site";
import { VIRTUAL_CONTACT_NUMBER } from "@/lib/static";
import { toast } from "@/lib/stores";
import type { Product, RequestFull } from "@/lib/types";

const designFields: FieldDef[] = [
  { id: "d-note", type: "textarea", label: "چه طرحی می‌خواهید؟", required: true, rows: 3, placeholder: "مثلاً: لوگو داریم و یک کاتالوگ ۱۶ صفحه‌ای با رنگ سازمانی می‌خواهیم." },
  { id: "d-files", type: "file", label: "فایل مرجع (لوگو، طرح قبلی یا نمونه دلخواه)" },
];

export function ProductPage() {
  const { site, error, reload, can, fresh } = useSite(), id = useRouteId();
  /* فرم محصول باید همان باشد که سرور می‌شناسد؛ اگر محتوا کهنه شده باشد تازه می‌شود */
  useEffect(() => { fresh(60000); }, [fresh]);
  const p = site?.products.find((x) => x.id === id);
  useTitle(p?.name);
  if (!site) return error ? <Failed message={error} retry={reload} /> : <ProductSkeleton />;
  if (!p || (!p.active && !can("products"))) {
    return <PageHead title="این محصول پیدا نشد" lead="ممکن است حذف یا پنهان شده باشد." crumbs={[["خانه", "/"], ["این محصول پیدا نشد"]]}
      side={<Link className="btn btn--sand" href="/products">همه محصولات<Icon n="go" cls="ic--go" /></Link>} />;
  }
  return <ProductView key={p.id} p={p} />;
}

/** پیش از رسیدن محتوا: همان چیدمان صفحه محصول. سرور (api/page.php) عکس اصلی محصول را در img[data-lcp] می‌گذارد
   تا روی گوشی‌های کند پیش از آماده شدن کامل صفحه دیده شود. */
function ProductSkeleton() {
  return (
    <>
      <span className="sr-only" role="status">در حال دریافت محصول…</span>
      <Crumbs page items={[["خانه", "/"], ["محصولات", "/products"], ["…"]]} />
      <section className="pd pd--wait" aria-hidden="true">
        <div className="pd-gal tile"><figure id="pd-main"><img data-lcp="0" alt="" /></figure></div>
        <div className="pd-info">
          <i className="products-skeleton__line products-skeleton__line--badge" />
          <i className="products-skeleton__line pd-wait-title" />
          <i className="products-skeleton__line" /><i className="products-skeleton__line products-skeleton__line--short" />
          <i className="products-skeleton__line pd-wait-box" />
          <i className="products-skeleton__line pd-wait-btn" />
        </div>
      </section>
    </>
  );
}

function ProductView({ p }: { p: Product }) {
  const { site } = useSite();
  const s = site!, c = s.settings.contact;
  const [img, setImg] = useState(0), [swap, setSwap] = useState(0);
  /* فقط برچسب دسته‌بندی (گروه اول فیلترها) زیر نام محصول */
  const tags = s.filters.slice(0, 1).flatMap((g) => g.options.filter((o) => (p.filters[g.id] || []).includes(o.id)).map((o) => o.label));
  const g0 = s.filters[0];
  const related = g0 ? s.products.filter((x) => x.active && x.id !== p.id && (x.filters[g0.id] || []).some((o) => (p.filters[g0.id] || []).includes(o))).slice(0, 4) : [];
  const price = priceText(p), req = useRef<HTMLElement>(null);
  const smooth = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth") as ScrollBehavior;
  return (
    <>
      <Crumbs page items={[["خانه", "/"], ["محصولات", "/products"], [p.name]]} />
      {!p.active && <p className="notice notice--warn"><Icon n="alert" /><span><b>این محصول پنهان است</b>فقط شما به‌عنوان مدیر آن را می‌بینید.</span></p>}
      <section className="pd">
        <div className="pd-gal tile">
          <figure id="pd-main" key={swap} className={swap ? "swap" : ""}><Pimg p={p} i={img} lazy={false} priority={img === 0} sizes="(max-width: 760px) 100vw, 45vw" /></figure>
          {p.images.length > 1 && <div className="pd-thumbs">{p.images.map((im, i) => (
            <button key={i} type="button" aria-label={`تصویر ${fa(i + 1)}`} className={i === img ? "on" : undefined} onClick={() => { setImg(i); setSwap((n) => n + 1); }}><img src={src(im)} srcSet={srcSet(im)} sizes="80px" alt="" loading="lazy" /></button>
          ))}</div>}
        </div>
        <div className="pd-info">
          <div className="tagrow">{tags.map((t, i) => <span key={i} className="tagc">{t}</span>)}</div>
          <h1>{p.name}</h1>
          <p className="pd-sum">{p.summary}</p>
          <dl className="spec"><div><dt>حداقل سفارش</dt><dd>{num(p.min)} عدد</dd></div>{p.specs.map((x, i) => <div key={i}><dt>{x.k}</dt><dd>{x.v}</dd></div>)}</dl>
          {price
            ? <div className="pd-price"><small>{p.price.mode === "range" ? "بازه قیمت" : "قیمت"}</small><b>{price}</b>{p.price.note && <span>{p.price.note}</span>}</div>
            : <div className="pd-price pd-price--none"><Icon n="info" /><span>قیمت این محصول پس از بررسی درخواست، توسط کارشناس اعلام می‌شود.</span></div>}
          <div className="cta-row">
            <button className="btn btn--teal" type="button" id="to-req" onClick={() => req.current?.scrollIntoView({ behavior: smooth() })}><Icon n="plus" />ثبت درخواست</button>
            <a className="btn btn--line" href={tg(VIRTUAL_CONTACT_NUMBER)} target="_blank" rel="noopener"><Icon n="telegram" />مشاوره در تلگرام</a>
          </div>
        </div>
      </section>

      <section className="sec reqsec" id="req" ref={req}><RequestForm p={p} /></section>

      {p.about.trim() && <section className="sec pd-about tile" data-reveal=""><h2>درباره {p.name}</h2><div className="prose"><Paras text={p.about} /></div></section>}

      {related.length > 0 && <section className="sec">
        <div className="sec-hd" data-reveal=""><div><h2>محصولات مرتبط</h2></div><Link className="textlink" href="/products">همه محصولات<Icon n="go" /></Link></div>
        <div className="grid">{related.map((x) => <ProductCard key={x.id} p={x} />)}</div>
      </section>}
    </>
  );
}

function RequestForm({ p }: { p: Product }) {
  const { site, me } = useSite(), router = useRouter(), c = site!.settings.contact;
  const draft = useMemo<Draft | null>(() => { const d = getDraft(); return d && d.pid === p.id ? d : null; }, [p.id]);
  const pf = useMemo(() => shownFields(p.form), [p.form]);
  const form = useForm(pf, draft ? draft.values : {});
  const dform = useForm(designFields, draft ? { "d-note": draft.design.note, "d-files": draft.design.files } : {});
  const [want, setWant] = useState(!!draft?.design.wanted), [hasDraft, setHasDraft] = useState(!!draft);
  const [busy, setBusy] = useState(""), [done, setDone] = useState<RequestFull | null>(null);
  const box = useRef<HTMLDivElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const vals = form.read(); if (!vals) return;
    let dv: Record<string, any> | null = null;
    if (want) { dv = dform.read(); if (!dv) return; }
    const design = { wanted: !!dv, note: dv ? dv["d-note"] : "", files: dv ? dv["d-files"] : [] };
    /* بدون ورود یا با مشخصات ناقص، فرم نگه داشته می‌شود تا پس از ورود ثبت شود */
    if (!me || !me.profileDone) {
      saveDraft({ pid: p.id, values: vals, design });
      toast(me ? "ابتدا مشخصات حساب خود را کامل کنید؛ فرم شما حفظ شده است." : "برای ثبت درخواست وارد شوید؛ فرم شما حفظ شده است.");
      router.push("/login?next=" + encodeURIComponent("/product/" + p.id));
      return;
    }
    setBusy("…");
    try {
      const label = (pct: number) => setBusy(`در حال بارگذاری فایل‌ها… ${fa(pct)}٪`);
      /* اول فایل‌ها به سرور می‌روند، بعد خود درخواست ثبت می‌شود */
      let up = await sendFiles(form, pf, vals, label);
      if (up.ok && dv) { up = await sendFiles(dform, designFields, dv, label); design.files = dv["d-files"]; }
      if (!up.ok) return;
      setBusy("…");
      const ids = (l: unknown) => (Array.isArray(l) ? l.map((x: { id: string }) => x.id) : l);
      const answers: Record<string, unknown> = {};
      pf.forEach((f) => { answers[f.id] = f.type === "file" ? ids(vals[f.id]) : vals[f.id]; });
      const r = await api("requests/create", { productId: p.id, answers, design: { wanted: design.wanted, note: design.note, files: ids(design.files) } });
      if (!r.ok) {
        const inMain = pf.some((f) => f.id === r.field), inDesign = designFields.some((f) => f.id === r.field);
        if (!inMain && !inDesign) return void toast(r.message, "err");
        (inMain ? form : dform).setError(r.field!, r.message || "");
        scrollToField(box.current, r.field!);
        return;
      }
      clearDraft();
      setDone(r.request);
      setTimeout(() => box.current?.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
    } finally { setBusy(""); }
  }

  if (done) {
    return (
      <div className="tile okcard" ref={box}>
        <span className="done-ic"><Icon n="check" /></span><h2>درخواست شما ثبت شد</h2>
        <p>کد پیگیری: <b className="ltr">{done.code}</b></p>
        <p>کارشناس ما درخواست {p.name} را بررسی می‌کند و نتیجه در پنل کاربری شما ثبت می‌شود.</p>
        <div className="cta-row"><Link className="btn btn--teal" href={`/panel/requests/${done.id}`}>پیگیری درخواست<Icon n="go" cls="ic--go" /></Link><Link className="btn btn--line" href="/products">ثبت درخواست دیگر</Link></div>
      </div>
    );
  }
  return (
    <>
      <div className="req-main" ref={box}>
        {p.notice.on && (p.notice.title || p.notice.text) && <div className="notice" data-reveal=""><Icon n="info" /><span><b>{p.notice.title}</b><Lines text={p.notice.text} /></span></div>}
        <form className="tile req-form" id="req-form" noValidate data-reveal="" onSubmit={submit} ref={(el) => { form.ref.current = el; dform.ref.current = el; }}>
          <h2>فرم درخواست {p.name}</h2>
          <p className="lead">مشخصات سفارش را وارد کنید؛ کارشناس پس از بررسی با شما تماس می‌گیرد.</p>
          {hasDraft && <p className="hint"><Icon n="check" />اطلاعاتی که قبلاً وارد کرده بودید در فرم قرار گرفت. <button className="textlink" type="button" id="draft-clear"
            onClick={() => { clearDraft(); form.reset(); dform.reset(); setWant(false); setHasDraft(false); }}>پاک‌کردن فرم</button></p>}
          <GroupedFields fields={pf} form={form} />
          {p.design.on && <div className="design">
            <label className="chk chk--big"><input type="checkbox" id="d-want" checked={want} onChange={(e) => setWant(e.target.checked)} />
              <span>نیاز به طراحی یا بازطراحی دارم<small>اگر فایل آماده چاپ ندارید یا می‌خواهید طرح فعلی‌تان اصلاح شود، طراح ما با شما هماهنگ می‌کند.</small></span></label>
            <div className="design-more" id="d-more" hidden={!want}><Fields fields={designFields} form={dform} ns="d" /></div>
          </div>}
          <div className="req-submit">
            <button className={"btn btn--teal btn--lg" + (busy ? " is-busy" : "")} type="submit" disabled={!!busy}>{busy && busy !== "…" ? busy : <><Icon n="check" />ثبت درخواست</>}</button>
            <small>{me ? "پس از ثبت، وضعیت درخواست را در پنل کاربری می‌بینید." : "برای ثبت نهایی از شما می‌خواهیم وارد شوید؛ اطلاعات فرم حفظ می‌شود."}</small>
          </div>
        </form>
      </div>
      <aside className="req-side">
        <div className="tile after" data-reveal=""><h3>پس از ثبت چه می‌شود؟</h3>
          <ol><li><b>بررسی کارشناس</b>درخواست و فایل شما بررسی می‌شود.</li><li><b>پیش‌فاکتور</b>مبلغ و زمان تحویل در پنل شما ثبت می‌شود.</li><li><b>چاپ و تحویل</b>مراحل را در پنل کاربری دنبال می‌کنید.</li></ol></div>
        <div className="tile help-tile" data-reveal=""><h3>پرسشی دارید؟</h3><p>پیش از ثبت درخواست با کارشناس صحبت کنید.</p>
          <a className="btn btn--sand" href={`tel:${c.tel}`}><Icon n="phone" /><span className="ltr">{c.phone}</span></a></div>
      </aside>
    </>
  );
}
