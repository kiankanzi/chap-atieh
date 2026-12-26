/* چاپ آتیه — تکه‌های مشترک صفحه‌ها: سرصفحه، حالت خالی، برچسب وضعیت، کارت محصول، پرسش و پاسخ … */
"use client";
import Link from "@/components/Link";
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "./Icon";
import { dims, fa, money, num, src, srcSet, tg } from "@/lib/format";
import { statusLabel } from "@/lib/constants";
import type { Client, Faq, Product } from "@/lib/types";
import type { Stat } from "@/lib/static";

export type Crumb = [string, string?];
export function Crumbs({ items, page }: { items: Crumb[]; page?: boolean }) {
  return (
    <nav className={"crumbs" + (page ? " crumbs--page" : "")} aria-label="مسیر">
      {items.map(([l, h], i) => (h ? <Fragment key={i}><Link href={h}>{l}</Link><i>/</i></Fragment> : <span key={i}>{l}</span>))}
    </nav>
  );
}

export function PageHead({ title, lead, crumbs, side, light }: { title: string; lead?: string; crumbs?: Crumb[]; side?: ReactNode; light?: boolean }) {
  return (
    <header className={"ph" + (light ? " ph--light" : "")}>
      {crumbs && <Crumbs items={crumbs} />}
      <div className="ph-row"><div><h1>{title}</h1>{lead && <p>{lead}</p>}</div>{side}</div>
    </header>
  );
}

export function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return <div className="empty"><b>{title}</b>{text}{children && <div style={{ marginTop: 14 }}>{children}</div>}</div>;
}

/** صفحه در حال دریافت داده */
export const Loading = () => <p className="wait" role="status">در حال دریافت…</p>;
/** خطای دریافت داده با دکمه تلاش دوباره */
export function Failed({ message, retry }: { message?: string; retry: () => void }) {
  return (
    <PageHead title="اطلاعات این صفحه دریافت نشد" lead={message || "کمی بعد دوباره تلاش کنید."} crumbs={[["خانه", "/"], ["خطا"]]}
      side={<button className="btn btn--sand" type="button" onClick={retry}><Icon n="refresh" />تلاش دوباره</button>} />
  );
}

export const Badge = ({ st }: { st: string }) => <span className={`badge badge--${st}`}>{statusLabel(st)}</span>;

/** تصویر محصول؛ اگر عکسی نداشته باشد کاشی رنگی با نام محصول */
/** پهنای نمایش کارت محصول: دو ستون روی گوشی، حدود ۳۲۰ پیکسل روی رایانه */
export const CARD_SIZES = "(max-width: 760px) 50vw, 320px";
export function Pimg({ p, i = 0, lazy = true, priority = false, sizes = CARD_SIZES }: { p: Product; i?: number; lazy?: boolean; priority?: boolean; sizes?: string }) {
  const im = p.images[i], set = srcSet(im);
  return im
    ? <img src={src(im)} srcSet={set} sizes={set ? sizes : undefined} alt={"نمونه چاپ " + p.name} loading={lazy ? "lazy" : undefined} decoding="async" fetchPriority={priority ? "high" : undefined} />
    : <span className="noimg"><b className="disp">{p.name}</b></span>;
}
export function priceText(p: Product): string {
  const pr = p.price || ({} as Product["price"]);
  if (pr.mode === "fixed" && pr.from) return money(pr.from);
  if (pr.mode === "range" && pr.from && pr.to) return `از ${num(pr.from)} تا ${money(pr.to)}`;
  if (pr.mode === "range" && pr.from) return `از ${money(pr.from)}`;
  return "";
}
export function ProductCard({ p, cat, hidden, priority = false }: { p: Product; cat?: string; hidden?: boolean; priority?: boolean }) {
  const price = priceText(p);
  return (
    <Link className="pc" href={`/product/${encodeURIComponent(p.id)}`} data-cat={cat} hidden={hidden}>
      <figure><Pimg p={p} lazy={!priority} priority={priority} /><span className="pc-go" aria-hidden="true">مشاهده و ثبت درخواست<Icon n="go" /></span></figure>
      <div className="pc-hd"><h3>{p.name}</h3><span className="pc-min">از {num(p.min)} عدد</span></div>
      <p>{p.summary}</p>{price && <span className="pc-price">{price}</span>}
    </Link>
  );
}

