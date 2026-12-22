/* چاپ آتیه — فیلدهای فرم، هم در سایت و هم در پنل مدیریت.
   هر فیلد: { id, type, label, required, half, help, placeholder, options }
   type: text | textarea | number | select | radio | checks | check | date | file | size2 | size3 | tel | email
   فیلدهای سایز علاوه بر این‌ها dims (نام هر بُعد) و unit (واحد) دارند.
   مقدار خام هر فیلد (آنچه کاربر می‌بیند) با toValue به مقداری تبدیل می‌شود که سرور می‌گیرد. */
"use client";
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { blobs, fileUrl, uploadFiles, type FileItem, type Res } from "@/lib/api";
import { dec, en, fa, jparts, months, num, pad, size, uid } from "@/lib/format";
import { firstWeekday, monthDays } from "@/lib/jalali";
import { SIZE_DIMS, isSize } from "@/lib/constants";
import { useSite } from "@/lib/site";
import { toast } from "@/lib/stores";
import type { FileRef } from "@/lib/types";

export interface FieldDef {
  id: string; type: string; label: string; required?: boolean; half?: boolean; help?: string; placeholder?: string;
  options?: (string | [string, string])[]; dims?: string[]; unit?: string; rows?: number; past?: boolean;
  check?: (v: any) => string;
}
type Raw = any;
const opts = (f: FieldDef) => (f.options || []).map((o) => (Array.isArray(o) ? o : [o, o]));
/** فیلدهایی که نشان داده می‌شوند: فیلد انتخابی بدون گزینه چیزی برای پر کردن ندارد (سرور هم آن را نادیده می‌گیرد) */
export const shownFields = (list: FieldDef[]) => list.filter((f) => !(["select", "radio", "checks"].includes(f.type) && !(f.options || []).length));
/** نام بُعدها؛ هر نامی که مدیر خالی گذاشته باشد با نام پیش‌فرض پر می‌شود */
export const dimsOf = (f: { type: string; dims?: string[] }) => SIZE_DIMS[f.type].map((n, i) => ((f.dims || [])[i] || "").trim() || n);

export function initRaw(f: FieldDef, v: unknown): Raw {
  switch (f.type) {
    case "number": return v === 0 || v ? fa(v) : "";
    case "checks": return Array.isArray(v) ? v : [];
    case "check": return !!v;
    case "date": { const [y, m, d] = String(v || "").split("/").map((x) => (x ? String(Number(x)) : "")); return { d: d || "", m: m || "", y: y || "" }; }
    case "size2": case "size3": { const cur = Array.isArray(v) ? v : []; return dimsOf(f).map((_, i) => (cur[i] || cur[i] === 0 ? dec(cur[i]) : "")); }
    case "file": return (Array.isArray(v) ? v : []).filter((x: FileItem) => !(x as { lid?: string }).lid || blobs.has((x as { lid: string }).lid));
    case "tel": return v ? fa(v) : "";
    default: return v == null ? "" : String(v);
  }
}

/** مقدار برای سرور. عدد نادرست NaN؛ تاریخ یا سایز ناقص null */
export function toValue(f: FieldDef, raw: Raw): any {
  switch (f.type) {
    case "number": { const s = en(raw).replace(/[,٬\s]/g, ""); return s === "" ? "" : isNaN(+s) ? NaN : +s; }
    case "checks": return raw;
    case "check": return !!raw;
    case "date": { const { d, m, y } = raw; return !d && !m && !y ? "" : !d || !m || !y ? null : `${y}/${pad(m)}/${pad(d)}`; }
    case "file": return raw;
    case "size2": case "size3": {
      const vals = (raw as string[]).map((x) => en(x).replace(/[,٬\s]/g, "").replace(/[٫/]/g, "."));
      if (vals.every((x) => x === "")) return "";
      const nums = vals.map((x) => (x === "" || isNaN(+x) ? NaN : +x));
      return nums.every((n) => n > 0) ? nums : null;
    }
    case "tel": return en(raw).replace(/[\s-]/g, "");
    default: return String(raw).trim();
  }
}

