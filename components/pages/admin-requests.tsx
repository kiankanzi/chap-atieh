/* چاپ آتیه — پنل مدیریت: داشبورد، فهرست درخواست‌ها و جزئیات یک درخواست */
"use client";
import Link from "@/components/Link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon } from "@/components/Icon";
import { Answers, QuoteCard, ReqCard, Stepper, Timeline } from "@/components/request";
import { Badge, Crumbs, Empty, Loading } from "@/components/ui";
import { Fields, useForm, type FieldDef, type Form } from "@/components/fields";
import { Frame, More, isMe, useAdmin } from "@/components/admin/common";
import { api } from "@/lib/api";
import { ago, fa, fullName, jdate, jtime, money } from "@/lib/format";
import { useTitle, useRouteId } from "@/lib/route";
import { useSite } from "@/lib/site";
import { toast } from "@/lib/stores";
import { CAP_LABELS, CLOSED, ROLES, STATUSES, roleInfo } from "@/lib/constants";
import type { RequestFull, RequestShort } from "@/lib/types";

const v = (o: Record<string, string | number>) => o as CSSProperties;
const PAGE = 50;

/* ════════ داشبورد ════════ */
export function AdminHome() {
  const x = useAdmin(), { site, can, me } = useSite();
  const [sum, setSum] = useState<{ counts?: Record<string, number>; recent?: RequestShort[]; customers?: number } | null>(null), [err, setErr] = useState("");
  const load = async () => { setErr(""); const r = await api("admin/summary"); if (r.ok) setSum(r as typeof sum); else setErr(r.message || ""); };
  useEffect(() => { if (isMe(x)) load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [isMe(x)]);
  if (!isMe(x)) return <>{x}</>;
  if (!sum) return <Frame cur="/admin" title="داشبورد">{err ? <Empty title="خلاصه دریافت نشد" text={err}><button className="btn btn--teal" type="button" onClick={load}>تلاش دوباره</button></Empty> : <Loading />}</Frame>;
  const d = site!, n = (st: string) => sum.counts?.[st] || 0, reqs = can("requests", "requests.design");
  const kpi: [string, number, string, string][] = [];
  if (reqs) kpi.push(["در انتظار بررسی", n("pending"), "inbox", "/admin/requests"], ["در حال بررسی", n("reviewing"), "eye", "/admin/requests"], ["نیاز به بازطراحی", n("revision"), "brush", "/admin/requests"], ["در حال چاپ", n("printing"), "reg", "/admin/requests"]);
  if (can("users")) kpi.push(["مشتریان", sum.customers || 0, "users", "/admin/users"]);
  if (can("products")) kpi.push(["محصولات فعال", d.products.filter((p) => p.active).length, "grid", "/admin/products"]);
  if (can("articles")) kpi.push(["مقاله‌های منتشرشده", d.articles.filter((a) => a.published).length, "book", "/admin/articles"]);
  if (can("samples")) kpi.push(["نمونه کارها", d.samples.length, "image", "/admin/samples"]);
  const max = Math.max(1, ...STATUSES.map((s) => n(s.id)));
  return (
    <Frame cur="/admin" title="داشبورد">
      <div className="kpis">{kpi.map(([l, val, ic, h], i) => <Link key={l} className="kpi tile" href={h} data-reveal="scale" style={v({ "--d": i * 50 + "ms" })}><span><Icon n={ic} /></span><b className="disp" data-count={val}>{fa(val)}</b><small>{l}</small></Link>)}</div>
      <div className="cols">
        {reqs && <>
          <section><div className="mini-hd"><h2>{can("requests") ? "آخرین درخواست‌ها" : "درخواست‌های طراحی"}</h2><Link className="textlink" href="/admin/requests">همه<Icon n="go" /></Link></div>
            {(sum.recent || []).slice(0, 4).map((r) => <ReqCard key={r.id} r={r} base="/admin/requests/" />)}{!(sum.recent || []).length && <Empty title="درخواستی در صف نیست" />}</section>
          <section><div className="mini-hd"><h2>درخواست‌ها بر اساس وضعیت</h2></div>
            <div className="tile box bars">{STATUSES.map((s) => <div key={s.id}><span>{s.label}</span><i><b className={`bar--${s.id}`} style={{ width: (n(s.id) / max) * 100 + "%" }} /></i><em>{fa(n(s.id))}</em></div>)}</div></section>
        </>}
        <section className="span2"><div className="mini-hd"><h2>نقش‌ها و دسترسی‌ها</h2><small className="help">نقش شما: {roleInfo(me?.role).label}</small></div>
          <div className="tile box roles">{ROLES.map((r) => <div key={r.id} className={r.id === me?.role ? "me" : undefined}><b>{r.label}</b><span>{r.caps.map((c) => CAP_LABELS[c]).join("، ") || "فقط پنل کاربری"}</span></div>)}</div></section>
      </div>
    </Frame>
  );
}

/* ════════ فهرست درخواست‌ها ════════ */
export function AdminRequests() {
  const x = useAdmin(["requests", "requests.design"]), router = useRouter();
  const [st, setSt] = useState(""), [q, setQ] = useState(""), [rows, setRows] = useState<RequestShort[] | null>(null);
  const [total, setTotal] = useState(0), [counts, setCounts] = useState<Record<string, number>>({}), [err, setErr] = useState(""), [more, setMore] = useState(false);
  const turn = useRef(0), shown = useRef<RequestShort[]>([]);
  async function query(add = false) {
    const mine = ++turn.current;
    const r = await api(`admin/requests&status=${encodeURIComponent(st)}&q=${encodeURIComponent(q)}&offset=${add ? shown.current.length : 0}&limit=${PAGE}`);
    if (mine !== turn.current) return;
    setMore(false);
    if (!r.ok) { if (!add) { setErr(r.message || ""); setRows([]); } else toast(r.message, "err"); return; }
    setErr("");
    shown.current = add ? shown.current.concat(r.requests) : r.requests;
    setRows(shown.current); setTotal(r.total); setCounts(r.counts);
  }
  useEffect(() => {
    if (!isMe(x)) return;
    const t = setTimeout(() => query(), q ? 350 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMe(x), st, q]);
  if (!isMe(x)) return <>{x}</>;
  const all = STATUSES.reduce((n, s) => n + (counts[s.id] || 0), 0);
  return (
    <Frame cur="/admin/requests" title="درخواست‌ها">
      <label className="search search--in"><span className="sr-only">جستجو در درخواست‌ها</span><input type="search" id="rq-q" placeholder="جستجو: کد پیگیری، نام مشتری، موبایل یا محصول" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value.trim() ? e.target.value : "")} /><Icon n="search" /></label>
      <div className="chips" id="st-chips" role="group" aria-label="وضعیت">
        <button className="chipbtn" type="button" aria-pressed={!st} onClick={() => setSt("")}>همه ({fa(all)})</button>
        {STATUSES.map((s) => <button key={s.id} className="chipbtn" type="button" aria-pressed={st === s.id} onClick={() => setSt(s.id)}>{s.label} ({fa(counts[s.id] || 0)})</button>)}
      </div>
      <div id="rq-tbl" aria-live="polite">
        {rows === null ? <p className="wait">در حال دریافت…</p>
          : err ? <Empty title="فهرست درخواست‌ها دریافت نشد" text={err}><button className="btn btn--teal" type="button" onClick={() => query()}>تلاش دوباره</button></Empty>
          : !rows.length ? <Empty title="درخواستی با این مشخصات پیدا نشد" />
          : <><div className="tbl-wrap tile"><table className="tbl tbl--click"><thead><tr><th>کد</th><th>محصول</th><th>مشتری</th><th>ثبت</th><th>وضعیت</th><th>پیش‌فاکتور</th></tr></thead><tbody>
              {rows.map((r) => <tr key={r.id} onClick={(e) => { if (!(e.target as HTMLElement).closest("a")) router.push(`/admin/requests/${r.id}`); }}>
                <td data-l="کد"><Link className="code ltr" href={`/admin/requests/${r.id}`}>{r.code}</Link></td>
                <td data-l="محصول">{r.productName}{r.design.wanted && <span className="tagc tagc--sm"><Icon n="brush" />طراحی</span>}</td>
                <td data-l="مشتری">{fullName(r.customer)}<small className="ltr">{r.customer ? fa(r.customer.phone) : ""}</small></td>
                <td data-l="ثبت">{jdate(r.createdAt)}</td><td data-l="وضعیت"><Badge st={r.status} /></td>
                <td data-l="پیش‌فاکتور">{r.quote ? money(r.quote.amount) : "—"}</td></tr>)}
            </tbody></table></div>
            <More shown={rows.length} total={total} busy={more} onMore={() => { setMore(true); query(true); }} /></>}
      </div>
    </Frame>
  );
}

