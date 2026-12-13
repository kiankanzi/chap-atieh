/* چاپ آتیه — پنل کاربری: پیشخوان، درخواست‌ها و تاریخچه، اعلان‌ها، فایل‌ها، حساب */
"use client";
import Link from "@/components/Link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { ask } from "@/components/Overlays";
import { Answers, QuoteCard, ReqCard, Stepper, Timeline, requestFiles } from "@/components/request";
import { Badge, Crumbs, Empty, Lines, Loading, PageHead } from "@/components/ui";
import { FileName, Fields, sendFiles, useForm, type FieldDef } from "@/components/fields";
import { profileFields } from "@/components/pages/login";
import { api } from "@/lib/api";
import { saveDraft } from "@/lib/draft";
import { ago, fa, fullName, jdate, jtime, size } from "@/lib/format";
import { useLogout, useSignedIn } from "@/lib/guard";
import { useTitle, useRouteId } from "@/lib/route";
import { useSite, type My } from "@/lib/site";
import { toast } from "@/lib/stores";
import { roleInfo } from "@/lib/constants";
import type { Me, Notice, RequestFull } from "@/lib/types";

const TABS = [["/panel", "پیشخوان", "home"], ["/panel/requests", "درخواست‌ها", "inbox"], ["/panel/notices", "اعلان‌ها", "bell"], ["/panel/files", "فایل‌ها", "file"], ["/panel/account", "حساب کاربری", "user"]];
const OPEN = ["pending", "reviewing", "revision", "approved", "printing"];
const v = (o: Record<string, string | number>) => o as CSSProperties;
const sortNew = (l: RequestFull[]) => l.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/** قاب پنل: درخواست‌ها و اعلان‌ها با باز شدن هر صفحه پنل از سرور تازه می‌شوند */
function usePanel(): { me: Me; my: My } | ReactNode {
  const me = useSignedIn(), { my, loadMy } = useSite();
  const [state, setState] = useState<"wait" | "ok" | "fail">("wait"), [msg, setMsg] = useState("");
  const load = async () => { setState("wait"); const r = await loadMy(); if (r.ok) setState("ok"); else if (r.message) { setMsg(r.message); setState("fail"); } };
  useEffect(() => { if (me) load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [!!me]);
  if (!me) return <Loading />;
  if (state === "fail") return <PageHead title="اطلاعات این صفحه دریافت نشد" lead={msg} crumbs={[["خانه", "/"], ["خطا"]]}
    side={<button className="btn btn--sand" type="button" onClick={load}><Icon n="refresh" />تلاش دوباره</button>} />;
  if (!my) return <Loading />;
  return { me, my };
}
const isReady = (x: unknown): x is { me: Me; my: My } => !!x && typeof x === "object" && "my" in (x as object) && "me" in (x as object);

function Frame({ cur, me, my, children }: { cur: string; me: Me; my: My; children: ReactNode }) {
  const logout = useLogout(), unread = my.notices.filter((n) => !n.read).length;
  return (
    <>
      <header className="pn-hd"><span className="avatar avatar--lg">{(me.first || "؟")[0]}</span>
        <div><h1>{fullName(me)}</h1><p>{roleInfo(me.role).label} | <span className="ltr">{fa(me.phone)}</span></p></div>
        <div className="pn-act">{me.role !== "customer" && <Link className="btn btn--ghost-light" href="/admin"><Icon n="cog" />پنل مدیریت</Link>}<Link className="btn btn--sand" href="/products"><Icon n="plus" />درخواست جدید</Link></div></header>
      <nav className="tabs" aria-label="بخش‌های پنل کاربری">
        {TABS.map(([h, l, ic]) => <Link key={h} href={h} className={h === cur ? "on" : undefined} aria-current={h === cur ? "page" : undefined}><Icon n={ic} />{l}{h === "/panel/notices" && unread > 0 && <i className="dot">{fa(unread)}</i>}</Link>)}
        <button type="button" className="tab-out" onClick={logout}><Icon n="logout" />خروج</button>
      </nav>
      <div className="pn-body">{children}</div>
    </>
  );
}

function NoticeRow({ n }: { n: Notice }) {
  const { my, setMy } = useSite();
  const read = () => {
    if (n.read || !my) return;
    setMy({ ...my, notices: my.notices.map((x) => (x.id === n.id ? { ...x, read: true } : x)) });
    api("notices/read", { id: n.id });
  };
  return <Link className={"nt" + (n.read ? "" : " new")} href={n.requestId ? `/panel/requests/${n.requestId}` : "/panel/notices"} onClick={read}><i /><span>{n.text}<small>{ago(n.at)}</small></span><Icon n="go" /></Link>;
}

/* ════════ پیشخوان ════════ */
export function PanelHome() {
  const x = usePanel();
  if (!isReady(x)) return <>{x}</>;
  const { me, my } = x, list = sortNew(my.requests), act = list.filter((r) => r.status === "revision"), nts = my.notices.slice(0, 4);
  const kpi: [string, number, string][] = [["درخواست‌های جاری", list.filter((r) => OPEN.includes(r.status)).length, "inbox"], ["منتظر اقدام شما", act.length, "alert"],
    ["تحویل‌شده", list.filter((r) => r.status === "delivered").length, "check"], ["همه درخواست‌ها", list.length, "file"]];
  return (
    <Frame cur="/panel" me={me} my={my}>
      <div className="kpis">{kpi.map(([l, n, ic], i) => <div key={l} className={"kpi tile" + (i === 1 && n ? " kpi--warn" : "")} data-reveal="scale" style={v({ "--d": i * 60 + "ms" })}><span><Icon n={ic} /></span><b className="disp" data-count={n}>{fa(n)}</b><small>{l}</small></div>)}</div>
      {act.length > 0 && <div className="notice notice--warn" data-reveal=""><Icon n="alert" /><span><b>این درخواست‌ها منتظر فایل اصلاح‌شده شما هستند</b>
        {act.map((r) => <Link key={r.id} className="textlink" href={`/panel/requests/${r.id}`}>{r.code}، {r.productName}<Icon n="go" /></Link>)}</span></div>}
      <div className="cols">
        <section><div className="mini-hd"><h2>آخرین درخواست‌ها</h2><Link className="textlink" href="/panel/requests">همه<Icon n="go" /></Link></div>
          {list.length ? list.slice(0, 3).map((r) => <ReqCard key={r.id} r={r} />) : <Empty title="هنوز درخواستی ثبت نکرده‌اید" text="یک محصول را انتخاب کنید و فرم درخواست را پر کنید."><Link className="btn btn--teal" href="/products">مشاهده محصولات</Link></Empty>}</section>
        <section><div className="mini-hd"><h2>اعلان‌های تازه</h2><Link className="textlink" href="/panel/notices">همه<Icon n="go" /></Link></div>
          <div className="tile nts">{nts.length ? nts.map((n) => <NoticeRow key={n.id} n={n} />) : <p className="help" style={{ padding: 18 }}>اعلانی ندارید.</p>}</div></section>
      </div>
    </Frame>
  );
}

/* ════════ درخواست‌های من ════════ */
export function PanelRequests() {
  const x = usePanel(), [k, setK] = useState<"open" | "past" | "all">("open");
  if (!isReady(x)) return <>{x}</>;
  const list = sortNew(x.my.requests);
  const sets = { open: list.filter((r) => OPEN.includes(r.status)), past: list.filter((r) => !OPEN.includes(r.status)), all: list };
  return (
    <Frame cur="/panel/requests" me={x.me} my={x.my}>
      <div className="chips" id="rq-chips" role="group" aria-label="نوع درخواست">
        {([["open", "جاری"], ["past", "گذشته"], ["all", "همه"]] as const).map(([key, l]) => <button key={key} className="chipbtn" type="button" aria-pressed={k === key} onClick={() => setK(key)}>{l} ({fa(sets[key].length)})</button>)}
      </div>
      <div id="rq-list" className="rq-list">{sets[k].length ? sets[k].map((r) => <ReqCard key={r.id} r={r} />)
        : <Empty title="درخواستی در این بخش نیست"><Link className="btn btn--teal" href="/products">ثبت درخواست تازه</Link></Empty>}</div>
    </Frame>
  );
}

/* ════════ جزئیات یک درخواست ════════ */
const fixField: FieldDef = { id: "fix", type: "file", label: "فایل اصلاح‌شده", required: true };
export function PanelRequest() {
  const x = usePanel(), id = useRouteId();
  const r = isReady(x) ? x.my.requests.find((q) => String(q.id) === id) : undefined;
  useTitle(r ? "درخواست " + r.code : null);
  if (!isReady(x)) return <>{x}</>;
  if (!r) return <Frame cur="/panel/requests" me={x.me} my={x.my}><Empty title="این درخواست پیدا نشد"><Link className="btn btn--teal" href="/panel/requests">بازگشت به درخواست‌ها</Link></Empty></Frame>;
  return <Frame cur="/panel/requests" me={x.me} my={x.my}><RequestDetail key={r.id + r.updatedAt} r={r} /></Frame>;
}
function RequestDetail({ r }: { r: RequestFull }) {
  const { site, my, setMy } = useSite(), router = useRouter();
  const fix = useForm([fixField]), [busy, setBusy] = useState(""), [cancelling, setCancelling] = useState(false);
  const last = r.timeline.slice().reverse().find((e) => e.type === "revision");
  const replace = (nr: RequestFull) => { if (my) setMy({ ...my, requests: my.requests.map((q) => (q.id === nr.id ? nr : q)) }); };
  async function resubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const val = fix.read(); if (!val) return;
    setBusy("…");
    try {
      const up = await sendFiles(fix, [fixField], val, (pct) => setBusy(`در حال بارگذاری فایل‌ها… ${fa(pct)}٪`));
      if (!up.ok) return;
      setBusy("…");
      const res = await api("requests/resubmit", { id: r.id, files: val.fix.map((f: { id: string }) => f.id) });
      if (!res.ok) return void toast(res.message, "err");
      toast("فایل اصلاح‌شده فرستاده شد."); replace(res.request);
    } finally { setBusy(""); }
  }
  function again() {
    const p = site?.products.find((q) => q.id === r.productId);
    if (!p || !p.active) return toast("این محصول دیگر در فهرست نیست.", "err");
    const values: Record<string, unknown> = {};
    r.answers.forEach((a) => { values[a.id] = a.value; });
    saveDraft({ pid: p.id, values, design: { wanted: r.design.wanted, note: r.design.note, files: r.design.files || [] } });
    router.push("/product/" + encodeURIComponent(p.id));
  }
  async function cancel() {
    if (cancelling || !(await ask(`درخواست ${r.code} لغو شود؟`, "لغو درخواست", true))) return;
    setCancelling(true);
    const res = await api("requests/cancel", { id: r.id });
    setCancelling(false);
    if (!res.ok) { toast(res.message, "err"); return; }
    toast("درخواست لغو شد."); replace(res.request);
  }
  return (
    <>
      <Crumbs page items={[["درخواست‌ها", "/panel/requests"], [r.code]]} />
      <div className="rd-hd"><div><h2>{r.productName}</h2><p>کد پیگیری <b className="ltr">{r.code}</b> | ثبت در {jtime(r.createdAt)}</p></div><Badge st={r.status} /></div>
      <Stepper r={r} />
      <div className="rd">
        <div className="rd-main">
          {r.status === "revision" && <form className="tile fix" id="fix-form" noValidate onSubmit={resubmit} ref={fix.ref}><h3><Icon n="alert" />این درخواست به اصلاح فایل نیاز دارد</h3>
            {last?.text && <blockquote><Lines text={last.text} /></blockquote>}
            <Fields fields={[fixField]} form={fix} ns="fx" />
            <button className={"btn btn--teal" + (busy ? " is-busy" : "")} type="submit" disabled={!!busy}>{busy && busy !== "…" ? busy : <><Icon n="upload" />ارسال فایل اصلاح‌شده</>}</button></form>}
          <QuoteCard r={r} />
          <section className="tile box"><h3>مشخصات درخواست</h3><Answers r={r} /></section>
          <div className="cta-row">
            <button className="btn btn--line" type="button" id="again" onClick={again}><Icon n="refresh" />ثبت مجدد همین سفارش</button>
            {r.status === "pending" && <button className={"btn btn--line danger" + (cancelling ? " is-busy" : "")} type="button" id="cancel" onClick={cancel} disabled={cancelling}><Icon n="x" />لغو درخواست</button>}
          </div>
        </div>
        <aside className="rd-side"><section className="tile box"><h3>تاریخچه و یادداشت‌ها</h3><Timeline r={r} /></section></aside>
      </div>
    </>
  );
}

