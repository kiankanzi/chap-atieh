/* چاپ آتیه — پنل مدیریت: کاربران، ثبت کاربر تازه و تعیین نقش */
"use client";
import Link from "@/components/Link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { modal } from "@/components/Overlays";
import { ReqCard } from "@/components/request";
import { Crumbs, Empty, Loading } from "@/components/ui";
import { Fields, useForm, type FieldDef } from "@/components/fields";
import { phoneField } from "@/components/pages/login";
import { Frame, More, isMe, useAdmin } from "@/components/admin/common";
import { api } from "@/lib/api";
import { fa, fullName, jdate, jtime } from "@/lib/format";
import { useTitle, useRouteId } from "@/lib/route";
import { useSite } from "@/lib/site";
import { toast } from "@/lib/stores";
import { CAP_LABELS, ROLES, roleInfo } from "@/lib/constants";
import type { AdminUser, RequestShort } from "@/lib/types";

const PAGE = 50;
const roleOpts = ROLES.map((r) => [r.id, r.label] as [string, string]);

export function AdminUsers() {
  const x = useAdmin(["users"]), { can } = useSite(), router = useRouter();
  const [role, setRole] = useState(""), [q, setQ] = useState(""), [rows, setRows] = useState<AdminUser[] | null>(null);
  const [total, setTotal] = useState(0), [counts, setCounts] = useState<Record<string, number>>({}), [err, setErr] = useState(""), [more, setMore] = useState(false);
  const turn = useRef(0), shown = useRef<AdminUser[]>([]);
  async function query(add = false) {
    const mine = ++turn.current;
    const r = await api(`admin/users&role=${encodeURIComponent(role)}&q=${encodeURIComponent(q)}&offset=${add ? shown.current.length : 0}&limit=${PAGE}`);
    if (mine !== turn.current) return;
    setMore(false);
    if (!r.ok) { if (!add) { setErr(r.message || ""); setRows([]); } else toast(r.message, "err"); return; }
    setErr("");
    shown.current = add ? shown.current.concat(r.users) : r.users;
    setRows(shown.current); setTotal(r.total); setCounts(r.counts);
  }
  useEffect(() => {
    if (!isMe(x)) return;
    const t = setTimeout(() => query(), q ? 350 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMe(x), role, q]);
  if (!isMe(x)) return <>{x}</>;
  const all = ROLES.reduce((n, r) => n + (counts[r.id] || 0), 0);
  const newFields: FieldDef[] = [phoneField, { id: "first", type: "text", label: "نام", required: true, half: true }, { id: "last", type: "text", label: "نام خانوادگی", required: true, half: true },
    ...(can("users.edit") ? [{ id: "role", type: "select", label: "نقش", required: true, options: roleOpts } as FieldDef] : [])];
  const create = () => modal("تعریف کاربر جدید", (close) => <NewUser fields={newFields} close={close} onDone={(id) => router.push(`/admin/users/${id}`)} />);
  return (
    <Frame cur="/admin/users" title="کاربران" side={<button className="btn btn--sand" type="button" id="u-new" onClick={create}><Icon n="plus" />کاربر جدید</button>}>
      <label className="search search--in"><span className="sr-only">جستجو در کاربران</span><input type="search" id="u-q" placeholder="جستجو: نام، موبایل یا شرکت" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value.trim() ? e.target.value : "")} /><Icon n="search" /></label>
      <div className="chips" id="u-chips" role="group" aria-label="نقش">
        <button className="chipbtn" type="button" aria-pressed={!role} onClick={() => setRole("")}>همه ({fa(all)})</button>
        {ROLES.map((r) => <button key={r.id} className="chipbtn" type="button" aria-pressed={role === r.id} onClick={() => setRole(r.id)}>{r.label} ({fa(counts[r.id] || 0)})</button>)}
      </div>
      <div id="u-tbl" aria-live="polite">
        {rows === null ? <p className="wait">در حال دریافت…</p>
          : err ? <Empty title="فهرست کاربران دریافت نشد" text={err}><button className="btn btn--teal" type="button" onClick={() => query()}>تلاش دوباره</button></Empty>
          : !rows.length ? <Empty title="کاربری با این مشخصات پیدا نشد" />
          : <><div className="tbl-wrap tile"><table className="tbl tbl--click"><thead><tr><th>نام</th><th>موبایل</th><th>نقش</th><th>عضویت</th><th>درخواست‌ها</th></tr></thead><tbody>
              {rows.map((u) => <tr key={u.id} onClick={(e) => { if (!(e.target as HTMLElement).closest("a")) router.push(`/admin/users/${u.id}`); }}>
                <td data-l="نام"><Link className="ucell" href={`/admin/users/${u.id}`}><span className="avatar">{(u.first || "؟")[0]}</span>{fullName(u)}</Link></td>
                <td data-l="موبایل" className="ltr">{fa(u.phone)}</td>
                <td data-l="نقش"><span className={"tagc tagc--sm" + (u.role === "customer" ? "" : " tagc--staff")}>{roleInfo(u.role).label}</span></td>
                <td data-l="عضویت">{jdate(u.createdAt)}</td><td data-l="درخواست‌ها">{fa(u.requests || 0)}</td></tr>)}
            </tbody></table></div>
            <More shown={rows.length} total={total} busy={more} onMore={() => { setMore(true); query(true); }} /></>}
      </div>
    </Frame>
  );
}