export function fieldError(f: FieldDef, v: any): string {
  if (f.type === "number" && Number.isNaN(v)) return "فقط عدد وارد کنید.";
  if (f.type === "date" && v === null) return "روز، ماه و سال را کامل انتخاب کنید.";
  if (isSize(f.type) && v === null) return "همه بُعدها را با عدد بزرگ‌تر از صفر وارد کنید.";
  const empty = v === "" || v === false || v == null || (Array.isArray(v) && !v.length);
  if (f.required && empty) return f.type === "check" ? "تأیید این گزینه الزامی است." : "پر کردن این مورد الزامی است.";
  if (f.type === "email" && v && !/^\S+@\S+\.\S+$/.test(v)) return "نشانی ایمیل درست نیست.";
  if (f.check && !empty) return f.check(v) || "";
  return "";
}

export interface Form {
  raw: Record<string, Raw>; errors: Record<string, string>;
  set: (id: string, v: Raw) => void; setError: (id: string, msg: string) => void;
  /** هنگام ترک یک فیلد: خطای شکل مقدار (نه خالی‌بودن) همان لحظه دیده می‌شود */
  check: (id: string) => void;
  /** همه فیلدها را می‌خواند؛ اگر خطایی باشد null برمی‌گرداند و به اولین خطا می‌رود */
  read: (fields?: FieldDef[]) => Record<string, any> | null;
  ref: React.RefObject<HTMLFormElement | null>; fields: FieldDef[];
  reset: (vals?: Record<string, unknown>) => void;
}
const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export function scrollToField(root: HTMLElement | null, id: string) {
  const el = root?.querySelector<HTMLElement>(`.field[data-fid="${CSS.escape(id)}"]`);
  if (!el) return;
  el.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" });
  el.querySelector<HTMLElement>("input:not(.sr-only),select,textarea")?.focus({ preventScroll: true });
}

export function useForm(fields: FieldDef[], values: Record<string, unknown> = {}): Form {
  const init = (vals: Record<string, unknown>) => Object.fromEntries(fields.map((f) => [f.id, initRaw(f, vals[f.id])]));
  const [raw, setRaw] = useState<Record<string, Raw>>(() => init(values));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const ref = useRef<HTMLFormElement | null>(null), rawRef = useRef(raw);
  rawRef.current = raw;
  const byId = useRef<Record<string, FieldDef>>({});
  byId.current = Object.fromEntries(fields.map((f) => [f.id, f]));
  /* اگر فیلد خطا دارد، با هر تغییر دوباره سنجیده می‌شود تا خطا همان لحظه که درست شد برود */
  const set = useCallback((id: string, v: Raw) => {
    setRaw((r) => { const n = { ...r, [id]: v }; rawRef.current = n; return n; });
    setErrors((e) => {
      if (!e[id]) return e;
      const f = byId.current[id];
      return { ...e, [id]: f ? fieldError(f, toValue(f, v)) : "" };
    });
  }, []);
  const check = useCallback((id: string) => {
    const f = byId.current[id];
    if (!f) return;
    const v = toValue(f, rawRef.current[id] ?? initRaw(f, undefined));
    const empty = v === "" || v === false || v == null || (Array.isArray(v) && !v.length);
    setErrors((e) => ({ ...e, [id]: empty ? e[id] || "" : fieldError(f, v) }));
  }, []);
  const setError = useCallback((id: string, msg: string) => setErrors((e) => ({ ...e, [id]: msg })), []);
  const read = (only?: FieldDef[]) => {
    const list = only || fields, out: Record<string, any> = {}, errs: Record<string, string> = {};
    let first = "";
    for (const f of list) {
      const v = toValue(f, rawRef.current[f.id] ?? initRaw(f, undefined)), e = fieldError(f, v);
      out[f.id] = v; errs[f.id] = e;
      if (e && !first) first = f.id;
    }
    setErrors((cur) => ({ ...cur, ...errs }));
    if (!first) return out;
    setTimeout(() => scrollToField(ref.current, first), 0);
    return null;
  };
  const reset = (vals: Record<string, unknown> = {}) => { const r = init(vals); rawRef.current = r; setRaw(r); setErrors({}); };
  return { raw, errors, set, setError, check, read, ref, fields, reset };
}