/* ════════ یک درخواست ════════ */
const F: Record<string, FieldDef[]> = {
  status: [{ id: "st", type: "select", label: "وضعیت تازه", required: true, options: STATUSES.map((s) => [s.id, s.label] as [string, string]) }, { id: "stn", type: "textarea", label: "توضیح برای مشتری (اختیاری)", rows: 2 }],
  quote: [{ id: "amount", type: "number", label: "مبلغ (تومان)", required: true, half: true }, { id: "days", type: "number", label: "تحویل (روز کاری)", half: true }, { id: "qn", type: "textarea", label: "توضیح (اختیاری)", rows: 2 }],
  rev: [{ id: "rev", type: "textarea", label: "چه چیزی باید اصلاح شود؟", required: true, rows: 3, placeholder: "مثلاً: حاشیه برش ندارد یا رزولوشن تصاویر پایین است." }],
  note: [{ id: "note", type: "textarea", label: "یادداشت برای مشتری", required: true, rows: 3 }],
};
export function AdminRequest() {
  const x = useAdmin(["requests", "requests.design"]), id = useRouteId();
  const [r, setR] = useState<RequestFull | null>(null), [err, setErr] = useState(""), [gone, setGone] = useState(false);
  const load = async () => {
    setErr("");
    const res = await api(`request&id=${encodeURIComponent(id)}`);
    if (res.ok) setR(res.request); else if (res.error === "notfound") setGone(true); else setErr(res.message || "");
  };
  useEffect(() => { if (isMe(x)) load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [isMe(x), id]);
  useTitle(r ? "درخواست " + r.code : null);
  if (!isMe(x)) return <>{x}</>;
  if (gone) return <Frame cur="/admin/requests" title="درخواست‌ها"><Empty title="این درخواست پیدا نشد یا در دسترس نقش شما نیست"><Link className="btn btn--teal" href="/admin/requests">بازگشت به درخواست‌ها</Link></Empty></Frame>;
  if (!r) return <Frame cur="/admin/requests" title="درخواست‌ها">{err ? <Empty title="درخواست دریافت نشد" text={err}><button className="btn btn--teal" type="button" onClick={load}>تلاش دوباره</button></Empty> : <Loading />}</Frame>;
  return <RequestAdmin key={r.id + r.updatedAt} r={r} onChange={setR} />;
}

function RequestAdmin({ r, onChange }: { r: RequestFull; onChange: (r: RequestFull) => void }) {
  const { can } = useSite(), full = can("requests"), closed = CLOSED.includes(r.status), c = r.customer;
  const forms: Record<string, Form> = {
    status: useForm(F.status, { st: r.status }),
    quote: useForm(F.quote, r.quote ? { amount: r.quote.amount, days: r.quote.days, qn: r.quote.note } : {}),
    rev: useForm(F.rev), note: useForm(F.note),
  };
  const [busy, setBusy] = useState("");
  async function submit(k: string, e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const f = forms[k], val = f.read(); if (!val) return;
    let route = "", body: Record<string, unknown> = {};
    if (k === "status") {
      if (val.st === r.status && !val.stn) return toast("وضعیت تغییری نکرده است.", "err");
      if (val.st === "revision" && !val.stn) return f.setError("stn", "برای بازطراحی بنویسید چه چیزی باید اصلاح شود.");
      route = "requests/status"; body = { id: r.id, status: val.st, text: val.stn };
    } else if (k === "quote") {
      if (!(val.amount > 0)) return f.setError("amount", "مبلغ را به تومان وارد کنید.");
      route = "requests/quote"; body = { id: r.id, amount: val.amount, days: val.days || "", note: val.qn };
    } else if (k === "rev") { route = "requests/revision"; body = { id: r.id, text: val.rev }; }
    else { route = "requests/note"; body = { id: r.id, text: val.note }; }
    setBusy(k);
    const res = await api(route, body);
    setBusy("");
    if (!res.ok) return toast(res.message, "err");
    toast("ثبت شد و به مشتری اعلان داده شد.");
    onChange(res.request);
  }
  const box = (k: string, title: string, ic: string, btn: string) => (
    <form className="tile box act" data-f={k} noValidate onSubmit={(e) => submit(k, e)} ref={forms[k].ref}><h3><Icon n={ic} />{title}</h3>
      <Fields fields={F[k]} form={forms[k]} ns={k} /><button className={"btn btn--teal" + (busy === k ? " is-busy" : "")} type="submit" disabled={!!busy}>{btn}</button></form>
  );
  return (
    <Frame cur="/admin/requests" title={"درخواست " + r.code}>
      <Crumbs page items={[["درخواست‌ها", "/admin/requests"], [r.code]]} />
      <div className="rd-hd"><div><h2>{r.productName}</h2><p>ثبت در {jtime(r.createdAt)} | آخرین تغییر {ago(r.updatedAt)}</p></div><Badge st={r.status} /></div>
      <Stepper r={r} />
      <div className="rd">
        <div className="rd-main">
          <QuoteCard r={r} />
          <section className="tile box"><h3>پاسخ‌های فرم درخواست</h3><Answers r={r} /></section>
          <section className="tile box"><h3>تاریخچه و یادداشت‌ها</h3><Timeline r={r} /></section>
        </div>
        <aside className="rd-side">
          <section className="tile box cust"><h3><Icon n="user" />مشتری</h3><p><b>{fullName(c)}</b></p>
            {c && <><p className="ltr">{fa(c.phone)}</p>{c.company && <p>{c.company}</p>}{can("users") && <Link className="textlink" href={`/admin/users/${c.id}`}>مشخصات و سابقه مشتری<Icon n="go" /></Link>}</>}</section>
          {full && box("status", "تغییر وضعیت", "refresh", "ثبت وضعیت")}
          {full && box("quote", r.quote ? "ویرایش پیش‌فاکتور" : "ثبت پیش‌فاکتور", "money", "ثبت پیش‌فاکتور")}
          {!closed && box("rev", "ارسال برای بازطراحی", "brush", "ارسال برای مشتری")}
          {box("note", "یادداشت کارشناس", "chat", "ثبت یادداشت")}
        </aside>
      </div>
    </Frame>
  );
}
