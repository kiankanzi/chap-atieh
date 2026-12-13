/* چاپ آتیه — نمایش یک درخواست: کارت فهرست، مراحل، پیش‌فاکتور، پاسخ‌ها و تاریخچه (پنل کاربر و پنل مدیریت) */
"use client";
import Link from "@/components/Link";
import { Icon } from "./Icon";
import { Badge, Lines } from "./ui";
import { AnswerText, FileList } from "./fields";
import { ago, fa, jdate, jtime, money } from "@/lib/format";
import { roleInfo, statusLabel } from "@/lib/constants";
import type { RequestFull, RequestShort, TimelineEvent, FileRef } from "@/lib/types";

export function ReqCard({ r, base = "/panel/requests/", plain }: { r: RequestShort; base?: string; plain?: boolean }) {
  const inner = (
    <>
      <div><b className="code ltr">{r.code}</b><h3>{r.productName}</h3><small>ثبت: {jdate(r.createdAt)} | آخرین تغییر: {ago(r.updatedAt)}</small></div>
      <div className="rq-end">{r.quote && <span className="rq-q">{money(r.quote.amount)}</span>}<Badge st={r.status} /><Icon n="go" /></div>
    </>
  );
  return plain ? <a className="rq tile">{inner}</a> : <Link className="rq tile" href={base + r.id}>{inner}</Link>;
}

/** چه کسی یک رویداد را ثبت کرده */
export const who = (by: TimelineEvent["by"]) => (!by ? "" : by.role === "customer" ? "مشتری" : [roleInfo(by.role).label, by.name].filter(Boolean).join("، "));

const EV: Record<string, string> = { created: "درخواست ثبت شد", quote: "پیش‌فاکتور ثبت شد", note: "یادداشت کارشناس", revision: "درخواست بازطراحی", resubmit: "فایل اصلاح‌شده فرستاده شد", cancel: "درخواست لغو شد" };
export function Timeline({ r }: { r: RequestFull }) {
  return (
    <ol className="tl">{r.timeline.slice().reverse().map((e, i) => {
      const w = who(e.by);
      return (
        <li key={i} className={`tl-${e.type}`}><i /><div>
          <b>{e.type === "status" ? `وضعیت به «${statusLabel(e.status || "")}» تغییر کرد` : EV[e.type] || e.type}</b>
          {e.text && <p><Lines text={e.text} /></p>}
          <FileList list={e.files} />
          <small>{jtime(e.at)}{w ? " | " + w : ""}</small>
        </div></li>
      );
    })}</ol>
  );
}

export function Answers({ r }: { r: RequestFull }) {
  return (
    <>
      <dl className="ans">{r.answers.map((a) => <div key={a.id}><dt>{a.label}</dt><dd><AnswerText a={a} /></dd></div>)}</dl>
      {r.design.wanted && <div className="ans-design"><Icon n="brush" /><div><b>نیاز به طراحی یا بازطراحی</b><p><Lines text={r.design.note} /></p><FileList list={r.design.files} /></div></div>}
    </>
  );
}

export function QuoteCard({ r }: { r: RequestShort }) {
  if (!r.quote) return null;
  const q = r.quote;
  return (
    <div className="quote"><small>پیش‌فاکتور ({jdate(q.at)})</small><b>{money(q.amount)}</b>
      {q.days ? <span><Icon n="clock" />زمان تحویل: {fa(q.days)} روز کاری</span> : null}{q.note && <p>{q.note}</p>}</div>
  );
}

const FLOW = ["pending", "reviewing", "approved", "printing", "delivered"];
export function Stepper({ r }: { r: RequestShort }) {
  const off = r.status === "cancelled", rev = r.status === "revision", idx = rev ? 1 : FLOW.indexOf(r.status);
  return (
    <ol className={"stepper" + (off ? " off" : "")}>{FLOW.map((s, i) => (
      <li key={s} className={off ? "" : i < idx ? "done" : i === idx ? "cur" + (rev ? " warn" : "") : ""}>
        <i>{!off && i < idx ? <Icon n="check" /> : fa(i + 1)}</i><span>{rev && i === 1 ? "نیاز به بازطراحی" : statusLabel(s)}</span>
      </li>
    ))}</ol>
  );
}

/** همه فایل‌های یک درخواست، با نوع هر کدام */
export function requestFiles(r: RequestFull): (FileRef & { kind: string; at: string })[] {
  const out: (FileRef & { kind: string; at: string })[] = [];
  r.answers.forEach((a) => { if (a.type === "file") ((a.value as FileRef[]) || []).forEach((f) => out.push({ ...f, kind: a.label, at: r.createdAt })); });
  (r.design.files || []).forEach((f) => out.push({ ...f, kind: "فایل مرجع طراحی", at: r.createdAt }));
  r.timeline.forEach((e) => (e.files || []).forEach((f) => out.push({ ...f, kind: "فایل اصلاح‌شده", at: e.at })));
  return out;
}
