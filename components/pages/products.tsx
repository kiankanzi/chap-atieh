/* چاپ آتیه — فهرست محصولات.
   گروه اول فیلترها (دسته‌بندی) با کاشی‌های بزرگ و بقیه گروه‌ها با برچسب نمایش داده می‌شوند؛
   با هر کلیک فیلتر همان لحظه اعمال می‌شود. پایین صفحه توضیح هر فیلتر آمده است.
   نشانی /products?f=<شناسه گزینه> صفحه را با همان فیلتر باز می‌کند و ?q= جستجو است. */
"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Empty, Failed, Loading, PageHead, ProductCard } from "@/components/ui";
import { useSite } from "@/lib/site";
import { fa, src } from "@/lib/format";
import type { FilterGroup, Product } from "@/lib/types";

export function ProductsPage() {
  const { site, error, reload } = useSite();
  const params = useSearchParams(), router = useRouter();
  const pre = params.get("f") || "", q = (params.get("q") || "").trim();
  const [sel, setSel] = useState<Record<string, string[]>>({});
  const plist = useRef<HTMLDivElement>(null);
  const filters = site?.filters || [];
  useEffect(() => {
    if (!site) return;
    const s: Record<string, string[]> = {};
    site.filters.forEach((g) => { s[g.id] = g.options.some((o) => o.id === pre) ? [pre] : []; });
    setSel(s);
  }, [site, pre]);
  const all = useMemo(() => (site ? site.products.filter((p) => p.active) : []), [site]);
  if (!site) return error ? <Failed message={error} retry={reload} /> : <Loading />;

  const [cat, ...rest] = filters;
  const inOpt = (g: FilterGroup, o: { id: string }) => all.filter((p) => (p.filters[g.id] || []).includes(o.id));
  const thumb = (g: FilterGroup, o: { id: string }) => { const p = inOpt(g, o).find((x) => x.images[0]); return p ? <img src={src(p.images[0])} alt="" loading="lazy" /> : <Icon n="grid" />; };
  const guide = filters.map((g) => ({ g, list: g.options.filter((o) => (o.desc || "").trim()) })).filter((x) => x.list.length);
  const groups = Object.keys(sel).filter((g) => sel[g].length);
  const list = all.filter((p: Product) => groups.every((g) => (p.filters[g] || []).some((o) => sel[g].includes(o))) && (!q || (p.name + " " + p.summary).includes(q)));
  const pressed = (g: string, o: string) => (o ? (sel[g] || []).includes(o) : !(sel[g] || []).length);
  const toggle = (g: string, o: string, up = false) => {
    setSel((cur) => {
      const a = cur[g] || [], n = { ...cur };
      if (!o) n[g] = [];
      else if (cat && g === cat.id) n[g] = a.includes(o) ? [] : [o];
      else n[g] = a.includes(o) ? a.filter((x) => x !== o) : [...a, o];
      return n;
    });
    if (up) plist.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const clearQ = () => { const sp = new URLSearchParams(params.toString()); sp.delete("q"); router.replace("/products" + (sp.toString() ? "?" + sp : ""), { scroll: false }); };
  const clearAll = () => { setSel(Object.fromEntries(filters.map((g) => [g.id, []]))); router.replace("/products", { scroll: false }); };

  return (
    <>
      <PageHead crumbs={[["خانه", "/"], ["محصولات"]]} title="محصولات چاپی" lead={`${fa(all.length)} محصول چاپی. دسته دلخواه را انتخاب کنید تا محصولات همان دسته نمایش داده شود.`} />
      {cat && <section className="cats" id="cats" role="group" aria-label={cat.name}>
        <button className="cat cat--all" type="button" aria-pressed={pressed(cat.id, "")} onClick={() => toggle(cat.id, "")}><span className="cat-img"><Icon n="grid" /></span><span className="cat-tx"><b>همه محصولات</b><small>{fa(all.length)} محصول</small></span></button>
        {cat.options.map((o) => <button key={o.id} className="cat" type="button" aria-pressed={pressed(cat.id, o.id)} onClick={() => toggle(cat.id, o.id)}><span className="cat-img">{thumb(cat, o)}</span><span className="cat-tx"><b>{o.label}</b><small>{fa(inOpt(cat, o).length)} محصول</small></span></button>)}
      </section>}
      {rest.length > 0 && <section className="fbar tile" id="fbar" aria-label="فیلترهای بیشتر">{rest.map((g) => (
        <div key={g.id} className="frow" role="group" aria-label={g.name}><b>{g.name}</b>
          <div className="chips">{g.options.map((o) => <button key={o.id} className="chipbtn" type="button" aria-pressed={pressed(g.id, o.id)} onClick={() => toggle(g.id, o.id)}>{o.label}<small>{fa(inOpt(g, o).length)}</small></button>)}</div></div>
      ))}</section>}
      <div className="plist-bar" id="plist" ref={plist}>
        <b id="p-count" aria-live="polite">{fa(list.length)} محصول</b>
        <div className="chips" id="p-on">{q && <button className="chipbtn chip-x" type="button" onClick={clearQ}>جستجو: {q}<Icon n="x" /></button>}</div>
        <button className="textlink" type="button" id="flt-clear" hidden={!groups.length && !q} onClick={clearAll}><Icon n="x" />حذف همه فیلترها</button>
      </div>
      <div className="grid" id="pgrid">
        {list.length ? list.map((p) => <ProductCard key={p.id} p={p} />) : <Empty title="محصولی با این مشخصات پیدا نشد" text="فیلترها را کمتر کنید یا نام دیگری را جستجو کنید." />}
      </div>
      {guide.length > 0 && <section className="sec fguide" id="fguide">
        <div className="sec-hd" data-reveal=""><div><h2>راهنمای دسته‌ها و فیلترها</h2><p>هر فیلتر چه محصولاتی را نشان می‌دهد؟ روی هر مورد بزنید تا همان فیلتر اعمال شود.</p></div></div>
        {guide.map(({ g, list: opts }) => (
          <div key={g.id} className="fg" data-reveal=""><h3>{g.name}</h3><div className="fg-list">{opts.map((o) => (
            <button key={o.id} className="fg-it" type="button" aria-pressed={pressed(g.id, o.id)} onClick={() => toggle(g.id, o.id, true)}>
              <b>{o.label}</b><span>{o.desc}</span><small>{fa(inOpt(g, o).length)} محصول<Icon n="go" /></small></button>
          ))}</div></div>
        ))}
      </section>}
    </>
  );
}
