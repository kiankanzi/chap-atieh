/* چاپ آتیه — قاب سایت: نوار کناری (دسکتاپ)، نوار بالا با جستجو، نوار پایین (موبایل) و پانویس */
"use client";
import Link from "@/components/Link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { useSite } from "@/lib/site";
import { BRAND } from "@/lib/static";
import { srcSet } from "@/lib/format";

const NAV = [
  { id: "home", href: "/", label: "خانه", icon: "home" }, { id: "products", href: "/products", label: "محصولات", icon: "grid" },
  { id: "samples", href: "/samples", label: "نمونه کارها", icon: "image" }, { id: "articles", href: "/articles", label: "مقاله‌ها", icon: "book" },
  { id: "about", href: "/about", label: "درباره ما", icon: "info" }, { id: "contact", href: "/contact", label: "تماس با ما", icon: "phone" },
];
/** بخش فعال منو از روی نشانی */
export function section(path: string): string {
  if (path === "/") return "home";
  const s = path.split("/")[1];
  if (s === "product") return "products";
  return s;
}

/** جای جعبه جستجو تا پیش از آماده شدن صفحه، به همان اندازه، تا صفحه جابه‌جا نشود */
function SearchShell() {
  return (
    <label className="search"><span className="sr-only">جستجو در محصولات</span>
      <input type="search" placeholder="جستجو در محصولات؛ مثلاً کاتالوگ" autoComplete="off" readOnly tabIndex={-1} />
      <Icon n="search" />
    </label>
  );
}

/** جستجوی محصولات در نوار بالا؛ در صفحه محصولات همان لحظه فیلتر می‌کند */
function Search() {
  const router = useRouter(), path = usePathname(), params = useSearchParams();
  const current = path === "/products" ? params.get("q") || "" : "";
  const [q, setQ] = useState(current);
  useEffect(() => { setQ(current); }, [current]);
  return (
    <label className="search"><span className="sr-only">جستجو در محصولات</span>
      <input type="search" id="q" placeholder="جستجو در محصولات؛ مثلاً کاتالوگ" autoComplete="off" value={q}
        onChange={(e) => {
          const v = e.target.value; setQ(v);
          const sp = new URLSearchParams(path === "/products" ? params.toString() : "");
          if (v.trim()) sp.set("q", v.trim()); else sp.delete("q");
          const url = "/products" + (sp.toString() ? "?" + sp : "");
          if (path === "/products") router.replace(url, { scroll: false }); else router.push(url);
        }} />
      <Icon n="search" />
    </label>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { site, me, ready, error } = useSite(), path = usePathname(), cur = section(path);
  const c = site?.settings.contact, acc = me ? "/panel" : "/login", staff = !!me && me.role !== "customer";
  const first = me ? me.first || "حساب من" : "";
  const on = (ids: string[]) => (ids.includes(cur) ? " on" : "");
  useEffect(() => { requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add("ready"))); }, []);
  /* حرکت ورود صفحه فقط پس از رفتن به صفحه دیگر؛ صفحه اول بی‌درنگ نمایش داده می‌شود */
  const [firstPath] = useState(path), [moved, setMoved] = useState(false);
  if (!moved && path !== firstPath) setMoved(true);
  return (
    <>
      <aside className="side" id="side">
        <Link className="side-logo" href="/" aria-label={BRAND.name}><img src={BRAND.logo} srcSet={srcSet(BRAND.logo)} sizes="62px" alt="" width={474} height={356} loading="lazy" /></Link>
        <nav aria-label="منوی اصلی">
          {NAV.map((n) => <Link key={n.id} className={"sn" + on([n.id])} href={n.href}><span><Icon n={n.icon} /></span>{n.label}</Link>)}
          {staff && <Link className={"sn sn--adm" + on(["admin"])} href="/admin"><span><Icon n="cog" /></span>مدیریت</Link>}
        </nav>
        <Link className={"side-user" + on(["panel", "login"])} href={acc}><span>{me ? <b>{(me.first || "؟")[0]}</b> : <Icon n="user" />}</span>{me ? first : "ورود"}</Link>
      </aside>
      <div className="main"><div className="inner">
        <header className="top" id="topbar">
          <Link className="top-logo" href="/"><img src={BRAND.logo} srcSet={srcSet(BRAND.logo)} sizes="48px" alt="" width={474} height={356} loading="lazy" /><span>{BRAND.name}</span></Link>
          <Suspense fallback={<SearchShell />}><Search /></Suspense>
          <span className="top-sp" />
          {c && <a className="top-tel" href={`tel:${c.tel}`} aria-label="تماس تلفنی"><Icon n="phone" /><b className="ltr">{c.phone}</b></a>}
          {staff && <Link className="btn btn--line top-adm" href="/admin"><Icon n="cog" /><span>پنل مدیریت</span></Link>}
          <Link className={"btn " + (me ? "btn--ink" : "btn--teal")} href={acc}><Icon n="user" /><span>{me ? first : "ورود / ثبت‌نام"}</span></Link>
        </header>
        <main id="view" className={"view" + (moved ? " in" : "")} key={path}>{children}</main>
        <footer className="ft" id="footer" data-loading={!ready && !error ? "" : undefined} inert={!ready && !error}>
          <div className="ft-top">
            <div className="ft-brand"><img src={BRAND.logo} srcSet={srcSet(BRAND.logo)} sizes="72px" alt="" width={474} height={356} loading="lazy" /><p><b>{BRAND.name}</b>ارائه تمام خدمات طراحی و چاپ افست اختصاصی با قیمت مناسب، کیفیت تضمینی و تحویل سریع.</p></div>
            <nav aria-label="دسترسی سریع">
              {NAV.slice(1).map((n) => <Link key={n.id} href={n.href}>{n.label}</Link>)}
              <Link href="/faq">پرسش‌های رایج</Link><Link href={acc}>{me ? "پنل کاربری" : "ورود / ثبت‌نام"}</Link>
            </nav>
            {c && <div className="ft-c"><a className="ltr" href={`tel:${c.tel}`}>{c.phone}</a><span><b>آدرس چاپخانه:</b> تهران، خیابان جمهوری، نرسیده به ظهیرالاسلام، کوچه مراغه، پلاک ۱۴</span><span><b>آدرس دفترمرکزی:</b> تهران، خیابان جمهوری، نرسیده به ظهیرالاسلام، کوچه مراغه ساختمون خلیج فارس واحد 302</span></div>}
          </div>
          <div className="ft-bot"><span>© ۱۴۰۵ چاپخانه {BRAND.name}. تمامی حقوق محفوظ است.</span><span>طراحی و چاپ افست اختصاصی</span>
            <span className="ft-credit">طراحی و پیاده‌سازی: <a href="https://ravand.dev" target="_blank" rel="noopener" dir="ltr">Ravand</a></span></div>
        </footer>
      </div></div>
      <nav className="tabbar" id="tabbar" aria-label="منوی پایین">
        {NAV.slice(0, 4).map((n) => <Link key={n.id} className={"tb" + on([n.id])} href={n.href}><Icon n={n.icon} />{n.label.replace(" کارها", "‌ها")}</Link>)}
        <Link className={"tb" + on(["panel", "login", "admin"])} href={acc}><Icon n="user" />{me ? "حساب من" : "ورود"}</Link>
      </nav>
    </>
  );
}
