/* چاپ آتیه — ورود با کد یک‌بارمصرف و تکمیل مشخصات. کد را سرور با پنل پیامک می‌فرستد و خودش بررسی می‌کند. */
"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Fields, useForm, type FieldDef } from "@/components/fields";
import { Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { en, fa, srcSet } from "@/lib/format";
import { useSite } from "@/lib/site";
import { toast } from "@/lib/stores";
import { HERO } from "@/lib/static";
import type { Me } from "@/lib/types";

export const profileFields: FieldDef[] = [
  { id: "first", type: "text", label: "نام", required: true, half: true },
  { id: "last", type: "text", label: "نام خانوادگی", required: true, half: true },
  { id: "gender", type: "radio", label: "جنسیت", options: ["زن", "مرد", "ترجیح می‌دهم نگویم"] },
  { id: "dob", type: "date", label: "تاریخ تولد", past: true },
  { id: "email", type: "email", label: "ایمیل", half: true, placeholder: "name@example.com" },
  { id: "company", type: "text", label: "نام شرکت یا کسب‌وکار", half: true },
  { id: "city", type: "text", label: "شهر", half: true },
  { id: "address", type: "text", label: "نشانی و کد پستی", half: true },
];
export const phoneField: FieldDef = {
  id: "phone", type: "tel", label: "شماره موبایل", required: true, placeholder: "۰۹۱۲۰۰۰۰۰۰۰",
  check: (v) => (/^09\d{9}$/.test(v) ? "" : "شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود."),
};
/** فقط نشانی‌های خود سایت به‌عنوان مقصد پس از ورود پذیرفته می‌شوند */
const safeNext = (n: string | null) => (n && /^\/(?!\/)/.test(n) ? n : "");

export function LoginPage() {
  const { ready, me, setMe, reload, meta } = useSite(), router = useRouter(), params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [step, setStep] = useState<"phone" | "code" | "profile">("phone");
  const [phone, setPhone] = useState(""), [digits, setDigits] = useState(5), [wait, setWait] = useState(60), [left, setLeft] = useState(0);
  const [pending, setPending] = useState(false), [otp, setOtp] = useState(""), [otpErr, setOtpErr] = useState("");
  const pf = useForm([phoneField]), prof = useForm(profileFields, (me || {}) as unknown as Record<string, unknown>);
  const started = useRef(false);

  const finish = (u: Me) => {
    toast(`خوش آمدید${u.first ? "، " + u.first : ""}.`);
    router.replace(next || (u.role !== "customer" ? "/admin" : "/panel"));
  };
  /* کسی که از قبل وارد شده: یا مستقیم به مقصد، یا تکمیل مشخصات */
  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    if (me && me.profileDone) finish(me);
    else if (me) { prof.reset(me as unknown as Record<string, unknown>); setStep("profile"); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  useEffect(() => { if (meta) setDigits(meta.otpDigits); }, [meta]);
  useEffect(() => {
    if (step !== "code") return;
    setLeft(wait);
    const t = setInterval(() => setLeft((n) => (n > 0 ? n - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [step, wait]);

  async function send(to: string, again = false) {
    if (pending) return;
    setPending(true);
    const r = await api("auth/request", { phone: to });
    setPending(false);
    if (r.ok || r.error === "wait") {
      setDigits(r.digits || digits); setWait(r.wait || 60); setOtp(""); setOtpErr("");
      if (step === "code") setLeft(r.wait || 60); else setStep("code");
      toast(r.ok ? (again ? "کد تازه پیامک شد." : "کد تأیید پیامک شد.") : "کد قبلی هنوز معتبر است؛ همان را وارد کنید.");
    } else if (step === "phone") pf.setError("phone", r.message || "");
    else toast(r.message, "err");
  }
  /* پس از ورود: کارکنان محتوای پنهان را هم می‌بینند، پس محتوای سایت دوباره خوانده می‌شود */
  async function enter(u: Me) {
    setMe(u);
    if (u.role !== "customer") { setPending(true); await reload(); setPending(false); }
    if (u.profileDone) return finish(u);
    prof.reset(u as unknown as Record<string, unknown>); setStep("profile");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    if (step === "phone") {
      const v = pf.read(); if (!v) return;
      setPhone(v.phone);
      return send(v.phone);
    }
    if (step === "code") {
      const typed = en(otp).trim();
      if (!/^\d+$/.test(typed)) return setOtpErr("کد تأیید را وارد کنید.");
      setPending(true);
      const r = await api("auth/verify", { phone, code: typed });
      setPending(false);
      if (!r.ok) return setOtpErr((r.message || "") + (r.error === "code" && r.left ? ` ${fa(r.left)} تلاش دیگر دارید.` : ""));
      return enter(r.user);
    }
    const v = prof.read(); if (!v) return;
    setPending(true);
    const r = await api("auth/profile", v);
    setPending(false);
    if (!r.ok) return toast(r.message, "err");
    setMe(r.user); finish(r.user);
  }

  if (!ready) return <Loading />;
  return (
    <section className="auth">
      <div className="auth-art"><img src={HERO.photo} srcSet={srcSet(HERO.photo)} sizes="(max-width: 760px) 100vw, 45vw" alt="" fetchPriority="low" /><div>
        <h2>پنل کاربری چاپ آتیه</h2>
        <ul><li><Icon n="check" />ثبت درخواست چاپ و بارگذاری فایل</li><li><Icon n="check" />دیدن پیش‌فاکتور و وضعیت هر سفارش</li><li><Icon n="check" />تاریخچه سفارش‌ها و سفارش دوباره با یک کلیک</li></ul></div></div>
      <div className="auth-card tile" id="auth">
        {step === "phone" && <>
          <span className="auth-step">گام ۱ از ۲</span><h1>ورود یا ثبت‌نام</h1>
          <p className="lead">شماره موبایل خود را وارد کنید تا کد تأیید برایتان پیامک شود.</p>
          <form id="f-phone" noValidate onSubmit={onSubmit} ref={pf.ref}>
            <Fields fields={[phoneField]} form={pf} ns="lg" />
            <button className="btn btn--teal btn--lg" type="submit" disabled={pending}>دریافت کد تأیید<Icon n="go" cls="ic--go" /></button>
          </form>
        </>}
        {step === "code" && <>
          <button className="textlink back" type="button" id="back" onClick={() => setStep("phone")} disabled={pending}><Icon n="go" />ویرایش شماره</button>
          <span className="auth-step">گام ۲ از ۲</span><h1>کد تأیید را وارد کنید</h1>
          <p className="lead">کد {fa(digits)} رقمی به شماره <b className="ltr">{fa(phone)}</b> پیامک شد.</p>
          <form id="f-code" noValidate onSubmit={onSubmit}>
            <div className={"field" + (otpErr ? " bad" : "")} data-fid="otp"><label className="lbl" htmlFor="otp">کد تأیید</label>
              <input className="inp otp" id="otp" inputMode="numeric" maxLength={digits} autoComplete="one-time-code" autoFocus value={otp}
                onChange={(e) => { setOtp(e.target.value); setOtpErr(""); }} /><small className="err" hidden={!otpErr}>{otpErr}</small></div>
            <button className="btn btn--teal btn--lg" type="submit" disabled={pending}>تأیید و ورود</button>
          </form>
          <p className="resend">{left > 0 ? <span id="cd">ارسال دوباره تا {fa(left)} ثانیه دیگر</span>
            : <button className="textlink" type="button" id="resend" onClick={() => send(phone, true)} disabled={pending}>ارسال دوباره کد</button>}</p>
        </>}
        {step === "profile" && <>
          <span className="auth-step">تکمیل حساب</span><h1>مشخصات خود را کامل کنید</h1>
          <p className="lead">برای ثبت و پیگیری درخواست‌ها فقط نام و نام خانوادگی لازم است؛ بقیه موارد اختیاری‌اند.</p>
          <form id="f-prof" noValidate onSubmit={onSubmit} ref={prof.ref}>
            <Fields fields={profileFields} form={prof} ns="pf" />
            <div className="stick"><button className="btn btn--teal btn--lg" type="submit" disabled={pending}>ذخیره و ادامه<Icon n="go" cls="ic--go" /></button></div>
          </form>
        </>}
      </div>
    </section>
  );
}
