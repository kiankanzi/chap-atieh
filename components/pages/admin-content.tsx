/* چاپ آتیه — پنل مدیریت: محصولات و فرم‌ساز، فیلترها، مقاله‌ها، نمونه کارها و محتوای سایت.
   پاسخ هر ذخیره، محتوای تازه سایت است که همان لحظه جای محتوای قبلی می‌نشیند. */
"use client";
import Link from "@/components/Link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { ask, modal } from "@/components/Overlays";
import { Crumbs, Empty, Pimg, priceText } from "@/components/ui";
import { GroupedFields, dimsOf, useForm, type FieldDef } from "@/components/fields";
import { Frame, ImgBtn, Inp, Rows, SaveBar, Sw, Tools, isMe, useAdmin, useBusy, useEditor, usePickImage, type Editor } from "@/components/admin/common";
import { api, type Res } from "@/lib/api";
import { clone, fa, jdate, src, uid } from "@/lib/format";
import { useTitle, useRouteId } from "@/lib/route";
import { useSite } from "@/lib/site";
import { toast } from "@/lib/stores";
import { FIELD_TYPES, OPTION_TYPES, SIZE_DIMS, isSize } from "@/lib/constants";
import type { Article, Field, Product, Site } from "@/lib/types";
import { HOME_PRODUCTS_MAX, STEPS, stepText } from "@/lib/static";

const PRICE = { none: "بدون قیمت", fixed: "قیمت ثابت", range: "بازه قیمت" } as const;
const TYPE: Record<string, string> = Object.fromEntries(FIELD_TYPES.map((t) => [t.id, t.label]));
const hasOpts = (t: string) => OPTION_TYPES.includes(t), hasPh = (t: string) => ["text", "textarea", "number"].includes(t);
const ORD = ["اول", "دوم", "سوم"];

/** پاسخ ذخیره محتوا: محتوای تازه را در سایت می‌نشاند */
function useSaveSite() {
  const { setSite } = useSite();
  return (r: Res) => { if (r.ok && r.site) setSite(r.site as Site); return r; };
}

/* ════════ فهرست محصولات ════════ */
export function AdminProducts() {
  const x = useAdmin(["products"]), { site, fresh } = useSite(), saveSite = useSaveSite(), [busy, setBusy] = useState("");
  /* کلید همان لحظه تغییر می‌کند؛ اگر ذخیره نشد برمی‌گردد */
  const [over, setOver] = useState<Record<string, { active?: boolean; featured?: boolean }>>({});
  useEffect(() => { fresh(0); }, [fresh]);
  if (!isMe(x)) return <>{x}</>;
  const d = site!, g0 = d.filters[0];
  const isFeat = (id: string) => over[id]?.featured ?? d.settings.featuredProducts.includes(id);
  const isOn = (p: Product) => over[p.id]?.active ?? p.active;
  /* صفحه اصلی حداکثر ۹ محصول دارد: وقتی پر است، کلید محصولات دیگر خاموش و غیرفعال می‌ماند */
  const featCount = d.products.filter((p) => isFeat(p.id)).length, featFull = featCount >= HOME_PRODUCTS_MAX;
  const flag = async (id: string, body: { active?: boolean; featured?: boolean }) => {
    if (busy) return;
    setBusy(id); setOver((o) => ({ ...o, [id]: { ...o[id], ...body } }));
    const r = saveSite(await api("admin/products/flags", { id, ...body }));
    setBusy(""); setOver((o) => { const n = { ...o }; delete n[id]; return n; });
    if (!r.ok) toast(r.message, "err"); else toast("ذخیره شد.");
  };
  return (
    <Frame cur="/admin/products" title="محصولات" side={<Link className="btn btn--sand" href="/admin/products/new"><Icon n="plus" />محصول جدید</Link>}>
      <p className="help" id="feat-count">صفحه اصلی: {fa(featCount)} از {fa(HOME_PRODUCTS_MAX)} محصول{featFull ? "؛ برای افزودن محصول دیگر، اول یکی را از صفحه اصلی بردارید." : ""} ترتیب آن‌ها را در «محتوای سایت ← محصولات صفحه اصلی» تعیین کنید.</p>
      <div className="tbl-wrap tile"><table className="tbl"><thead><tr><th>محصول</th><th>{g0 ? g0.name : "دسته"}</th><th>قیمت</th><th>فرم</th><th>صفحه اصلی</th><th>نمایش</th><th /></tr></thead><tbody>
        {d.products.map((p) => (
          <tr key={p.id} className={isOn(p) ? undefined : "off"}>
            <td data-l="محصول"><Link className="pcell" href={`/admin/products/${encodeURIComponent(p.id)}`}><span className="thumb"><Pimg p={p} /></span><b>{p.name}</b></Link></td>
            <td data-l={g0 ? g0.name : "دسته"}>{g0 ? g0.options.filter((o) => (p.filters[g0.id] || []).includes(o.id)).map((o) => o.label).join("، ") || "—" : "—"}</td>
            <td data-l="قیمت">{priceText(p) || PRICE.none}</td><td data-l="فرم">{fa(p.form.length)} فیلد</td>
            <td data-l="صفحه اصلی"><label className="sw sw--bare"><input type="checkbox" checked={isFeat(p.id)} disabled={(!!busy && busy !== p.id) || (featFull && !isFeat(p.id))} title={featFull && !isFeat(p.id) ? `صفحه اصلی ${fa(HOME_PRODUCTS_MAX)} محصول دارد` : undefined} aria-label={`نمایش ${p.name} در صفحه اصلی`} onChange={(e) => flag(p.id, { featured: e.target.checked })} /><i /></label></td>
            <td data-l="نمایش"><label className="sw sw--bare"><input type="checkbox" checked={isOn(p)} disabled={!!busy && busy !== p.id} aria-label={`نمایش ${p.name} در سایت`} onChange={(e) => flag(p.id, { active: e.target.checked })} /><i /></label></td>
            <td className="tbl-act"><Link className="iconbtn" href={`/product/${encodeURIComponent(p.id)}`} aria-label="دیدن در سایت"><Icon n="eye" /></Link><Link className="iconbtn" href={`/admin/products/${encodeURIComponent(p.id)}`} aria-label="ویرایش"><Icon n="edit" /></Link></td>
          </tr>
        ))}
      </tbody></table></div>
    </Frame>
  );
}

