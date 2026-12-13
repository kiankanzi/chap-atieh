"use client";
import { useEffect } from "react";
import { fa } from "@/lib/format";

/* چاپ آتیه — رفتارهای زنده: ظاهرشدن هنگام اسکرول (data-reveal) و شمارنده‌ها (data-count).
   آنچه در نخستین نمای صفحه است (پیش از هر اسکرول یا رفتن به صفحه دیگر) همان لحظه دیده می‌شود، حتی اگر کمی بعد از سرور برسد؛
   فقط بخش‌های پایین‌تر هنگام اسکرول ظاهر می‌شوند.
   عنصرهایی که بعداً به صفحه اضافه شوند هم دیده می‌شوند. */
export function Live() {
  useEffect(() => {
    const html = document.documentElement;
    /* نخستین نما تا اولین اسکرول یا رفتن به صفحه دیگر */
    let first = scrollY < 8;
    const path = location.pathname;
    const leave = () => { if (scrollY > 8 || location.pathname !== path) { first = false; removeEventListener("scroll", leave); } };
    if (first) addEventListener("scroll", leave, { passive: true });
    const onScreen = (el: Element) => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
    if (!html.classList.contains("js")) {
      document.querySelectorAll("[data-reveal]").forEach((el) => { if (onScreen(el)) el.removeAttribute("data-reveal"); });
      html.classList.add("js");
    }

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target as HTMLElement;
      el.classList.add("is-in");
      io.unobserve(el);
      setTimeout(() => {
        el.removeAttribute("data-reveal");
        el.classList.remove("is-in");
      }, 2200);
    }), { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });

    const cio = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      if (reduced) return;
      const el = e.target as HTMLElement;
      const n = +(el.dataset.count || 0);
      const pre = el.dataset.pre || "";
      const suf = el.dataset.suf || "";
      const t0 = performance.now();

      const tick = (t: number) => {
        const k = Math.min(1, Math.max(0, (t - t0) / 1400));
        el.textContent = pre + fa(Math.round(n * (1 - Math.pow(1 - k, 3)))) + suf;
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: 0.6 });

    const revealSeen = new WeakSet<Element>();
    const countSeen = new WeakSet<Element>();

    const scan = (root: ParentNode) => {
      const nodes: Element[] = [];
      if (root instanceof Element && root.matches("[data-reveal], [data-count]")) {
        nodes.push(root);
      }
      nodes.push(...Array.from(root.querySelectorAll("[data-reveal], [data-count]")));

      nodes.forEach((el) => {
        if (el.hasAttribute("data-reveal") && !revealSeen.has(el)) {
          revealSeen.add(el);
          if (first && location.pathname === path && onScreen(el)) el.removeAttribute("data-reveal");
          else io.observe(el);
        }
        if (el.hasAttribute("data-count") && !countSeen.has(el)) {
          countSeen.add(el);
          cio.observe(el);
        }
      });
    };

    const root = document.querySelector(".inner") || document.body;
    scan(document.getElementById("view") || root);

    const mo = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) scan(node);
        });
      });
    });

    mo.observe(root, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io.disconnect();
      cio.disconnect();
    };
  }, []);

  return null;
}