export function FaqList({ list, ns = "faq" }: { list: Faq[]; ns?: string }) {
  const [open, setOpen] = useState(-1);
  return (
    <>
      {list.map((f, i) => (
        <div className={"faq-item" + (open === i ? " open" : "")} key={f.id || i}>
          <h3><button className="faq-q" type="button" aria-expanded={open === i} aria-controls={`${ns}-${i}`} onClick={() => setOpen(open === i ? -1 : i)}>
            <span>{f.q}</span><span className="faq-ic"><Icon n="plus" /></span></button></h3>
          <div className="faq-a" id={`${ns}-${i}`} role="region"><div><p>{f.a}</p></div></div>
        </div>
      ))}
    </>
  );
}

export function StatValue({ s }: { s: Stat }) {
  if (s.text) return <>{s.text}</>;
  return <span data-count={s.n} data-pre={s.pre} data-suf={s.suf}>{s.pre}{fa(s.n)}{s.suf}</span>;
}

/** متن چندبندی: هر خط یک بند */
export const Paras = ({ text }: { text: string }) => <>{String(text || "").split(/\n+/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</>;
/** متن با شکست خط */
export const Lines = ({ text }: { text: string }) => <>{String(text || "").split("\n").map((l, i, a) => <span key={i}>{l}{i < a.length - 1 && <br />}</span>)}</>;

/** متن مقاله: «## » تیتر، «- » فهرست، بقیه خط‌ها بند */
export function Prose({ body }: { body: string }) {
  const out: ReactNode[] = [];
  let list: string[] | null = null;
  const flush = () => { if (list) { const l = list; out.push(<ul key={out.length}>{l.map((x, i) => <li key={i}>{x}</li>)}</ul>); list = null; } };
  String(body || "").split("\n").forEach((raw) => {
    const line = raw.trim();
    if (line.startsWith("- ")) { (list = list || []).push(line.slice(2)); return; }
    flush();
    if (line) out.push(line.startsWith("## ") ? <h2 key={out.length}>{line.slice(3)}</h2> : <p key={out.length}>{line}</p>);
  });
  flush();
  return <>{out}</>;
}

/** «همکاری با برندهای برتر» (صفحه اصلی و درباره ما): دو ردیف لوگو که پیوسته حرکت می‌کنند؛ ردیف اول از چپ به راست و ردیف دوم از راست به چپ.
 *  فهرست کمتر از ۶ لوگو یک ردیف می‌شود. */
export function Clients({ list }: { list: Client[] }) {
  if (!list.length) return null;
  const half = Math.ceil(list.length / 2);
  const rows = list.length >= 6 ? [list.slice(0, half), list.slice(half)] : [list];
  return (
    <section className="sec clients" aria-labelledby="clients-h" data-reveal="">
      <div className="sec-hd"><div><h2 id="clients-h">همکاری با برندهای برتر</h2><p>برخی از برندهایی که کارهای چاپی‌شان را به ما سپرده‌اند.</p></div></div>
      <div className="tile cl-rows">{rows.map((r, i) => <LogoRow key={i} list={r} toLeft={i === 1} />)}</div>
    </section>
  );
}

/** یک ردیف: لوگوها آن‌قدر تکرار می‌شوند که یک دور از پهنای کادر بیشتر شود، و آن دور دوبار پشت هم می‌آید؛
 *  جابه‌جایی به اندازه نیمی از نوار (یک دور کامل) است، پس پایان و آغاز حرکت یکی است و درزی دیده نمی‌شود.
 *  فقط نخستین نسخه هر لوگو برای صفحه‌خوان خوانده می‌شود.
 *  تصویرها تا نزدیک‌شدن ردیف به صفحه دریافت نمی‌شوند؛ از آن پس همه با هم، تا لوگویی که از کنار وارد می‌شود خالی نماند.
 *  پهنا و ارتفاع لوگوهای سایت (dims) جایشان را پیش از دریافت نگه می‌دارد تا نوار جابه‌جا نشود. */
function LogoRow({ list, toLeft }: { list: Client[]; toLeft: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (typeof IntersectionObserver === "undefined") { setNear(true); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  const reps = Math.max(1, Math.ceil(8 / list.length));
  const items = Array.from({ length: reps * 2 }, (_, r) => list.map((k, i) => {
    const copy = r > 0;
    return <span key={r + "-" + i} className="cl" aria-hidden={copy || undefined} style={{ "--h": +k.h || 1 } as CSSProperties}>
      <img src={src(k.logo)} srcSet={srcSet(k.logo)} sizes="240px" {...dims(k.logo)} alt={copy ? "" : k.name} title={k.name} loading={near ? "eager" : "lazy"} decoding="async" draggable={false} />
    </span>;
  }));
  return (
    <div ref={ref} className={"cl-row" + (toLeft ? " cl-row--left" : "")}>
      <div className="cl-track" style={{ "--dur": reps * list.length * 2.8 + "s" } as CSSProperties}>{items}</div>
    </div>
  );
}