function NewUser({ fields, close, onDone }: { fields: FieldDef[]; close: (v?: unknown) => void; onDone: (id: number) => void }) {
  const form = useForm(fields, { role: "customer" }), [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const v = form.read(); if (!v) return;
    setBusy(true);
    const r = await api("admin/users/create", v);
    setBusy(false);
    if (!r.ok) { if (fields.some((f) => f.id === r.field)) form.setError(r.field!, r.message || ""); else toast(r.message, "err"); return; }
    toast("کاربر ثبت شد."); close(); onDone(r.user.id);
  }
  return (
    <form id="nu" noValidate onSubmit={submit} ref={form.ref}>
      <Fields fields={fields} form={form} ns="nu" />
      <p className="help" style={{ marginTop: 10 }}>کاربر با همین شماره و کد پیامکی وارد می‌شود و بقیه مشخصات را خودش کامل می‌کند.</p>
      <div className="row-end"><button className="btn btn--line" type="button" data-close>انصراف</button><button className={"btn btn--teal" + (busy ? " is-busy" : "")} type="submit" disabled={busy}><Icon n="check" />ثبت کاربر</button></div>
    </form>
  );
}

export function AdminUser() {
  const x = useAdmin(["users"]), id = useRouteId();
  const [data, setData] = useState<{ user: AdminUser; requests: RequestShort[] } | null>(null), [err, setErr] = useState(""), [gone, setGone] = useState(false);
  const load = async () => {
    setErr("");
    const r = await api(`admin/user&id=${encodeURIComponent(id)}`);
    if (r.ok) setData({ user: r.user, requests: r.requests }); else if (r.error === "notfound") setGone(true); else setErr(r.message || "");
  };
  useEffect(() => { if (isMe(x)) load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [isMe(x), id]);
  useTitle(data ? fullName(data.user) : null);
  if (!isMe(x)) return <>{x}</>;
  if (gone) return <Frame cur="/admin/users" title="کاربران"><Empty title="این کاربر پیدا نشد"><Link className="btn btn--teal" href="/admin/users">بازگشت به کاربران</Link></Empty></Frame>;
  if (!data) return <Frame cur="/admin/users" title="کاربران">{err ? <Empty title="مشخصات کاربر دریافت نشد" text={err}><button className="btn btn--teal" type="button" onClick={load}>تلاش دوباره</button></Empty> : <Loading />}</Frame>;
  return <UserView key={data.user.id + data.user.role} u={data.user} reqs={data.requests} onRole={(user) => setData({ ...data, user: { ...data.user, ...user } })} />;
}

function UserView({ u, reqs, onRole }: { u: AdminUser; reqs: RequestShort[]; onRole: (u: AdminUser) => void }) {
  const { me, can } = useSite();
  const canRole = can("users.edit") && u.id !== me?.id && !u.roleLocked;
  const roleField: FieldDef = { id: "role", type: "select", label: "نقش کاربر", required: true, options: roleOpts };
  const form = useForm([roleField], { role: u.role }), [busy, setBusy] = useState(false);
  /* پیامک سفارش تازه: فقط برای نقش‌هایی که سفارش‌ها را در پنل می‌بینند */
  const caps = roleInfo(u.role).caps, alertable = caps.includes("requests") || caps.includes("requests.design");
  const [sms, setSms] = useState(!!u.newOrderSms), [smsBusy, setSmsBusy] = useState(false);
  async function toggleSms(on: boolean) {
    setSms(on); setSmsBusy(true);
    const r = await api("admin/users/alerts", { id: u.id, newOrder: on });
    setSmsBusy(false);
    if (!r.ok) { setSms(!on); return toast(r.message, "err"); }
    toast(on ? `${fullName(u)} با هر سفارش تازه پیامک می‌گیرد.` : `پیامک سفارش تازه برای ${fullName(u)} خاموش شد.`);
  }
  const info: [string, React.ReactNode][] = [["موبایل", <span key="p" className="ltr">{fa(u.phone)}</span>], ["جنسیت", u.gender || "—"], ["تاریخ تولد", u.dob ? fa(u.dob) : "—"],
    ["ایمیل", u.email ? <span key="e" className="ltr">{u.email}</span> : "—"], ["شرکت یا کسب‌وکار", u.company || "—"], ["شهر", u.city || "—"], ["نشانی", u.address || "—"],
    ["عضویت", jdate(u.createdAt)], ["آخرین ورود", u.lastLoginAt ? jtime(u.lastLoginAt) : "هنوز وارد نشده"], ["مشخصات", u.profileDone ? "کامل" : "ناقص"]];
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const v = form.read(); if (!v) return;
    setBusy(true);
    const r = await api("admin/users/role", { id: u.id, role: v.role });
    setBusy(false);
    if (!r.ok) return toast(r.message, "err");
    toast(`نقش ${fullName(u)} به «${roleInfo(v.role).label}» تغییر کرد.`); onRole(r.user);
  }
  return (
    <Frame cur="/admin/users" title={fullName(u)}>
      <Crumbs page items={[["کاربران", "/admin/users"], [fullName(u)]]} />
      <div className="cols cols--wide">
        <div><section className="tile box"><h3>مشخصات</h3><dl className="ans">{info.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
          <div className="mini-hd" style={{ marginTop: 22 }}><h2>سابقه درخواست‌ها ({fa(u.requests)})</h2></div>
          {reqs.length ? reqs.map((r) => <ReqCard key={r.id} r={r} base="/admin/requests/" plain={!can("requests")} />) : <Empty title={can("requests") ? "این کاربر هنوز درخواستی ثبت نکرده است" : "سابقه درخواست‌ها فقط برای کارشناسان درخواست‌ها دیده می‌شود"} />}</div>
        <section className="tile box"><h3><Icon n="shield" />نقش و دسترسی</h3>
          {canRole ? <form id="role-form" noValidate onSubmit={save} ref={form.ref}><Fields fields={[roleField]} form={form} ns="rl" />
              <button className={"btn btn--teal" + (busy ? " is-busy" : "")} type="submit" disabled={busy} style={{ marginTop: 12 }}><Icon n="check" />ذخیره نقش</button></form>
            : <><p><b>{roleInfo(u.role).label}</b></p><p className="help">{u.roleLocked ? "نقش این کاربر در فایل تنظیمات سرور تعیین شده است و از این‌جا تغییر نمی‌کند." : u.id === me?.id ? "نقش خودتان را نمی‌توانید تغییر دهید." : "تغییر نقش فقط برای مدیر کل ممکن است."}</p></>}
          <p className="help" style={{ marginTop: 12 }}>دسترسی این نقش: {roleInfo(u.role).caps.map((c) => CAP_LABELS[c]).join("، ") || "فقط پنل کاربری"}</p>
          {alertable && <div className="alerts-box" id="order-sms">
            <h3><Icon n="bell" />پیامک سفارش تازه</h3>
            {can("users.edit")
              ? <label className="sw"><input type="checkbox" checked={sms} disabled={smsBusy} onChange={(e) => toggleSms(e.target.checked)} /><i />
                  <span>{caps.includes("requests") ? "با هر سفارش تازه پیامک بگیرد" : "با هر سفارشی که طراحی می‌خواهد پیامک بگیرد"}</span></label>
              : <p><b>{sms ? "روشن" : "خاموش"}</b></p>}
            <p className="help">به شماره <span className="ltr">{fa(u.phone)}</span>. اگر هیچ کارمندی انتخاب نشده باشد، این پیامک به مدیران کل می‌رود. متن آن را قالب «سفارش تازه» در SMS.ir تعیین می‌کند.</p>
          </div>}</section>
      </div>
    </Frame>
  );
}
