/* چاپ آتیه — صفحه‌های پنل فقط برای کاربر واردشده؛ بقیه به صفحه ورود می‌روند و پس از ورود برمی‌گردند */
"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSite } from "./site";
import type { Me } from "./types";

/* هنگام خروج، صفحه پنل نباید کاربر را به صفحه ورود بفرستد؛ مقصد صفحه اصلی است */
let leaving = false;

export function useSignedIn(): Me | null {
  const { ready, me } = useSite(), router = useRouter(), path = usePathname();
  useEffect(() => {
    if (ready && !me && !leaving) router.replace("/login?next=" + encodeURIComponent(path + (typeof location !== "undefined" ? location.search : "")));
  }, [ready, me, router, path]);
  return ready ? me : null;
}

/** خروج: سرور نشست را می‌بندد؛ کارکنان محتوای پنهان را هم می‌دیدند، پس محتوا دوباره خوانده می‌شود */
export function useLogout() {
  const { me, setMe, reload } = useSite(), router = useRouter();
  return async () => {
    const { api } = await import("./api");
    const { toast } = await import("./stores");
    const staff = !!me && me.role !== "customer";
    leaving = true;
    await api("auth/logout", {});
    router.push("/");
    setMe(null);
    if (staff) await reload();
    toast("از حساب خود خارج شدید.");
    setTimeout(() => { leaving = false; }, 1500);
  };
}
