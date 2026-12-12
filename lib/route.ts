/* چاپ آتیه — شناسه درون نشانی (مثلاً /product/catalog). صفحه‌های شناسه‌دار فقط یک قالب ساخته‌شده
   («_») دارند و شناسه واقعی از خود نشانی خوانده می‌شود. */
"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function useRouteId(): string {
  const path = usePathname();
  const last = path.split("/").filter(Boolean).pop() || "";
  try { return decodeURIComponent(last); } catch { return last; }
}

/** عنوان برگه مرورگر برای صفحه‌هایی که عنوانشان از داده می‌آید (نام محصول، مقاله، …).
    Next.js عنوان ثابت قالب را دوباره می‌نویسد؛ تا این صفحه باز است عنوان خودش برمی‌گردد. */
export function useTitle(t: string | null | undefined) {
  useEffect(() => {
    if (!t) return;
    const want = `${t} | چاپ آتیه | چاپ افست و تبلیغات`;
    const fix = () => { if (document.title !== want) document.title = want; };
    fix();
    const mo = new MutationObserver(fix);
    mo.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => mo.disconnect();
  }, [t]);
}