/* ── یک فیلد ── */
export function FieldInput({ f, form, ns = "f" }: { f: FieldDef; form: Form; ns?: string }) {
  const { meta } = useSite();
  const id = `${ns}-${f.id}`, raw = form.raw[f.id] ?? initRaw(f, undefined), err = form.errors[f.id] || "";
  const set = (v: Raw) => form.set(f.id, v);
  const req = f.required ? <i className="req" aria-hidden="true">*</i> : null;
  const help = f.help ? <small className="help">{f.help}</small> : null;
  const errEl = <small className="err" hidden={!err}>{err}</small>;
  const cls = (extra = "") => `field${extra}${f.half ? "" : " full"}${err ? " bad" : ""}`;
  const blur = (e: React.FocusEvent<HTMLElement>) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) form.check(f.id); };
  const wrap = (inner: ReactNode, group = false) => (
    <div className={cls()} data-fid={f.id} data-type={f.type} onBlur={blur}>
      {group ? <span className="lbl" id={`${id}-l`}>{f.label}{req}</span> : <label className="lbl" htmlFor={id}>{f.label}{req}</label>}
      {inner}{help}{errEl}
    </div>
  );
  switch (f.type) {
    case "textarea":
      return wrap(<textarea className="inp" id={id} rows={f.rows || 4} placeholder={f.placeholder || undefined} value={raw} onChange={(e) => set(e.target.value)} />);
    case "number":
      return wrap(<input className="inp" id={id} inputMode="numeric" autoComplete="off" placeholder={f.placeholder || undefined} value={raw} onChange={(e) => set(e.target.value)} />);
    case "select":
      return wrap(<select className="inp" id={id} value={raw} onChange={(e) => set(e.target.value)}><option value="">انتخاب کنید</option>{opts(f).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>);
    case "radio": case "checks": {
      const t = f.type === "radio" ? "radio" : "checkbox";
      return wrap(<div className="opts" role="group" aria-labelledby={`${id}-l`}>{opts(f).map(([v, l]) => (
        <label className="opt" key={v}><input type={t} name={id} value={v}
          checked={t === "radio" ? raw === v : (raw as string[]).includes(v)}
          onChange={(e) => set(t === "radio" ? v : e.target.checked ? [...raw, v] : (raw as string[]).filter((x) => x !== v))} /><span>{l}</span></label>
      ))}</div>, true);
    }
    case "check":
      return (
        <div className={cls(" field--check")} data-fid={f.id} data-type="check">
          <label className="chk"><input type="checkbox" id={id} checked={!!raw} onChange={(e) => set(e.target.checked)} /><span>{f.label}{req}</span></label>{help}{errEl}
        </div>
      );
    case "date":
      return wrap(<DatePick id={id} value={raw} past={!!f.past} onChange={set} />, true);
    case "size2": case "size3":
      return wrap(<div className="dims" role="group" aria-labelledby={`${id}-l`}>
        {dimsOf(f).map((n, i) => (
          <Fragment key={i}>{i > 0 && <i aria-hidden="true">×</i>}
            <label className="dim"><span>{n}</span><input className="inp" inputMode="decimal" autoComplete="off" value={raw[i] ?? ""}
              onChange={(e) => { const a = [...raw]; a[i] = e.target.value; set(a); }} /></label></Fragment>
        ))}
        {f.unit && <span className="dim-unit">{f.unit}</span>}
      </div>, true);
    case "file":
      return (
        <div className={cls()} data-fid={f.id} data-type="file">
          <span className="lbl" id={`${id}-l`}>{f.label}{req}</span>
          <FileDrop id={id} list={raw as FileItem[]} onChange={set} />
          {help}{errEl}
        </div>
      );
    default:
      return wrap(<input className={"inp" + (f.type === "tel" || f.type === "email" ? " ltr" : "")} id={id} type={f.type === "email" ? "email" : "text"}
        inputMode={f.type === "tel" ? "tel" : undefined} placeholder={f.placeholder || undefined} value={raw} autoComplete="off" onChange={(e) => set(e.target.value)} />);
  }
}