/* ════════ اعلان‌ها ════════ */
export function PanelNotices() {
  const x = usePanel(), { setMy } = useSite(), [busy, setBusy] = useState(false);
  if (!isReady(x)) return <>{x}</>;
  const list = x.my.notices;
  const readAll = async () => {
    setBusy(true);
    const r = await api("notices/read", { all: true });
    setBusy(false);
    if (!r.ok) return toast(r.message, "err");
    setMy({ ...x.my, notices: list.map((n) => ({ ...n, read: true })) });
  };
  return (
    <Frame cur="/panel/notices" me={x.me} my={x.my}>
      <div className="mini-hd"><h2>اعلان‌ها</h2>{list.some((n) => !n.read) && <button className={"textlink" + (busy ? " is-busy" : "")} type="button" id="read-all" onClick={readAll} disabled={busy}><Icon n="check" />همه را خوانده‌شده کن</button>}</div>
      <div className="tile nts">{list.length ? list.map((n) => <NoticeRow key={n.id} n={n} />) : <p className="help" style={{ padding: 18 }}>اعلانی ندارید. تغییر وضعیت، پیش‌فاکتور و یادداشت کارشناس اینجا دیده می‌شود.</p>}</div>
    </Frame>
  );
}

/* ════════ فایل‌های من ════════ */
export function PanelFiles() {
  const x = usePanel();
  if (!isReady(x)) return <>{x}</>;
  const rows = sortNew(x.my.requests).flatMap((r) => requestFiles(r).map((f) => ({ ...f, r })));
  return (
    <Frame cur="/panel/files" me={x.me} my={x.my}>
      <div className="mini-hd"><h2>فایل‌های من</h2><small className="help">برای دریافت هر فایل روی نام آن بزنید.</small></div>
      {rows.length ? <div className="tbl-wrap tile"><table className="tbl"><thead><tr><th>نام فایل</th><th>نوع</th><th>درخواست</th><th>تاریخ</th><th>حجم</th></tr></thead><tbody>
        {rows.map((f, i) => <tr key={f.id + i}><td data-l="نام فایل"><span className="fname"><Icon n="file" /><FileName f={f} /></span></td><td data-l="نوع">{f.kind}</td>
          <td data-l="درخواست"><Link className="textlink ltr" href={`/panel/requests/${f.r.id}`}>{f.r.code}</Link></td><td data-l="تاریخ">{jdate(f.at)}</td><td data-l="حجم">{size(f.size)}</td></tr>)}
      </tbody></table></div> : <Empty title="هنوز فایلی نفرستاده‌اید" text="فایل‌هایی که همراه درخواست‌ها می‌فرستید اینجا فهرست می‌شوند." />}
    </Frame>
  );
}

