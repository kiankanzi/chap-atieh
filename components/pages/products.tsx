/* چاپ آتیه — فهرست محصولات.
   گروه اول فیلترها (دسته‌بندی) با کاشی‌های بالای صفحه انتخاب می‌شود؛ همه گروه‌ها (دسته‌بندی، زمان تحویل،
   خدمات تکمیلی، …) با توضیح هر گزینه در پنل «فیلترها» که از کنار صفحه باز می‌شود.
   دسته‌بندی تک‌انتخابی است و بقیه گروه‌ها چندانتخابی؛ با هر انتخاب فهرست همان لحظه به‌روز می‌شود.
   نشانی /products?f=<شناسه گزینه> صفحه را با همان فیلتر باز می‌کند و ?q= جستجو است. */
"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { Empty, Failed, PageHead, ProductCard } from "@/components/ui";
import { useSite } from "@/lib/site";
import { fa, src, srcSet } from "@/lib/format";
import type { FilterGroup, Product } from "@/lib/types";

type Sel = Record<string, string[]>;

const PRODUCTS_SKELETON_CARDS = Array.from({ length: 8 });
const PRODUCT_CATEGORY_SKELETONS = Array.from({ length: 5 });

/** پیش از رسیدن محتوا. سرور (api/page.php) عکس چهار محصول اول را در img[data-lcp] می‌گذارد تا زودتر دیده شوند */
export function ProductsSkeleton() {
  return (
    <>
      <span className="sr-only" role="status">در حال دریافت محصولات…</span>
      <PageHead crumbs={[["خانه", "/"], ["محصولات"]]} title="محصولات چاپی" lead="دسته دلخواه را انتخاب کنید یا از «فیلترها» دقیق‌تر جستجو کنید." />
      <section className="cats products-skeleton__cats" aria-hidden="true">
        {PRODUCT_CATEGORY_SKELETONS.map((_, i) => <div className="cat products-skeleton__cat" key={i}>
          <span className="cat-img products-skeleton__category-image" />
          <span className="cat-tx"><i className="products-skeleton__line products-skeleton__line--category" /><i className="products-skeleton__line products-skeleton__line--count" /></span>
        </div>)}
      </section>
      <div className="plist-bar products-skeleton__bar" aria-hidden="true">
        <span className="btn btn--line products-skeleton__filter" />
        <span className="products-skeleton__line products-skeleton__count" />
      </div>
      <div className="grid products-skeleton__grid" aria-hidden="true">
        {PRODUCTS_SKELETON_CARDS.map((_, i) => <article className="pc products-skeleton__card" key={i}>
          <figure>{i < 4 ? <img data-lcp={i} alt="" /> : <span className="products-skeleton__image" />}</figure>
          <div className="pc-hd"><i className="products-skeleton__line products-skeleton__line--title" /><i className="products-skeleton__line products-skeleton__line--badge" /></div>
          <p><i className="products-skeleton__line" /><i className="products-skeleton__line products-skeleton__line--short" /></p>
        </article>)}
      </div>
    </>
  );
}

