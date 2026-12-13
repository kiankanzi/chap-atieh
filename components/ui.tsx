/* Ú†Ø§Ù¾ Ø¢ØªÛŒÙ‡ â€” ØªÚ©Ù‡â€ŒÙ‡Ø§ÛŒ Ù…Ø´ØªØ±Ú© ØµÙØ­Ù‡â€ŒÙ‡Ø§: Ø³Ø±ØµÙØ­Ù‡ØŒ Ø­Ø§Ù„Øª Ø®Ø§Ù„ÛŒØŒ Ø¨Ø±Ú†Ø³Ø¨ ÙˆØ¶Ø¹ÛŒØªØŒ Ú©Ø§Ø±Øª Ù…Ø­ØµÙˆÙ„ØŒ Ù¾Ø±Ø³Ø´ Ùˆ Ù¾Ø§Ø³Ø® â€¦ */
"use client";
import Link from "next/link";
import { Fragment, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { fa, money, num, src, tg } from "@/lib/format";
import { statusLabel } from "@/lib/constants";
import type { Expert, Faq, Product } from "@/lib/types";
import type { Stat } from "@/lib/static";

export type Crumb = [string, string?];
export function Crumbs({ items, page }: { items: Crumb[]; page?: boolean }) {
  return (
    <nav className={"crumbs" + (page ? " crumbs--page" : "")} aria-label="Ù…Ø³ÛŒØ±">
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

/** ØµÙØ­Ù‡ Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª Ø¯Ø§Ø¯Ù‡ */
export const Loading = () => <p className="wait" role="status">Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØªâ€¦</p>;
/** Ø®Ø·Ø§ÛŒ Ø¯Ø±ÛŒØ§ÙØª Ø¯Ø§Ø¯Ù‡ Ø¨Ø§ Ø¯Ú©Ù…Ù‡ ØªÙ„Ø§Ø´ Ø¯ÙˆØ¨Ø§Ø±Ù‡ */
export function Failed({ message, retry }: { message?: string; retry: () => void }) {
  return (
    <PageHead title="Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø§ÛŒÙ† ØµÙØ­Ù‡ Ø¯Ø±ÛŒØ§ÙØª Ù†Ø´Ø¯" lead={message || "Ú©Ù…ÛŒ Ø¨Ø¹Ø¯ Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯."} crumbs={[["Ø®Ø§Ù†Ù‡", "/"], ["Ø®Ø·Ø§"]]}
      side={<button className="btn btn--sand" type="button" onClick={retry}><Icon n="refresh" />ØªÙ„Ø§Ø´ Ø¯ÙˆØ¨Ø§Ø±Ù‡</button>} />
  );
}

export const Badge = ({ st }: { st: string }) => <span className={`badge badge--${st}`}>{statusLabel(st)}</span>;

/** ØªØµÙˆÛŒØ± Ù…Ø­ØµÙˆÙ„Ø› Ø§Ú¯Ø± Ø¹Ú©Ø³ÛŒ Ù†Ø¯Ø§Ø´ØªÙ‡ Ø¨Ø§Ø´Ø¯ Ú©Ø§Ø´ÛŒ Ø±Ù†Ú¯ÛŒ Ø¨Ø§ Ù†Ø§Ù… Ù…Ø­ØµÙˆÙ„ */
export function Pimg({ p, i = 0, lazy = true }: { p: Product; i?: number; lazy?: boolean }) {
  return p.images[i]
    ? <img src={src(p.images[i])} alt={"Ù†Ù…ÙˆÙ†Ù‡ Ú†Ø§Ù¾ " + p.name} loading={lazy ? "lazy" : undefined} decoding="async" />
    : <span className="noimg"><b className="disp">{p.name}</b></span>;
}
export function priceText(p: Product): string {
  const pr = p.price || ({} as Product["price"]);
  if (pr.mode === "fixed" && pr.from) return money(pr.from);
  if (pr.mode === "range" && pr.from && pr.to) return `Ø§Ø² ${num(pr.from)} ØªØ§ ${money(pr.to)}`;
  if (pr.mode === "range" && pr.from) return `Ø§Ø² ${money(pr.from)}`;
  return "";
}
export function ProductCard({ p, cat, hidden }: { p: Product; cat?: string; hidden?: boolean }) {
  const price = priceText(p);
  return (
    <Link className="pc" href={`/product/${encodeURIComponent(p.id)}`} data-cat={cat} hidden={hidden}>
      <figure><Pimg p={p} /><span className="pc-go" aria-hidden="true">Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ùˆ Ø«Ø¨Øª Ø¯Ø±Ø®ÙˆØ§Ø³Øª<Icon n="go" /></span></figure>
      <div className="pc-hd"><h3>{p.name}</h3><span className="pc-min">Ø§Ø² {num(p.min)} Ø¹Ø¯Ø¯</span></div>
      <p>{p.summary}</p>{price && <span className="pc-price">{price}</span>}
    </Link>
  );
}

export function ExpertCard({ e }: { e: Expert }) {
  return (
    <div className="exp tile" data-reveal="scale">
      <span className="avatar">{(e.name || "ØŸ").trim()[0]}</span>
      <div><h3>{e.name}</h3><b>{e.role}</b><p>{e.scope}</p></div>
      <div className="exp-act">
        <a className="btn btn--line" href={`tel:${e.phone}`}><Icon n="phone" />ØªÙ…Ø§Ø³</a>
        <a className="btn btn--teal" href={tg(e.whatsapp)} target="_blank" rel="noopener"><Icon n="telegram" />ØªÙ„Ú¯Ø±Ø§Ù…</a>
      </div>
    </div>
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

/** Ù…ØªÙ† Ú†Ù†Ø¯Ø¨Ù†Ø¯ÛŒ: Ù‡Ø± Ø®Ø· ÛŒÚ© Ø¨Ù†Ø¯ */
export const Paras = ({ text }: { text: string }) => <>{String(text || "").split(/\n+/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</>;
/** Ù…ØªÙ† Ø¨Ø§ Ø´Ú©Ø³Øª Ø®Ø· */
export const Lines = ({ text }: { text: string }) => <>{String(text || "").split("\n").map((l, i, a) => <span key={i}>{l}{i < a.length - 1 && <br />}</span>)}</>;

/** Ù…ØªÙ† Ù…Ù‚Ø§Ù„Ù‡: Â«## Â» ØªÛŒØªØ±ØŒ Â«- Â» ÙÙ‡Ø±Ø³ØªØŒ Ø¨Ù‚ÛŒÙ‡ Ø®Ø·â€ŒÙ‡Ø§ Ø¨Ù†Ø¯ */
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

