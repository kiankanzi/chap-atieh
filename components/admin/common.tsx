/* چاپ آتیه — ابزارهای مشترک پنل مدیریت: قاب و زبانه‌ها، بررسی دسترسی، ویرایشگر فهرست‌ها،
   کتابخانه تصاویر و ذخیره با پیام */
"use client";
import Link from "@/components/Link";
import { useCallback, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { modal } from "@/components/Overlays";
import { Loading, PageHead } from "@/components/ui";
import { uploadImage, type Res } from "@/lib/api";
import { clone, en, fa, fullName, src } from "@/lib/format";
import { useSignedIn } from "@/lib/guard";
import { useSite } from "@/lib/site";
import { toast } from "@/lib/stores";
import { roleInfo, type Cap } from "@/lib/constants";
import type { Me } from "@/lib/types";

export const TABS: [string, string, string, Cap[] | null][] = [
  ["/admin", "داشبورد", "home", null], ["/admin/requests", "درخواست‌ها", "inbox", ["requests", "requests.design"]],
  ["/admin/products", "محصولات", "grid", ["products"]], ["/admin/filters", "فیلترها", "filter", ["filters"]],
  ["/admin/users", "کاربران", "users", ["users"]], ["/admin/articles", "مقاله‌ها", "book", ["articles"]],
  ["/admin/samples", "نمونه کارها", "image", ["samples"]], ["/admin/content", "محتوای سایت", "cog", ["content"]],
];
const ANY: Cap[] = ["requests", "requests.design", "products", "filters", "users", "articles", "samples", "content"];

/** کاربر واردشده با دست‌کم یکی از دسترسی‌ها؛ وگرنه صفحه «دسترسی ندارید» */
export function useAdmin(caps: Cap[] = ANY): Me | ReactNode {
  const me = useSignedIn(), { can, site, error, reload } = useSite();
  if (!me || (!site && !error)) return <Loading />;
  if (!caps.some((c) => can(c))) return <PageHead title="دسترسی ندارید" lead="نقش کاربری شما اجازه دیدن این بخش را ندارد." crumbs={[["خانه", "/"], ["دسترسی"]]} />;
  if (!site) return <PageHead title="اطلاعات این صفحه دریافت نشد" lead={error} crumbs={[["خانه", "/"], ["خطا"]]}
    side={<button className="btn btn--sand" type="button" onClick={reload}><Icon n="refresh" />تلاش دوباره</button>} />;
  return me;
}
export const isMe = (x: unknown): x is Me => !!x && typeof x === "object" && "caps" in (x as object);

export function Frame({ cur, title, side, children }: { cur: string; title: string; side?: ReactNode; children: ReactNode }) {
  const { me, can } = useSite();
  return (
    <>
      <header className="pn-hd pn-hd--adm"><span className="avatar avatar--lg"><Icon n="shield" /></span>
        <div><h1>{title}</h1><p>پنل مدیریت | {roleInfo(me?.role).label}: {fullName(me)}</p></div><div className="pn-act">{side}</div></header>
      <nav className="tabs" aria-label="بخش‌های مدیریت">
        {TABS.filter((t) => !t[3] || t[3].some((c) => can(c))).map(([h, l, ic]) => <Link key={h} href={h} className={h === cur ? "on" : undefined} aria-current={h === cur ? "page" : undefined}><Icon n={ic} />{l}</Link>)}
        <Link className="tab-out" href="/panel"><Icon n="user" />پنل کاربری</Link>
      </nav>
      <div className="pn-body">{children}</div>
    </>
  );
}

/** دکمه‌ای که تا پایان کار خاموش می‌ماند */
export function useBusy() {
  const [busy, setBusy] = useState<string | null>(null);
  const run = useCallback(async (key: string, job: () => Promise<Res>, ok?: string): Promise<Res | null> => {
    if (busy) return null;
    setBusy(key);
    try {
      const r = await job();
      if (!r.ok) toast(r.message, "err"); else if (ok) toast(ok);
      return r;
    } finally { setBusy(null); }
  }, [busy]);
  return { busy, run };
}

/* ── ویرایشگر: وضعیت یک شیء با نشانی‌های نقطه‌دار مثل "p.form.2.label" ── */
type Path = string;
const parts = (p: Path) => p.split(".");
function getIn(o: any, p: Path): any { return p === "" ? o : parts(p).reduce((x, k) => (x == null ? x : x[k]), o); }
export interface Editor<T> {
  st: T; get: (p: Path) => any; set: (p: Path, v: unknown) => void; update: (fn: (d: T) => void) => void;
  add: (p: Path, item: unknown) => void; del: (p: Path, i: number) => void; move: (p: Path, i: number, d: -1 | 1) => void; replace: (v: T) => void;
}
export function useEditor<T>(initial: () => T): Editor<T> {
  const [st, setSt] = useState<T>(initial);
  const update = (fn: (d: T) => void) => setSt((cur) => { const d = clone(cur); fn(d); return d; });
  const set = (p: Path, v: unknown) => update((d) => { const ks = parts(p), last = ks.pop()!; getIn(d, ks.join("."))[last] = v; });
  return {
    st, get: (p) => getIn(st, p), set, update, replace: (v) => setSt(v),
    add: (p, item) => update((d) => { getIn(d, p).push(item); }),
    del: (p, i) => update((d) => { getIn(d, p).splice(i, 1); }),
    move: (p, i, dir) => update((d) => { const a = getIn(d, p), j = i + dir; if (j < 0 || j >= a.length) return; a.splice(j, 0, a.splice(i, 1)[0]); }),
  };
}

export function Tools({ ed, path, i, n }: { ed: Editor<any>; path: Path; i: number; n: number }) {
  return (
    <div className="row-t">
      <button type="button" className="iconbtn" aria-label="بالاتر" disabled={!i} onClick={() => ed.move(path, i, -1)}><Icon n="up" /></button>
      <button type="button" className="iconbtn" aria-label="پایین‌تر" disabled={i >= n - 1} onClick={() => ed.move(path, i, 1)}><Icon n="down" /></button>
      <button type="button" className="iconbtn danger" aria-label="حذف" onClick={() => ed.del(path, i)}><Icon n="trash" /></button>
    </div>
  );
}

export interface InpOpt { full?: boolean; area?: boolean; rows?: number; num?: boolean; ltr?: boolean; ph?: string; help?: string; lines?: boolean }
export function Inp({ ed, k, label, o = {} }: { ed: Editor<any>; k: Path; label: string; o?: InpOpt }) {
  const val = ed.get(k), cls = "field" + (o.full ? " full" : "");
  const help = o.help ? <small className="help">{o.help}</small> : null;
  if (o.lines) return <label className={cls}><span className="lbl">{label}</span><LinesArea value={val || []} rows={o.rows || 3} onChange={(a) => ed.set(k, a)} />{help}</label>;
  if (o.area) return <label className={cls}><span className="lbl">{label}</span><textarea className="inp" rows={o.rows || 3} placeholder={o.ph} value={val ?? ""} onChange={(e) => ed.set(k, e.target.value)} />{help}</label>;
  if (o.num) return <label className={cls}><span className="lbl">{label}</span><NumInput value={val} ph={o.ph} onChange={(n) => ed.set(k, n)} />{help}</label>;
  return <label className={cls}><span className="lbl">{label}</span><input className={"inp" + (o.ltr ? " ltr" : "")} autoComplete="off" placeholder={o.ph} value={val ?? ""} onChange={(e) => ed.set(k, e.target.value)} />{help}</label>;
}
/** عدد با ارقام فارسی؛ متن خام تا ویرایش ادامه دارد نگه داشته می‌شود تا «۱٫» هم نوشته شود */
function NumInput({ value, ph, onChange }: { value: unknown; ph?: string; onChange: (n: number | "") => void }) {
  const [text, setText] = useState(value || value === 0 ? fa(value) : "");
  return <input className="inp" inputMode="decimal" autoComplete="off" placeholder={ph} value={text}
    onChange={(e) => { setText(e.target.value); const t = en(e.target.value).replace(/[,٬\s]/g, "").replace("٫", "."); onChange(t === "" || isNaN(+t) ? "" : +t); }} />;
}
/** فهرستی که هر خطش یک مورد است؛ متن خام تا ویرایش ادامه دارد نگه داشته می‌شود */
function LinesArea({ value, rows, onChange }: { value: string[]; rows: number; onChange: (a: string[]) => void }) {
  const [text, setText] = useState(value.join("\n"));
  return <textarea className="inp" rows={rows} value={text} onChange={(e) => { setText(e.target.value); onChange(e.target.value.split("\n").map((s) => s.trim()).filter(Boolean)); }} />;
}
export function Sw({ ed, k, label, disabled }: { ed: Editor<any>; k: Path; label: string; disabled?: boolean }) {
  return <label className="sw"><input type="checkbox" checked={!!ed.get(k)} disabled={disabled} onChange={(e) => ed.set(k, e.target.checked)} /><i /><span>{label}</span></label>;
}
export function ImgBtn({ ed, k }: { ed: Editor<any>; k: Path }) {
  const pick = usePickImage(), s = ed.get(k);
  return <button type="button" className="imgpick" onClick={async () => { const v = await pick(); if (v) ed.set(k, v); }}>{s ? <img src={src(s)} alt="" /> : <Icon n="image" />}<span>{s ? "تغییر تصویر" : "انتخاب تصویر"}</span></button>;
}

export type Col = { k: string; label: string; type?: "image" | "sw" } & InpOpt;
export function Rows({ ed, path, cols, add, blank }: { ed: Editor<any>; path: Path; cols: Col[]; add: string; blank: () => unknown }) {
  const items: any[] = ed.get(path) || [];
  return (
    <div className="rows">
      {items.map((it, i) => (
        <div className="row" key={it.id || i}>
          <div className="fields">{cols.map((c) => {
            const k = `${path}.${i}.${c.k}`;
            if (c.type === "image") return <div className="field" key={c.k}><span className="lbl">{c.label}</span><ImgBtn ed={ed} k={k} /></div>;
            if (c.type === "sw") return <div className="field field--sw" key={c.k}><Sw ed={ed} k={k} label={c.label} /></div>;
            return <Inp key={c.k} ed={ed} k={k} label={c.label} o={c} />;
          })}</div>
          <Tools ed={ed} path={path} i={i} n={items.length} />
        </div>
      ))}
      <button type="button" className="btn btn--line" onClick={() => ed.add(path, blank())}><Icon n="plus" />{add}</button>
    </div>
  );
}

/** کتابخانه تصاویر: همه عکس‌هایی که در سایت استفاده شده + بارگذاری عکس تازه */
export function usePickImage() {
  const { site, meta } = useSite();
  return (title = "انتخاب تصویر") => new Promise<string | null>((resolve) => {
    const set = new Set<string>();
    site?.products.forEach((p) => p.images.forEach((i) => set.add(i)));
    site?.samples.forEach((s) => set.add(s.img)); site?.articles.forEach((a) => a.img && set.add(a.img)); site?.clients.forEach((c) => set.add(c.logo));
    modal(title, (close) => <Library list={[...set].filter(Boolean)} limits={meta?.upload} close={close} />, true, (v) => resolve((v as string) || null));
  });
}
function Library({ list, limits, close }: { list: string[]; limits?: Parameters<typeof uploadImage>[1]; close: (v?: unknown) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <>
      <label className={"btn btn--teal" + (busy ? " is-busy" : "")} htmlFor="pick-up"><Icon n="upload" />بارگذاری تصویر تازه</label>
      <input type="file" id="pick-up" accept="image/*" className="sr-only" onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = "";
        if (!f || busy) return;
        setBusy(true);
        const r = await uploadImage(f, limits);
        setBusy(false);
        if (r.ok) close(r.url); else toast(r.message, "err");
      }} />
      <p className="help" style={{ marginBlock: 10 }}>یا یکی از تصاویر موجود را انتخاب کنید. تصویر بارگذاری‌شده کوچک و روی سرور ذخیره می‌شود.</p>
      <div className="lib">{list.map((s) => <button key={s} type="button" onClick={() => close(s)}><img src={src(s)} alt="" loading="lazy" /></button>)}</div>
    </>
  );
}

export function SaveBar({ back, children, label = "ذخیره", busy, onSave }: { back?: string; children?: ReactNode; label?: string; busy?: boolean; onSave: () => void }) {
  return (
    <div className="savebar">{back && <Link className="btn btn--line" href={back}>انصراف</Link>}{children}
      <button className={"btn btn--teal" + (busy ? " is-busy" : "")} type="button" disabled={busy} onClick={onSave}><Icon n="check" />{label}</button></div>
  );
}

export const More = ({ shown, total, onMore, busy }: { shown: number; total: number; onMore: () => void; busy?: boolean }) =>
  shown < total ? <div className="more"><button className="btn btn--line" type="button" disabled={busy} onClick={onMore}><Icon n="down" />نمایش بیشتر ({fa(total - shown)} مورد دیگر)</button></div> : null;