/* ════════ ویرایش محصول و فرم‌ساز ════════ */
/** فیلد سایز همیشه به تعداد درست نام بُعد و یک واحد دارد */
function fixSize(f: Field): Field {
  if (!isSize(f.type)) return f;
  return { ...f, dims: SIZE_DIMS[f.type].map((n, i) => (f.dims && f.dims[i] != null ? f.dims[i] : n)), unit: f.unit ?? "سانتی‌متر" };
}
const newField = (type: string): Field => fixSize({ id: uid("f"), type, label: "", required: false, half: !["textarea", "checks", "file", "check", "size3"].includes(type), help: "", placeholder: "", options: hasOpts(type) ? ["گزینه ۱", "گزینه ۲"] : [] });
const blankProduct = (): Product => ({
  id: "", name: "", summary: "", about: "", images: [], min: 500, specs: [], filters: {}, price: { mode: "none", from: "", to: "", note: "" },
  notice: { on: false, title: "", text: "" }, design: { on: true }, active: true,
  form: [{ ...newField("number"), label: "تیراژ (تعداد)", required: true }, { ...newField("file"), label: "فایل طرح" }, { ...newField("textarea"), label: "توضیحات" }],
});

export function AdminProduct() {
  const x = useAdmin(["products"]), { site, fresh } = useSite(), id = useRouteId();
  useEffect(() => { fresh(5000); }, [fresh]);
  if (!isMe(x)) return <>{x}</>;
  const isNew = id === "new", src0 = isNew ? null : site!.products.find((p) => p.id === id);
  if (!isNew && !src0) return <Frame cur="/admin/products" title="محصولات"><Empty title="این محصول پیدا نشد"><Link className="btn btn--teal" href="/admin/products">بازگشت به محصولات</Link></Empty></Frame>;
  return <ProductEditor key={id} src0={src0 || null} />;
}