export function ProductsPage() {
  const { site, error, reload } = useSite();
  const params = useSearchParams(), router = useRouter();
  const pre = params.get("f") || "", q = (params.get("q") || "").trim();
  const [sel, setSel] = useState<Sel>({});
  const [panel, setPanel] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const filters = site?.filters || [];
  useEffect(() => {
    if (!site) return;
    const s: Sel = {};
    site.filters.forEach((g) => { s[g.id] = g.options.some((o) => o.id === pre) ? [pre] : []; });
    setSel(s);
  }, [site, pre]);
  const all = useMemo(() => (site ? site.products.filter((p) => p.active) : []), [site]);
  if (!site) return error ? <Failed message={error} retry={reload} /> : <ProductsSkeleton />;

  const cat = filters[0];
  const inOpt = (g: FilterGroup, o: { id: string }) => all.filter((p) => (p.filters[g.id] || []).includes(o.id));
  const thumb = (g: FilterGroup, o: { id: string }) => { const p = inOpt(g, o).find((x) => x.images[0]); return p ? <img src={src(p.images[0])} srcSet={srcSet(p.images[0])} sizes="(max-width: 760px) 132px, 240px" alt="" loading="lazy" /> : <Icon n="grid" />; };
  const groups = Object.keys(sel).filter((g) => sel[g].length);
  const matches = (s: Sel) => all.filter((p: Product) => Object.keys(s).filter((g) => s[g].length).every((g) => (p.filters[g] || []).some((o) => s[g].includes(o)))
    && (!q || (p.name + " " + p.summary).includes(q)));
  const list = matches(sel);
  const pressed = (g: string, o: string) => (o ? (sel[g] || []).includes(o) : !(sel[g] || []).length);
  const toggle = (g: string, o: string) => setSel((cur) => {
    const a = cur[g] || [], n = { ...cur };
    if (!o) n[g] = [];
    else if (cat && g === cat.id) n[g] = a.includes(o) ? [] : [o];
    else n[g] = a.includes(o) ? a.filter((x) => x !== o) : [...a, o];
    return n;
  });
  const clearQ = () => { const sp = new URLSearchParams(params.toString()); sp.delete("q"); router.replace("/products" + (sp.toString() ? "?" + sp : ""), { scroll: false }); };
  const clearAll = () => { setSel(Object.fromEntries(filters.map((g) => [g.id, []]))); if (q || pre) router.replace("/products", { scroll: false }); };
  /* گزینه‌های انتخاب‌شده (به‌جز دسته‌بندی که روی کاشی‌ها پیداست) به شکل برچسب قابل حذف */
  const chosen = filters.filter((g) => g !== cat).flatMap((g) => g.options.filter((o) => (sel[g.id] || []).includes(o.id)).map((o) => ({ g, o })));
  const extra = filters.filter((g) => g !== cat).reduce((n, g) => n + (sel[g.id] || []).length, 0);

  return (
    <>
      <PageHead crumbs={[["خانه", "/"], ["محصولات"]]} title="محصولات چاپی" lead="دسته دلخواه را انتخاب کنید یا از «فیلترها» دقیق‌تر جستجو کنید." />
      {cat && <section className="cats" id="cats" role="group" aria-label={cat.name}>
        <button className="cat cat--all" type="button" aria-pressed={pressed(cat.id, "")} onClick={() => toggle(cat.id, "")}><span className="cat-img"><Icon n="grid" /></span><span className="cat-tx"><b>همه محصولات</b><small>{fa(all.length)} محصول</small></span></button>
        {cat.options.map((o) => <button key={o.id} className="cat" type="button" aria-pressed={pressed(cat.id, o.id)} onClick={() => toggle(cat.id, o.id)}><span className="cat-img">{thumb(cat, o)}</span><span className="cat-tx"><b>{o.label}</b><small>{fa(inOpt(cat, o).length)} محصول</small></span></button>)}
      </section>}
      <div className="plist-bar" id="plist">
        <button className="btn btn--line flt-open" type="button" id="flt-open" ref={opener} aria-haspopup="dialog" aria-expanded={panel} onClick={() => setPanel(true)}>
          <Icon n="filter" />فیلترها{extra > 0 && <i className="flt-n">{fa(extra)}</i>}
        </button>
        <b id="p-count" aria-live="polite">{fa(list.length)} محصول</b>
        <div className="chips" id="p-on">
          {chosen.map(({ g, o }) => <button key={g.id + o.id} className="chipbtn chip-x" type="button" aria-label={`حذف فیلتر ${o.label}`} onClick={() => toggle(g.id, o.id)}>{o.label}<Icon n="x" /></button>)}
          {q && <button className="chipbtn chip-x" type="button" onClick={clearQ}>جستجو: {q}<Icon n="x" /></button>}
        </div>
        <button className="textlink" type="button" id="flt-clear" hidden={!groups.length && !q} onClick={clearAll}><Icon n="x" />حذف همه فیلترها</button>
      </div>
      <div className="grid" id="pgrid">
        {list.length ? list.map((p, i) => <ProductCard key={p.id} p={p} priority={i === 0} />) : <Empty title="محصولی با این مشخصات پیدا نشد" text="فیلترها را کمتر کنید یا نام دیگری را جستجو کنید." />}
      </div>
      <FilterPanel open={panel} filters={filters} cat={cat} pressed={pressed} toggle={toggle} count={(g, o) => inOpt(g, o).length}
        total={list.length} clear={clearAll} close={() => { setPanel(false); opener.current?.focus(); }} />
    </>
  );
}

/** پنل فیلترها که از کنار صفحه باز می‌شود: همه گروه‌ها و توضیح هر گزینه */
function FilterPanel({ open, filters, cat, pressed, toggle, count, total, clear, close }: {
  open: boolean; filters: FilterGroup[]; cat?: FilterGroup; pressed: (g: string, o: string) => boolean; toggle: (g: string, o: string) => void;
  count: (g: FilterGroup, o: { id: string }) => number; total: number; clear: () => void; close: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null), onClose = useRef(close);
  onClose.current = close;
  useEffect(() => { setMounted(true); }, []);
  /* هنگام باز بودن: صفحه پشت پنل اسکرول نمی‌شود، Esc می‌بندد و تمرکز روی دکمه بستن است */
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement, before = html.style.overflow;
    html.style.overflow = "hidden";
    closeBtn.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose.current(); };
    document.addEventListener("keydown", key);
    return () => { html.style.overflow = before; document.removeEventListener("keydown", key); };
  }, [open]);
  if (!mounted) return null;
  return createPortal(
    <div className={"drawer" + (open ? " open" : "")} id="flt-panel" aria-hidden={!open}>
      <div className="drawer-bg" onClick={close} />
      <div className="drawer-panel" role="dialog" aria-modal="true" aria-label="فیلترهای محصولات" inert={!open}>
        <header className="drawer-hd"><h2>فیلترها</h2><button className="iconbtn" type="button" aria-label="بستن" ref={closeBtn} onClick={close}><Icon n="x" /></button></header>
        <div className="drawer-body">
          {filters.map((g) => {
            const single = g === cat;
            return (
              <section className="dg" key={g.id} role="group" aria-label={g.name}>
                <h3>{g.name}</h3>
                {g.options.map((o) => (
                  <button key={o.id} type="button" className={"do" + (single ? " do--one" : "")} aria-pressed={pressed(g.id, o.id)} data-g={g.id} data-o={o.id} onClick={() => toggle(g.id, o.id)}>
                    <i aria-hidden="true">{pressed(g.id, o.id) && <Icon n="check" />}</i>
                    <b>{o.label}</b><small>{fa(count(g, o))}</small>
                    {o.desc && <span>{o.desc}</span>}
                  </button>
                ))}
              </section>
            );
          })}
        </div>
        <footer className="drawer-ft">
          <button className="btn btn--line" type="button" onClick={clear}>حذف همه</button>
          <button className="btn btn--teal" type="button" id="flt-apply" onClick={close}>نمایش {fa(total)} محصول</button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