export function Fields({ fields, form, ns = "f" }: { fields: FieldDef[]; form: Form; ns?: string }) {
  return <div className="fields">{fields.map((f) => <FieldInput key={f.id} f={f} form={form} ns={ns} />)}</div>;
}

/* فرم درخواست محصول در گروه‌های کوتاه: مشخصات سفارش، فایل‌ها، توضیحات (ترتیب هر گروه همان ترتیب مدیر) */
const GROUPS: [string, string][] = [["details", "مشخصات سفارش"], ["files", "فایل‌ها"], ["notes", "توضیحات"]];
const groupOf = (t: string) => (t === "file" ? "files" : t === "textarea" || t === "check" ? "notes" : "details");
export function GroupedFields({ fields, form, ns = "f" }: { fields: FieldDef[]; form: Form; ns?: string }) {
  const parts = GROUPS.map(([k, title]) => ({ k, title, list: fields.filter((f) => groupOf(f.type) === k) })).filter((x) => x.list.length);
  if (parts.length < 2) return <Fields fields={fields} form={form} ns={ns} />;
  return <>{parts.map(({ k, title, list }) => <fieldset className="fgroup" key={k}><legend>{title}</legend><Fields fields={list} form={form} ns={ns} /></fieldset>)}</>;
}

/** انتخاب فایل: کشیدن و رها کردن یا انتخاب؛ نوع، حجم و تعداد همان لحظه سنجیده می‌شود */
function FileDrop({ id, list, onChange }: { id: string; list: FileItem[]; onChange: (v: FileItem[]) => void }) {
  const { meta } = useSite(), lim = meta?.upload;
  const [over, setOver] = useState(false);
  const pick = (files: FileList | null) => {
    const next = [...list], bad: string[] = [];
    [...(files || [])].forEach((x) => {
      const ext = (/\.([^.]+)$/.exec(x.name) || [])[1] || "";
      if (lim && !lim.types.includes(ext.toLowerCase())) return bad.push(`نوع فایل «${x.name}» پذیرفته نمی‌شود.`);
      if (!x.size) return bad.push(`فایل «${x.name}» خالی است.`);
      if (lim && x.size > lim.maxBytes) return bad.push(`حجم «${x.name}» بیشتر از ${size(lim.maxBytes)} است.`);
      if (next.length >= (lim?.maxFilesPerField || 10)) return bad.push(`حداکثر ${fa(lim?.maxFilesPerField || 10)} فایل برای هر مورد پذیرفته می‌شود.`);
      const lid = uid("l"); blobs.set(lid, x); next.push({ lid, name: x.name, size: x.size });
    });
    onChange(next);
    [...new Set(bad)].slice(0, 3).forEach((m) => toast(m, "err"));
  };
  return (
    <div className={"filebox" + (over ? " over" : "")}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files); }}>
      <input type="file" id={id} multiple className="sr-only" aria-labelledby={`${id}-l`} accept={lim ? lim.types.map((t) => "." + t).join(",") : undefined}
        onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
      <label className="drop" htmlFor={id}>
        <Icon n="upload" /><span><b>فایل را اینجا رها کنید</b> یا <u>انتخاب کنید</u></span>
        {lim && <small>حجم هر فایل تا {size(lim.maxBytes)}</small>}
      </label>
      {list.length > 0 && <ul className="files">{list.map((x, i) => (
        <li key={(x as { lid?: string }).lid || x.id || i}><Icon n="file" /><span>{x.name}</span><small>{size(x.size)}</small>
          <button type="button" aria-label={`حذف ${x.name}`} onClick={() => {
            const lid = (x as { lid?: string }).lid; if (lid) blobs.delete(lid);
            onChange(list.filter((_, j) => j !== i));
          }}><Icon n="x" /></button></li>
      ))}</ul>}
    </div>
  );
}