function ProductEditor({ src0 }: { src0: Product | null }) {
  const { site } = useSite(), d = site!, router = useRouter(), saveSite = useSaveSite(), pick = usePickImage(), { busy, run } = useBusy();
  const isNew = !src0;
  const ed = useEditor(() => {
    const p = src0 ? clone(src0) : blankProduct();
    d.filters.forEach((g) => { p.filters[g.id] = p.filters[g.id] || []; });
    p.form = p.form.map(fixSize);
    return { p, featured: !isNew && d.settings.featuredProducts.includes(p.id) };
  });
  const p = ed.st.p, mode = p.price.mode;
  /* صفحه اصلی پر است و این محصول در آن نیست */
  const featFull = !(src0 && d.settings.featuredProducts.includes(src0.id)) && d.settings.featuredProducts.length >= HOME_PRODUCTS_MAX;
  useTitle(isNew ? "محصول جدید" : "ویرایش " + (src0?.name || ""));

  const preview = () => modal("پیش‌نمایش فرم " + (p.name || "محصول"), () => <Preview p={clone(p)} />, true);
  async function save() {
    const q = clone(p);
    q.name = q.name.trim();
    if (!q.name) return toast("نام محصول را وارد کنید.", "err");
    const bad = q.form.findIndex((f) => !f.label.trim() || (hasOpts(f.type) && !f.options.length));
    if (bad >= 0) return toast(`فیلد شماره ${fa(bad + 1)} فرم عنوان یا گزینه ندارد.`, "err");
    if (q.price.mode !== "none" && !(Number(q.price.from) > 0)) return toast("مبلغ قیمت را وارد کنید یا «بدون قیمت» را انتخاب کنید.", "err");
    if (q.price.mode === "range" && q.price.to && Number(q.price.to) < Number(q.price.from)) return toast("در بازه قیمت، «تا» باید بیشتر از «از» باشد.", "err");
    q.min = +q.min > 0 ? +q.min : 1;
    q.specs = q.specs.filter((s) => s.k.trim() && s.v.trim());
    q.form.forEach((f) => {
      if (!hasOpts(f.type)) f.options = [];
      if (isSize(f.type)) { f.dims = dimsOf(f); f.unit = (f.unit || "").trim(); } else { delete f.dims; delete f.unit; }
    });
    const r = await run("save", async () => saveSite(await api("admin/products/save", { product: q, featured: ed.st.featured })), "محصول ذخیره شد.");
    if (r?.ok) router.push("/admin/products");
  }
  async function remove() {
    if (!src0 || !(await ask(`محصول «${src0.name}» حذف شود؟ درخواست‌های ثبت‌شده آن باقی می‌مانند.`, "حذف محصول", true))) return;
    const r = await run("del", async () => saveSite(await api("admin/products/delete", { id: src0.id })), "محصول حذف شد.");
    if (r?.ok) router.push("/admin/products");
  }
  const title = isNew ? "محصول جدید" : "ویرایش " + src0!.name;
  return (
    <Frame cur="/admin/products" title={title} side={!isNew && <Link className="btn btn--ghost-light" href={`/product/${encodeURIComponent(src0!.id)}`}><Icon n="eye" />دیدن در سایت</Link>}>
      <Crumbs page items={[["محصولات", "/admin/products"], [isNew ? "محصول جدید" : src0!.name]]} />
      <div className="ed" id="ed">
        <section className="tile box"><h3>اطلاعات پایه</h3><div className="fields">
          <Inp ed={ed} k="p.name" label="نام محصول" /><Inp ed={ed} k="p.min" label="حداقل سفارش (عدد)" o={{ num: true }} />
          <Inp ed={ed} k="p.summary" label="توضیح کوتاه (روی کارت و بالای صفحه محصول)" o={{ full: true }} />
          <Inp ed={ed} k="p.about" label="درباره محصول" o={{ area: true, full: true, rows: 5, help: "هر خط یک بند جدا می‌شود." }} /></div></section>

        <section className="tile box"><h3>تصاویر</h3><p className="help">تصویر اول روی کارت محصول دیده می‌شود. بدون تصویر، کاشی رنگی با نام محصول نشان داده می‌شود.</p>
          <div className="imgs">{p.images.map((s, i) => <figure key={s + i}><img src={src(s)} alt="" /><Tools ed={ed} path="p.images" i={i} n={p.images.length} /></figure>)}
            <button type="button" className="imgadd" onClick={async () => { const s = await pick(); if (s) ed.add("p.images", s); }}><Icon n="plus" />افزودن تصویر</button></div></section>

        <section className="tile box"><h3>مشخصات فنی</h3><Rows ed={ed} path="p.specs" cols={[{ k: "k", label: "عنوان", ph: "مثلاً جنس کاغذ" }, { k: "v", label: "مقدار" }]} add="افزودن مشخصه" blank={() => ({ k: "", v: "" })} /></section>

        <section className="tile box"><h3>فیلترها</h3><p className="help">این محصول با کدام گزینه‌ها در صفحه محصولات پیدا شود؟ <Link className="textlink" href="/admin/filters">مدیریت فیلترها</Link></p>
          {d.filters.map((g) => <div className="field full" key={g.id}><span className="lbl">{g.name}</span><div className="opts">{g.options.map((o) => (
            <label className="opt" key={o.id}><input type="checkbox" checked={(p.filters[g.id] || []).includes(o.id)}
              onChange={(e) => ed.update((s) => { const a = s.p.filters[g.id] || (s.p.filters[g.id] = []); const i = a.indexOf(o.id); if (e.target.checked && i < 0) a.push(o.id); if (!e.target.checked && i >= 0) a.splice(i, 1); })} /><span>{o.label}</span></label>
          ))}</div></div>)}</section>

        <section className="tile box"><h3>قیمت</h3>
          <div className="opts">{(Object.keys(PRICE) as (keyof typeof PRICE)[]).map((m) => <label className="opt" key={m}><input type="radio" name="pmode" value={m} checked={mode === m} onChange={() => ed.set("p.price.mode", m)} /><span>{PRICE[m]}</span></label>)}</div>
          {mode === "none" ? <p className="help" style={{ marginTop: 10 }}>قیمتی نمایش داده نمی‌شود؛ مشتری فقط «ثبت درخواست» می‌کند و مبلغ را بعداً در پیش‌فاکتور می‌بیند.</p>
            : <div className="fields" style={{ marginTop: 14 }}><Inp ed={ed} k="p.price.from" label={mode === "range" ? "از (تومان)" : "قیمت (تومان)"} o={{ num: true }} />{mode === "range" && <Inp ed={ed} k="p.price.to" label="تا (تومان)" o={{ num: true }} />}
              <Inp ed={ed} k="p.price.note" label="توضیح کنار قیمت" o={{ full: true, ph: "مثلاً: برای ۱۰۰۰ عدد، بسته به جنس کاغذ" }} /></div>}</section>

        <section className="tile box"><h3>تابلوی اعلان پیش از فرم</h3><Sw ed={ed} k="p.notice.on" label="نمایش تابلوی اعلان بالای فرم درخواست" />
          {p.notice.on && <div className="fields" style={{ marginTop: 14 }}><Inp ed={ed} k="p.notice.title" label="عنوان" o={{ full: true }} /><Inp ed={ed} k="p.notice.text" label="متن اعلان" o={{ area: true, full: true }} /></div>}</section>

        <section className="tile box"><h3>طراحی و بازطراحی</h3><Sw ed={ed} k="p.design.on" label="نمایش گزینه «نیاز به طراحی یا بازطراحی دارم» در فرم" /></section>

        <section className="tile box"><h3>فرم درخواست</h3><p className="help">فیلدهایی که مشتری برای این محصول پر می‌کند. ترتیب، نوع، گزینه‌ها و الزامی‌بودن هر فیلد را آزادانه تغییر دهید.</p>
          <div className="fbs">{p.form.length ? p.form.map((f, i) => <FieldBuilder key={f.id} ed={ed} f={f} i={i} n={p.form.length} />) : <p className="help">هنوز فیلدی ندارد؛ مشتری فقط دکمه «ثبت درخواست» را می‌بیند.</p>}</div>
          <div className="fb-add"><b>افزودن فیلد</b><div className="chips">{FIELD_TYPES.map((t) => <button key={t.id} type="button" className="chipbtn" onClick={() => ed.add("p.form", newField(t.id))}><Icon n="plus" />{t.label}</button>)}</div></div>
          <button type="button" className="btn btn--line" onClick={preview}><Icon n="eye" />پیش‌نمایش فرم</button></section>

        <section className="tile box"><h3>نمایش</h3><div className="field--sw"><Sw ed={ed} k="p.active" label="نمایش در سایت" /><Sw ed={ed} k="featured" label="نمایش در «پرفروش‌ترین‌ها»ی صفحه اصلی" disabled={featFull} /></div>
          {featFull && <p className="help" id="feat-full-ed">صفحه اصلی {fa(HOME_PRODUCTS_MAX)} محصول دارد؛ برای افزودن این محصول، اول یکی را از «محتوای سایت ← محصولات صفحه اصلی» بردارید.</p>}</section>
      </div>
      <SaveBar back="/admin/products" label="ذخیره محصول" busy={busy === "save"} onSave={save}>
        {!isNew && <button className={"btn btn--line danger" + (busy === "del" ? " is-busy" : "")} type="button" disabled={!!busy} onClick={remove}><Icon n="trash" />حذف محصول</button>}
      </SaveBar>
    </Frame>
  );
}

