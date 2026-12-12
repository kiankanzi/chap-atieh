/* چاپ آتیه — فیلدهای فرم، هم در سایت و هم در پنل مدیریت.
   هر فیلد: { id, type, label, required, half, help, placeholder, options }
   type: text | textarea | number | select | radio | checks | check | date | file | size2 | size3 | tel | email
   فیلدهای سایز علاوه بر این‌ها dims (نام هر بُعد) و unit (واحد) دارند.
   مقدار خام هر فیلد (آنچه کاربر می‌بیند) با toValue به مقداری تبدیل می‌شود که سرور می‌گیرد. */
"use client";
import { Fragment, useCallback, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { blobs, fileUrl, uploadFiles, type FileItem, type Res } from "@/lib/api";
import { dec, en, fa, jparts, months, num, pad, size, uid } from "@/lib/format";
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
  const set = useCallback((id: string, v: Raw) => {
    setRaw((r) => { const n = { ...r, [id]: v }; rawRef.current = n; return n; });
    setErrors((e) => (e[id] ? { ...e, [id]: "" } : e));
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
  return { raw, errors, set, setError, read, ref, fields, reset };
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
  const wrap = (inner: ReactNode, group = false) => (
    <div className={cls()} data-fid={f.id} data-type={f.type}>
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
    case "date": {
      const now = jparts().year;
      const years = f.past ? Array.from({ length: 86 }, (_, i) => now - 5 - i) : [now, now + 1, now + 2];
      const sel = (name: string, key: "d" | "m" | "y", list: [number, string][]) => (
        <select className="inp" aria-label={name} value={raw[key]} onChange={(e) => set({ ...raw, [key]: e.target.value })}>
          <option value="">{name}</option>{list.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      );
      return wrap(<div className="date3" role="group" aria-labelledby={`${id}-l`}>
        {sel("روز", "d", Array.from({ length: 31 }, (_, i) => [i + 1, fa(i + 1)]))}
        {sel("ماه", "m", months.map((n, i) => [i + 1, n]))}
        {sel("سال", "y", years.map((n) => [n, fa(n)]))}
      </div>, true);
    }
    case "size2": case "size3":
      return wrap(<div className="dims" role="group" aria-labelledby={`${id}-l`}>
        {dimsOf(f).map((n, i) => (
          <Fragment key={i}>{i > 0 && <i aria-hidden="true">×</i>}
            <label className="dim"><span>{n}</span><input className="inp" inputMode="decimal" autoComplete="off" value={raw[i] ?? ""}
              onChange={(e) => { const a = [...raw]; a[i] = e.target.value; set(a); }} /></label></Fragment>
        ))}
        {f.unit && <span className="dim-unit">{f.unit}</span>}
      </div>, true);
    case "file": {
      const lim = meta?.upload, list = raw as FileItem[];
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
        set(next);
        [...new Set(bad)].slice(0, 3).forEach((m) => toast(m, "err"));
      };
      return (
        <div className={cls()} data-fid={f.id} data-type="file">
          <span className="lbl" id={`${id}-l`}>{f.label}{req}</span>
          <div className="filebox">
            <input type="file" id={id} multiple className="sr-only" aria-labelledby={`${id}-l`} accept={lim ? lim.types.map((t) => "." + t).join(",") : undefined}
              onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
            <label className="btn btn--line" htmlFor={id}><Icon n="upload" />انتخاب فایل</label>
            <ul className="files">{list.map((x, i) => (
              <li key={(x as { lid?: string }).lid || x.id || i}><Icon n="file" /><span>{x.name}</span><small>{size(x.size)}</small>
                <button type="button" aria-label={`حذف ${x.name}`} onClick={() => {
                  const lid = (x as { lid?: string }).lid; if (lid) blobs.delete(lid);
                  set(list.filter((_, j) => j !== i));
                }}><Icon n="x" /></button></li>
            ))}</ul>
          </div>
          {help}{lim && <small className="help">حجم هر فایل تا {size(lim.maxBytes)}</small>}{errEl}
        </div>
      );
    }
    default:
      return wrap(<input className={"inp" + (f.type === "tel" || f.type === "email" ? " ltr" : "")} id={id} type={f.type === "email" ? "email" : "text"}
        inputMode={f.type === "tel" ? "tel" : undefined} placeholder={f.placeholder || undefined} value={raw} autoComplete="off" onChange={(e) => set(e.target.value)} />);
  }
}

export function Fields({ fields, form, ns = "f" }: { fields: FieldDef[]; form: Form; ns?: string }) {
  return <div className="fields">{fields.map((f) => <FieldInput key={f.id} f={f} form={form} ns={ns} />)}</div>;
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
