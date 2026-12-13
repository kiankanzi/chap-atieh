/* چاپ آتیه — داده‌های سایت در مرورگر.
   محتوای سایت، کاربر واردشده و محدودیت‌های بارگذاری بار اول از صفحه می‌آید (api/page.php آن را
   در <script id="atieh-data"> می‌گذارد) و اگر نبود از api/index.php?r=site خوانده می‌شود.
   درخواست‌ها و اعلان‌های کاربر (my) هنگام باز شدن هر صفحه پنل تازه می‌شوند. */
"use client";
import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api, setAuthLost, setSignedIn, type Res } from "./api";
import { toast } from "./stores";
import { setUploadedImages } from "./format";
import type { Me, Notice, RequestFull, Site, UploadLimits } from "./types";
import type { Cap } from "./constants";

export interface Meta { upload: UploadLimits; otpDigits: number }
export interface My { requests: RequestFull[]; notices: Notice[] }
interface Ctx {
  ready: boolean; error: string; site: Site | null; meta: Meta | null; me: Me | null; my: My | null;
  setSite: (s: Site) => void; setMe: (m: Me | null) => void; setMy: (m: My | null) => void;
  reload: () => Promise<Res>; loadMy: () => Promise<Res>; can: (...caps: Cap[]) => boolean;
  /** محتوای سایت را اگر از maxAge میلی‌ثانیه کهنه‌تر باشد دوباره می‌خواند */
  fresh: (maxAge: number) => void;
}
const SiteCtx = createContext<Ctx | null>(null);

export const useSite = () => useContext(SiteCtx)!;
/** صفحه‌هایی که بدون ورود باز نمی‌شوند */
export const needsLogin = (path: string) => /^\/(panel|admin)(\/|$)/.test(path);

function injected(): { site: Site; meta: Meta; me: Me | null } | null {
  try {
    const el = document.getElementById("atieh-data");
    const j = el ? JSON.parse(el.textContent || "null") : null;
    return j && j.site ? j : null;
  } catch { return null; }
}

/** پیوندهای نسخه قبلی سایت (#product-catalog و …) به نشانی تازه می‌روند */
const OLD: [RegExp, string][] = [
  [/^product-(.+)$/, "/product/$1"], [/^products-(.+)$/, "/products?f=$1"], [/^article-(.+)$/, "/articles/$1"],
  [/^panel-request-(.+)$/, "/panel/requests/$1"], [/^admin-request-(.+)$/, "/admin/requests/$1"], [/^admin-product-(.+)$/, "/admin/products/$1"],
  [/^admin-user-(.+)$/, "/admin/users/$1"], [/^admin-article-(.+)$/, "/admin/articles/$1"],
  [/^(panel|admin)-(requests|notices|files|account|products|filters|users|articles|samples|content)$/, "/$1/$2"],
  [/^(home)$/, "/"], [/^(products|samples|articles|faq|about|contact|login|panel|admin)$/, "/$1"],
];
function oldLink(hash: string): string | null {
  let h = hash.replace(/^#/, "");
  try { h = decodeURIComponent(h); } catch { /* همان مقدار خام */ }
  if (!h || location.pathname !== "/") return null;
  for (const [re, to] of OLD) if (re.test(h)) return h.replace(re, to);
  return null;
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const [site, setSite] = useState<Site | null>(null), [meta, setMeta] = useState<Meta | null>(null);
  const [me, setMeRaw] = useState<Me | null>(null), [my, setMy] = useState<My | null>(null);
  const [ready, setReady] = useState(false), [error, setError] = useState("");
  const router = useRouter(), path = usePathname();
  const pathRef = useRef(path), loadedAt = useRef(0);
  pathRef.current = path;
  /* reload و fresh باید ثابت بمانند: صفحه‌هایی که با باز شدن، محتوا را تازه می‌کنند (useEffect با fresh)
     وگرنه با هر بار رسیدن داده دوباره درخواست می‌دادند و حلقه بی‌پایان می‌ساختند */
  const siteRef = useRef(site);
  siteRef.current = site;
  const loading = useRef<Promise<Res> | null>(null);

  const setMe = useCallback((m: Me | null) => { setMeRaw(m); setSignedIn(!!m); if (!m) setMy(null); }, []);
  const apply = useCallback((j: { site: Site; meta: Meta; me: Me | null }) => {
    setUploadedImages(j.site.imgs);
    setSite(j.site); setMeta(j.meta); setMe(j.me); setReady(true); setError(""); loadedAt.current = Date.now();
  }, [setMe]);
  const reload = useCallback((): Promise<Res> => {
    /* هم‌زمان فقط یک درخواست؛ درخواست دوم همان پاسخ را می‌گیرد */
    if (loading.current) return loading.current;
    const p = (async () => {
      try {
        const r = await api("site");
        if (r.ok) apply(r as unknown as { site: Site; meta: Meta; me: Me | null });
        else if (!siteRef.current) setError(r.message || "کمی بعد دوباره تلاش کنید.");
        return r;
      } finally { loading.current = null; }
    })();
    loading.current = p;
    return p;
  }, [apply]);
  const loadMy = useCallback(async () => {
    const r = await api("my");
    if (r.ok) setMy({ requests: r.requests, notices: r.notices });
    return r;
  }, []);

  useEffect(() => {
    /* داده همراه صفحه آمده است: صفحه در پس‌زمینه و تکه‌تکه ساخته می‌شود تا گوشی‌های کند قفل نشوند */
    const j = injected();
    if (j) startTransition(() => apply(j)); else void reload();
    const old = oldLink(location.hash);
    if (old) router.replace(old);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setAuthLost(() => {
      setMe(null);
      toast("نشست شما تمام شده است؛ دوباره وارد شوید.", "err");
      if (needsLogin(pathRef.current)) router.push("/login?next=" + encodeURIComponent(pathRef.current));
    });
    return () => setAuthLost(null);
  }, [router, setMe]);

  const fresh = useCallback((maxAge: number) => { if (loadedAt.current && Date.now() - loadedAt.current > maxAge) reload(); }, [reload]);
  /* محتوایی که مدیر ذخیره کرده: پاسخ سرور همان محتوای تازه است */
  const setSiteFresh = useCallback((s: Site) => { setUploadedImages(s.imgs); setSite(s); loadedAt.current = Date.now(); }, []);
  const can = useCallback((...caps: Cap[]) => !!me && me.caps.some((c) => caps.includes(c)), [me]);
  const value = useMemo(() => ({ ready, error, site, meta, me, my, setSite: setSiteFresh, setMe, setMy, reload, loadMy, can, fresh }),
    [ready, error, site, meta, me, my, setSiteFresh, setMe, reload, loadMy, can, fresh]);
  return <SiteCtx.Provider value={value}>{children}</SiteCtx.Provider>;
}