function FieldBuilder({ ed, f, i, n }: { ed: Editor<{ p: Product; featured: boolean }>; f: Field; i: number; n: number }) {
  const k = `p.form.${i}`;
  return (
    <div className="fb"><div className="fb-hd"><span className="fb-n">{fa(i + 1)}</span><b>{f.label || "بدون عنوان"}</b><span className="tagc tagc--sm">{TYPE[f.type]}</span><Tools ed={ed} path="p.form" i={i} n={n} /></div>
      <div className="fields">
        <Inp ed={ed} k={`${k}.label`} label="عنوان فیلد" />
        <label className="field"><span className="lbl">نوع فیلد</span><select className="inp" value={f.type} onChange={(e) => ed.update((s) => {
          const t = e.target.value, cur = s.p.form[i];
          s.p.form[i] = fixSize({ ...cur, type: t, options: hasOpts(t) ? (cur.options.length ? cur.options : ["گزینه ۱", "گزینه ۲"]) : cur.options, dims: isSize(t) ? undefined : cur.dims });
        })}>{FIELD_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
        {hasOpts(f.type) && <Inp ed={ed} k={`${k}.options`} label="گزینه‌ها" o={{ lines: true, full: true, rows: 4, help: "هر گزینه در یک خط" }} />}
        {isSize(f.type) && <div className="field full fb-dims"><span className="lbl">نام بُعدها و واحد</span><p className="help">مشتری برای هر بُعد یک عدد وارد می‌کند. نام هر بُعد را به دلخواه تغییر دهید؛ مثلاً «عرض»، «ارتفاع» یا «عمق کف».</p>
          <div className="fields fields--dims">{(f.dims || []).map((_, j) => <Inp key={j} ed={ed} k={`${k}.dims.${j}`} label={`نام بُعد ${ORD[j]}`} o={{ ph: SIZE_DIMS[f.type][j] }} />)}<Inp ed={ed} k={`${k}.unit`} label="واحد اندازه" o={{ ph: "مثلاً سانتی‌متر" }} /></div></div>}
        {hasPh(f.type) && <Inp ed={ed} k={`${k}.placeholder`} label="متن نمونه داخل فیلد" />}
        <Inp ed={ed} k={`${k}.help`} label="راهنمای زیر فیلد" />
        <div className="field field--sw full"><Sw ed={ed} k={`${k}.required`} label="الزامی" /><Sw ed={ed} k={`${k}.half`} label="نیم‌عرض (دو فیلد کنار هم)" /></div>
      </div>
    </div>
  );
}

function Preview({ p }: { p: Product }) {
  const form = useForm(p.form as FieldDef[]);
  return (
    <>
      {p.notice.on && <div className="notice"><Icon n="info" /><span><b>{p.notice.title}</b>{p.notice.text}</span></div>}
      <GroupedFields fields={p.form as FieldDef[]} form={form} ns="pv" />
      {p.design.on && <div className="design"><label className="chk chk--big"><input type="checkbox" /><span>نیاز به طراحی یا بازطراحی دارم</span></label></div>}
      <div className="req-submit"><button className="btn btn--teal btn--lg" type="button" data-close><Icon n="check" />ثبت درخواست</button></div>
    </>
  );
}

/* ════════ فیلترها ════════ */
export function AdminFilters() {
  const x = useAdmin(["filters"]);
  if (!isMe(x)) return <>{x}</>;
  return <FiltersEditor />;
}
function FiltersEditor() {
  const { site } = useSite(), saveSite = useSaveSite(), { busy, run } = useBusy();
  const ed = useEditor(() => ({ filters: clone(site!.filters) }));
  const save = () => {
    const filters = clone(ed.st.filters);
    filters.forEach((g) => { g.name = g.name.trim(); g.options = g.options.filter((o) => (o.label = o.label.trim())); g.options.forEach((o) => { o.desc = (o.desc || "").trim(); }); });
    if (filters.some((g) => !g.name)) return toast("برای همه گروه‌ها نام بنویسید یا گروه خالی را حذف کنید.", "err");
    run("save", async () => saveSite(await api("admin/filters/save", { filters })), "فیلترها ذخیره شد.");
  };
  return (
    <Frame cur="/admin/filters" title="فیلترهای محصولات">
      <div className="ed" id="ed">
        <p className="help">گروه‌ها و گزینه‌هایی که مشتری در صفحه محصولات با آن‌ها فیلتر می‌کند. گروه اول «دسته‌بندی» است: بالای صفحه محصولات با کاشی‌های بزرگ و در صفحه اصلی هم نمایش داده می‌شود. توضیح هر گزینه در پایین صفحه محصولات می‌آید.</p>
        {ed.st.filters.map((g, i) => (
          <section className="tile box" key={g.id}><div className="fb-hd"><span className="fb-n">{fa(i + 1)}</span><b>{g.name || "بدون عنوان"}</b><Tools ed={ed} path="filters" i={i} n={ed.st.filters.length} /></div>
            <div className="fields"><Inp ed={ed} k={`filters.${i}.name`} label="نام گروه فیلتر" o={{ full: true }} /></div>
            <span className="lbl" style={{ display: "block", margin: "14px 0 8px" }}>گزینه‌ها</span>
            <Rows ed={ed} path={`filters.${i}.options`} cols={[{ k: "label", label: "عنوان گزینه", full: true }, { k: "desc", label: "توضیح (پایین صفحه محصولات)", area: true, full: true, rows: 2 }]} add="افزودن گزینه" blank={() => ({ id: uid("o"), label: "", desc: "" })} />
          </section>
        ))}
        <button type="button" className="btn btn--line" onClick={() => ed.add("filters", { id: uid("g"), name: "", options: [] })}><Icon n="plus" />افزودن گروه فیلتر</button>
      </div>
      <SaveBar back="/admin" label="ذخیره فیلترها" busy={busy === "save"} onSave={save} />
    </Frame>
  );
}

/* ════════ مقاله‌ها ════════ */
export function AdminArticles() {
  const x = useAdmin(["articles"]), { site, fresh } = useSite(), saveSite = useSaveSite(), [busy, setBusy] = useState("");
  const [over, setOver] = useState<Record<string, boolean>>({});
  useEffect(() => { fresh(0); }, [fresh]);
  if (!isMe(x)) return <>{x}</>;
  const list = site!.articles.slice().sort((a, b) => b.date.localeCompare(a.date));
  const isPub = (a: Article) => over[a.id] ?? a.published;
  const pub = async (a: Article, on: boolean) => {
    if (busy) return;
    setBusy(a.id); setOver((o) => ({ ...o, [a.id]: on }));
    const r = saveSite(await api("admin/articles/flags", { id: a.id, published: on }));
    setBusy(""); setOver((o) => { const n = { ...o }; delete n[a.id]; return n; });
    if (!r.ok) toast(r.message, "err"); else toast(on ? "مقاله منتشر شد." : "مقاله از سایت برداشته شد.");
  };
  return (
    <Frame cur="/admin/articles" title="مقاله‌ها" side={<Link className="btn btn--sand" href="/admin/articles/new"><Icon n="plus" />مقاله جدید</Link>}>
      {list.length ? <div className="tbl-wrap tile"><table className="tbl"><thead><tr><th>عنوان</th><th>دسته</th><th>تاریخ</th><th>انتشار</th><th /></tr></thead><tbody>
        {list.map((a) => <tr key={a.id} className={isPub(a) ? undefined : "off"}>
          <td data-l="عنوان"><Link className="pcell" href={`/admin/articles/${encodeURIComponent(a.id)}`}><span className="thumb">{a.img && <img src={src(a.img)} alt="" />}</span><b>{a.title}</b></Link></td>
          <td data-l="دسته">{a.tag}</td><td data-l="تاریخ">{jdate(a.date)}</td>
          <td data-l="انتشار"><label className="sw sw--bare"><input type="checkbox" checked={isPub(a)} disabled={!!busy && busy !== a.id} aria-label={`انتشار ${a.title}`} onChange={(e) => pub(a, e.target.checked)} /><i /></label></td>
          <td className="tbl-act"><Link className="iconbtn" href={`/articles/${encodeURIComponent(a.id)}`} aria-label="دیدن در سایت"><Icon n="eye" /></Link><Link className="iconbtn" href={`/admin/articles/${encodeURIComponent(a.id)}`} aria-label="ویرایش"><Icon n="edit" /></Link></td></tr>)}
      </tbody></table></div> : <Empty title="هنوز مقاله‌ای ندارید" />}
    </Frame>
  );
}
export function AdminArticle() {
  const x = useAdmin(["articles"]), { site, fresh } = useSite(), id = useRouteId();
  useEffect(() => { fresh(5000); }, [fresh]);
  if (!isMe(x)) return <>{x}</>;
  const isNew = id === "new", a = isNew ? null : site!.articles.find((q) => q.id === id);
  if (!isNew && !a) return <Frame cur="/admin/articles" title="مقاله‌ها"><Empty title="این مقاله پیدا نشد"><Link className="btn btn--teal" href="/admin/articles">بازگشت به مقاله‌ها</Link></Empty></Frame>;
  return <ArticleEditor key={id} src0={a || null} />;
}
function ArticleEditor({ src0 }: { src0: Article | null }) {
  const router = useRouter(), saveSite = useSaveSite(), { busy, run } = useBusy(), isNew = !src0;
  const ed = useEditor(() => ({ a: src0 ? clone(src0) : { id: "", title: "", tag: "", img: "", date: new Date().toISOString(), mins: 5, published: false, excerpt: "", body: "" } as Article }));
  useTitle(isNew ? "مقاله جدید" : "ویرایش مقاله");
  async function save() {
    const a = clone(ed.st.a);
    a.title = a.title.trim();
    if (!a.title || !a.body.trim()) return toast("عنوان و متن مقاله را بنویسید.", "err");
    a.mins = +a.mins > 0 ? +a.mins : 1;
    const r = await run("save", async () => saveSite(await api("admin/articles/save", { article: a })), "مقاله ذخیره شد.");
    if (r?.ok) router.push("/admin/articles");
  }
  async function remove() {
    if (!src0 || !(await ask(`مقاله «${src0.title}» حذف شود؟`, "حذف مقاله", true))) return;
    const r = await run("del", async () => saveSite(await api("admin/articles/delete", { id: src0.id })), "مقاله حذف شد.");
    if (r?.ok) router.push("/admin/articles");
  }
  return (
    <Frame cur="/admin/articles" title={isNew ? "مقاله جدید" : "ویرایش مقاله"}>
      <Crumbs page items={[["مقاله‌ها", "/admin/articles"], [isNew ? "مقاله جدید" : src0!.title]]} />
      <div className="ed" id="ed"><section className="tile box"><div className="fields">
        <Inp ed={ed} k="a.title" label="عنوان مقاله" o={{ full: true }} /><Inp ed={ed} k="a.tag" label="دسته" o={{ ph: "مثلاً راهنمای چاپ" }} /><Inp ed={ed} k="a.mins" label="زمان مطالعه (دقیقه)" o={{ num: true }} />
        <Inp ed={ed} k="a.excerpt" label="خلاصه (در فهرست مقاله‌ها دیده می‌شود)" o={{ area: true, full: true, rows: 2 }} />
        <div className="field full"><span className="lbl">تصویر مقاله</span><ImgBtn ed={ed} k="a.img" /></div>
        <Inp ed={ed} k="a.body" label="متن مقاله" o={{ area: true, full: true, rows: 16, help: "هر خط یک بند است. خطی که با «## » شروع شود تیتر و خطی که با «- » شروع شود یک مورد فهرست می‌شود." }} />
        <div className="field field--sw full"><Sw ed={ed} k="a.published" label="منتشر شود" /></div>
      </div></section></div>
      <SaveBar back="/admin/articles" label="ذخیره مقاله" busy={busy === "save"} onSave={save}>
        {!isNew && <button className={"btn btn--line danger" + (busy === "del" ? " is-busy" : "")} type="button" disabled={!!busy} onClick={remove}><Icon n="trash" />حذف مقاله</button>}
      </SaveBar>
    </Frame>
  );
}

/* ════════ نمونه کارها ════════ */
export function AdminSamples() {
  const x = useAdmin(["samples"]);
  if (!isMe(x)) return <>{x}</>;
  return <SamplesEditor />;
}
function SamplesEditor() {
  const { site } = useSite(), saveSite = useSaveSite(), { busy, run } = useBusy();
  const ed = useEditor(() => ({ samples: clone(site!.samples) }));
  const save = () => {
    if (ed.st.samples.some((s) => !s.title.trim() || !s.img)) return toast("هر نمونه کار باید عنوان و تصویر داشته باشد.", "err");
    run("save", async () => saveSite(await api("admin/samples/save", { samples: ed.st.samples })), "نمونه کارها ذخیره شد.");
  };
  return (
    <Frame cur="/admin/samples" title="نمونه کارها" side={<Link className="btn btn--ghost-light" href="/samples"><Icon n="eye" />دیدن در سایت</Link>}>
      <div className="ed" id="ed"><p className="help">نمونه‌هایی که «نمایش در صفحه اصلی» دارند در موزاییک صفحه اصلی دیده می‌شوند (تا ۹ مورد). ترتیب همین فهرست رعایت می‌شود.</p>
        <section className="tile box"><Rows ed={ed} path="samples" cols={[{ k: "img", label: "تصویر", type: "image" }, { k: "title", label: "عنوان" }, { k: "tag", label: "دسته", ph: "مثلاً بسته‌بندی" }, { k: "featured", label: "نمایش در صفحه اصلی", type: "sw" }]}
          add="افزودن نمونه کار" blank={() => ({ id: uid("s"), title: "", tag: "", img: "", featured: false })} /></section></div>
      <SaveBar back="/admin" label="ذخیره نمونه کارها" busy={busy === "save"} onSave={save} />
    </Frame>
  );
}

/* ════════ محتوای سایت ════════ */
const CT = [["home", "محصولات صفحه اصلی"], ["steps", "هفت گام سفارش"], ["faq", "پرسش‌های رایج"], ["about", "درباره ما"], ["contact", "تماس و ساعات کاری"], ["experts", "کارشناسان"], ["clients", "لوگوی مشتریان"]] as const;
type CtKey = (typeof CT)[number][0];
export function AdminContent() {
  const x = useAdmin(["content"]), [tab, setTab] = useState<CtKey>("home");
  if (!isMe(x)) return <>{x}</>;
  return (
    <Frame cur="/admin/content" title="محتوای سایت" side={<Link className="btn btn--ghost-light" href="/"><Icon n="eye" />دیدن سایت</Link>}>
      <div className="chips" id="ct-chips" role="group" aria-label="بخش محتوا">{CT.map(([k, l]) => <button key={k} className="chipbtn" type="button" aria-pressed={k === tab} onClick={() => setTab(k)}>{l}</button>)}</div>
      <div id="ct-wrap"><ContentTab key={tab} tab={tab} /></div>
    </Frame>
  );
}
function ContentTab({ tab }: { tab: CtKey }) {
  const { site } = useSite(), d = site!, saveSite = useSaveSite(), { busy, run } = useBusy();
  const ed = useEditor<any>(() => ({
    featured: d.settings.featuredProducts.filter((id) => d.products.some((p) => p.id === id)), faqs: clone(d.faqs), about: clone(d.settings.about),
    c: clone(d.settings.contact), experts: clone(d.experts), clients: clone(d.clients),
    steps: STEPS.map((_, i) => stepText(d.settings.steps, i)),
  }));
  const [addFeat, setAddFeat] = useState("");
  const value = () => {
    const s = clone(ed.st);
    switch (tab) {
      case "home": return { key: "featured", value: s.featured };
      case "steps": return { key: "steps", value: s.steps.map((x: string) => x.trim()) };
      case "faq": return { key: "faqs", value: s.faqs.filter((f: { q: string; a: string }) => f.q.trim() && f.a.trim()) };
      case "about": return { key: "about", value: s.about };
      case "contact": return { key: "contact", value: s.c };
      case "experts": return { key: "experts", value: s.experts.filter((e: { name: string }) => e.name.trim()) };
      default: return { key: "clients", value: s.clients.filter((k: { logo: string }) => k.logo).map((k: { h: number }) => ({ ...k, h: +k.h > 0 ? +k.h : 1 })) };
    }
  };
  const save = () => run("save", async () => saveSite(await api("admin/content/save", value())), "ذخیره شد.");
  const name = (id: string) => d.products.find((p) => p.id === id)?.name || id;
  return (
    <>
      <div className="ed" id="ed">
        {tab === "home" && <section className="tile box"><h3>محصولات صفحه اصلی <span className={"count" + (ed.st.featured.length > HOME_PRODUCTS_MAX ? " count--over" : "")} id="feat-n">{fa(ed.st.featured.length)} از {fa(HOME_PRODUCTS_MAX)}</span></h3>
          <p className="help">همین محصولات، به همین ترتیب، در بخش «پرفروش‌ترین محصولات چاپی» صفحه اصلی نمایش داده می‌شوند (حداکثر {fa(HOME_PRODUCTS_MAX)} محصول). با دکمه‌های بالا و پایین ترتیب را عوض کنید. نمونه کارهای صفحه اصلی را در بخش «نمونه کارها» انتخاب کنید.</p>
          <div className="rows">{ed.st.featured.map((id: string, i: number) => <div className="row row--line" key={id}><b>{fa(i + 1)}. {name(id)}</b><Tools ed={ed} path="featured" i={i} n={ed.st.featured.length} /></div>)}</div>
          {ed.st.featured.length >= HOME_PRODUCTS_MAX ? <p className="help" id="feat-full">{ed.st.featured.length > HOME_PRODUCTS_MAX ? `بیش از ${fa(HOME_PRODUCTS_MAX)} محصول انتخاب شده است؛ پیش از ذخیره چند تا را بردارید.` : `فهرست پر است؛ برای افزودن محصول دیگر، اول یکی را بردارید.`}</p> :
          <div className="addline"><select className="inp" id="add-feat" aria-label="محصول" value={addFeat} onChange={(e) => setAddFeat(e.target.value)}><option value="">افزودن محصول…</option>
            {d.products.filter((p) => p.active && !ed.st.featured.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <button type="button" className="btn btn--line" onClick={() => { if (addFeat) { ed.add("featured", addFeat); setAddFeat(""); } }}><Icon n="plus" />افزودن</button></div>}</section>}
        {tab === "steps" && <section className="tile box"><h3>هفت گام سفارش در صفحه اصلی</h3>
          <p className="help">عنوان گام‌ها ثابت است؛ توضیحی که زیر هر گام نمایش داده می‌شود را این‌جا بنویسید (کوتاه، یک یا دو جمله). اگر توضیحی را خالی بگذارید، متن پیش‌فرض نمایش داده می‌شود.</p>
          <div className="fields">{STEPS.map((s, i) => <Inp key={i} ed={ed} k={`steps.${i}`} label={`${fa(i + 1)}. ${s.t}`} o={{ area: true, full: true, rows: 2 }} />)}</div></section>}
        {tab === "faq" && <section className="tile box"><h3>پرسش‌های رایج</h3><p className="help">چهار پرسش اول در صفحه اصلی هم دیده می‌شوند.</p>
          <Rows ed={ed} path="faqs" cols={[{ k: "q", label: "پرسش", full: true }, { k: "a", label: "پاسخ", area: true, full: true }]} add="افزودن پرسش" blank={() => ({ id: uid("q"), q: "", a: "" })} /></section>}
        {tab === "about" && <section className="tile box"><h3>متن درباره ما</h3><div className="fields"><Inp ed={ed} k="about.title" label="عنوان" o={{ full: true }} /><Inp ed={ed} k="about.body" label="متن" o={{ area: true, full: true, rows: 10, help: "هر خط یک بند جدا می‌شود." }} /></div></section>}
        {tab === "contact" && <>
          <section className="tile box"><h3>راه‌های تماس</h3><div className="fields">
            <Inp ed={ed} k="c.phone" label="تلفن (شکل نمایش)" /><Inp ed={ed} k="c.tel" label="تلفن برای دکمه تماس" o={{ ltr: true, ph: "+982136058728" }} />
            <Inp ed={ed} k="c.whatsapp" label="شماره تلگرام (بدون +)" o={{ ltr: true }} /><Inp ed={ed} k="c.email" label="ایمیل" o={{ ltr: true }} />
            <Inp ed={ed} k="c.address" label="نشانی دفتر مرکزی و شوروم" o={{ full: true }} /><Inp ed={ed} k="c.workshop" label="نشانی کارگاه چاپ" o={{ full: true }} />
            <Inp ed={ed} k="c.hours" label="ساعات کاری" o={{ area: true, full: true, help: "هر خط یک ردیف" }} /></div></section>
          <section className="tile box"><h3>شبکه‌های اجتماعی</h3><div className="fields"><Inp ed={ed} k="c.instagram" label="اینستاگرام" o={{ ltr: true }} /><Inp ed={ed} k="c.telegram" label="تلگرام" o={{ ltr: true }} /><Inp ed={ed} k="c.bale" label="بله" o={{ ltr: true }} /><Inp ed={ed} k="c.eitaa" label="ایتا" o={{ ltr: true }} /></div></section>
        </>}
        {tab === "experts" && <section className="tile box"><h3>کارشناسان</h3><p className="help">در صفحه‌های «تماس با ما» و «درباره ما» نمایش داده می‌شوند.</p>
          <Rows ed={ed} path="experts" cols={[{ k: "name", label: "نام" }, { k: "role", label: "سمت" }, { k: "scope", label: "حوزه کاری", full: true }, { k: "phone", label: "تلفن", ltr: true }, { k: "whatsapp", label: "شماره تلگرام (بدون +)", ltr: true }]}
            add="افزودن کارشناس" blank={() => ({ id: uid("e"), name: "", role: "", scope: "", phone: d.settings.contact.tel, whatsapp: d.settings.contact.whatsapp })} /></section>}
        {tab === "clients" && <section className="tile box"><h3>لوگوی مشتریان</h3><p className="help">«اندازه نسبی» برای هم‌قدکردن لوگوهای کشیده و مربعی است (۱ یعنی اندازه معمول).</p>
          <Rows ed={ed} path="clients" cols={[{ k: "logo", label: "لوگو", type: "image" }, { k: "name", label: "نام برند" }, { k: "h", label: "اندازه نسبی", num: true }]} add="افزودن لوگو" blank={() => ({ id: uid("k"), name: "", logo: "", h: 1 })} /></section>}
      </div>
      <div className="savebar"><button className={"btn btn--teal" + (busy ? " is-busy" : "")} type="button" disabled={!!busy} onClick={save}><Icon n="check" />ذخیره این بخش</button></div>
    </>
  );
}