const WEEK = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
/** انتخابگر تاریخ شمسی: ماه و سال از فهرست، روز از تقویم. مقدار خام همان { d, m, y } است. */
function DatePick({ id, value, past, onChange }: { id: string; value: { d: string; m: string; y: string }; past: boolean; onChange: (v: { d: string; m: string; y: string }) => void }) {
  const now = jparts();
  const years = past ? Array.from({ length: 86 }, (_, i) => now.year - 5 - i) : [now.year, now.year + 1, now.year + 2];
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => ({ y: +value.y || (past ? now.year - 30 : now.year), m: +value.m || (past ? 1 : now.month) }));
  const box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null);
  const has = !!(value.d && value.m && value.y);
  useEffect(() => {
    if (!open) return;
    const out = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("mousedown", out); document.addEventListener("keydown", key);
    box.current?.querySelector<HTMLElement>(".dp-days [aria-pressed='true'], .dp-days button")?.focus();
    return () => { document.removeEventListener("mousedown", out); document.removeEventListener("keydown", key); };
  }, [open]);
  const shift = (d: number) => setView((v) => {
    let m = v.m + d, y = v.y;
    if (m < 1) { m = 12; y -= 1; } else if (m > 12) { m = 1; y += 1; }
    return years.includes(y) ? { y, m } : v;
  });
  const pickDay = (d: number) => { onChange({ d: String(d), m: String(view.m), y: String(view.y) }); setOpen(false); btn.current?.focus(); };
  const n = monthDays(view.y, view.m), lead = firstWeekday(view.y, view.m);
  const isSel = (d: number) => has && +value.d === d && +value.m === view.m && +value.y === view.y;
  const isToday = (d: number) => now.year === view.y && now.month === view.m && now.day === d;
  return (
    <div className="dpick" ref={box}>
      <button type="button" className={"inp dp-btn" + (has ? "" : " dp-empty")} id={id} ref={btn} aria-haspopup="dialog" aria-expanded={open}
        onClick={() => { if (has) setView({ y: +value.y, m: +value.m }); setOpen((o) => !o); }}>
        <span>{has ? `${fa(+value.d)} ${months[+value.m - 1]} ${fa(+value.y)}` : "انتخاب تاریخ"}</span><Icon n="calendar" />
      </button>
      {open && <div className="dp" role="dialog" aria-label="انتخاب تاریخ">
        <div className="dp-hd">
          <button type="button" className="iconbtn" aria-label="ماه قبل" onClick={() => shift(-1)}><Icon n="chev" /></button>
          <select className="inp" aria-label="ماه" value={view.m} onChange={(e) => setView((v) => ({ ...v, m: +e.target.value }))}>{months.map((mn, i) => <option key={i} value={i + 1}>{mn}</option>)}</select>
          <select className="inp" aria-label="سال" value={view.y} onChange={(e) => setView((v) => ({ ...v, y: +e.target.value }))}>{years.map((y) => <option key={y} value={y}>{fa(y)}</option>)}</select>
          <button type="button" className="iconbtn dp-next" aria-label="ماه بعد" onClick={() => shift(1)}><Icon n="chev" /></button>
        </div>
        <div className="dp-wk" aria-hidden="true">{WEEK.map((w) => <span key={w}>{w}</span>)}</div>
        <div className="dp-days">
          {Array.from({ length: lead }, (_, i) => <span key={"b" + i} />)}
          {Array.from({ length: n }, (_, i) => i + 1).map((d) => (
            <button key={d} type="button" aria-pressed={isSel(d)} className={isToday(d) ? "today" : undefined} aria-label={`${fa(d)} ${months[view.m - 1]} ${fa(view.y)}`} onClick={() => pickDay(d)}>{fa(d)}</button>
          ))}
        </div>
        <div className="dp-ft">
          {!past && <button type="button" className="textlink" onClick={() => { setView({ y: now.year, m: now.month }); pickDay(now.day); }}>امروز</button>}
          {has && <button type="button" className="textlink" onClick={() => { onChange({ d: "", m: "", y: "" }); setOpen(false); btn.current?.focus(); }}>پاک کردن</button>}
        </div>
      </div>}
    </div>
  );
}