/* ════════ حساب کاربری ════════ */
export function PanelAccount() {
  const x = usePanel();
  if (!isReady(x)) return <>{x}</>;
  return <Frame cur="/panel/account" me={x.me} my={x.my}><Account me={x.me} /></Frame>;
}
function Account({ me }: { me: Me }) {
  const { setMe } = useSite(), logout = useLogout(), form = useForm(profileFields, me as unknown as Record<string, unknown>);
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const val = form.read(); if (!val) return;
    setBusy(true);
    const r = await api("auth/profile", val);
    setBusy(false);
    if (!r.ok) return toast(r.message, "err");
    setMe(r.user); toast("مشخصات ذخیره شد.");
  }
  return (
    <div className="cols cols--wide">
      <form className="tile box" id="acc-form" noValidate onSubmit={save} ref={form.ref}><h3>مشخصات من</h3>
        <div className="field full"><span className="lbl">شماره موبایل (برای ورود)</span><p className="ro ltr">{fa(me.phone)}</p></div>
        <Fields fields={profileFields} form={form} ns="ac" />
        <div className="row-end stick"><button className={"btn btn--teal" + (busy ? " is-busy" : "")} type="submit" disabled={busy}><Icon n="check" />ذخیره تغییرات</button></div></form>
      <div>
        <section className="tile box"><h3>ورودهای اخیر</h3><ul className="logins">{me.logins.length ? me.logins.map((t, i) => <li key={i}><Icon n="clock" />{jtime(t)}</li>) : <li>—</li>}</ul></section>
        <section className="tile box" style={{ marginTop: "var(--gap)" }}><h3>نقش و دسترسی</h3><p>{roleInfo(me.role).label}</p><p className="help">عضویت از {jdate(me.createdAt)}</p>
          <button className="btn btn--line danger" type="button" onClick={logout} style={{ marginTop: 12 }}><Icon n="logout" />خروج از حساب</button></section>
      </div>
    </div>
  );
}
