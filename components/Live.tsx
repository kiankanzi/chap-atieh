/* چاپ آتیه — رفتارهای زنده: ظاهرشدن هنگام اسکرول (data-reveal) و شمارنده‌ها (data-count).
   عنصرهایی که بعداً به صفحه اضافه شوند هم دیده می‌شوند. */
"use client";
import { useEffect } from "react";
import { fa } from "@/lib/format";

export function Live() {
  useEffect(() => {
    document.documentElement.classList.add("js");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target as HTMLElement;
      el.classList.add("is-in"); io.unobserve(el);
      setTimeout(() => { el.removeAttribute("data-reveal"); el.classList.remove("is-in"); }, 2200);
    }), { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
    const cio = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      if (reduced) return;
      const el = e.target as HTMLElement, n = +(el.dataset.count || 0), pre = el.dataset.pre || "", suf = el.dataset.suf || "", t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, Math.max(0, (t - t0) / 1400));
        el.textContent = pre + fa(Math.round(n * (1 - Math.pow(1 - k, 3)))) + suf;
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: 0.6 });
    const seen = new WeakSet<Element>();
    const scan = (root: ParentNode) => {
      root.querySelectorAll("[data-reveal]").forEach((el) => { if (!seen.has(el)) { seen.add(el); io.observe(el); } });
      root.querySelectorAll("[data-count]").forEach((el) => { if (!seen.has(el)) { seen.add(el); cio.observe(el); } });
    };
    scan(document);
    const mo = new MutationObserver(() => scan(document));
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); io.disconnect(); cio.disconnect(); };
  }, []);
  return null;
}