/** فایل‌های انتخاب‌شده را پیش از ثبت فرم بارگذاری می‌کند و در values مشخصات فایل ذخیره‌شده را می‌گذارد.
    progress درصد کل را می‌گیرد. اگر نشد، خطا روی همان فیلد نشان داده می‌شود. */
export async function sendFiles(form: Form, fields: FieldDef[], values: Record<string, any>, progress: (pct: number) => void): Promise<Res> {
  const jobs = fields.filter((f) => f.type === "file" && (values[f.id] || []).length);
  const todo = (l: FileItem[]) => l.reduce((n, x) => n + (x.id ? 0 : x.size), 0);
  const total = jobs.reduce((n, f) => n + todo(values[f.id]), 0);
  let base = 0;
  for (const f of jobs) {
    const r = await uploadFiles(values[f.id], (n) => { if (total) progress(Math.min(99, Math.floor(((base + n) / total) * 100))); });
    if (!r.ok) { form.setError(f.id, r.message || ""); toast(r.message, "err"); return r; }
    base += todo(values[f.id]);
    values[f.id] = r.files;
    /* اگر ثبت فرم بعداً خطا بدهد، این فایل‌ها دوباره فرستاده نمی‌شوند */
    form.set(f.id, r.files);
  }
  return { ok: true };
}

/* ── نمایش یک پاسخ ثبت‌شده ── */
export function FileList({ list }: { list?: FileRef[] }) {
  if (!list || !list.length) return null;
  return <ul className="files files--ro">{list.map((x, i) => <li key={x.id || i}><Icon n="file" /><FileName f={x} /><small>{size(x.size)}</small></li>)}</ul>;
}
export const FileName = ({ f }: { f: FileRef }) => (f.id ? <a href={fileUrl(f)} download={f.name}>{f.name}</a> : <span>{f.name}</span>);

export function AnswerText({ a }: { a: { type: string; value: any; dims?: string[]; unit?: string } }) {
  const v = a.value;
  if (a.type === "file") return Array.isArray(v) && v.length ? <FileList list={v} /> : <>—</>;
  if (isSize(a.type)) {
    const d = dimsOf(a);
    return Array.isArray(v) && v.length ? <>{v.map((n: number, i: number) => `${d[i] || ""} ${dec(n)}`).join(" × ") + (a.unit ? " " + a.unit : "")}</> : <>—</>;
  }
  if (Array.isArray(v)) return <>{v.length ? v.join("، ") : "—"}</>;
  if (typeof v === "boolean") return <>{v ? "بله" : "خیر"}</>;
  if (v === "" || v == null) return <>—</>;
  if (a.type === "number") return <>{num(v)}</>;
  if (a.type === "date") return <>{fa(v)}</>;
  return <>{String(v).split("\n").map((l, i, arr) => <span key={i}>{l}{i < arr.length - 1 && <br />}</span>)}</>;
}
