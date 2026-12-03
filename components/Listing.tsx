"use client";
import { W } from "./W";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { inStock, money } from "@/lib/format";
import type { Card, Category } from "@/lib/types";
import ProductCard from "./ProductCard";
import Sheet from "./Sheet";
import { useShop } from "./Shop";

const STEP = 24;
/** Shoe list with filters kept in the address bar, so a filtered view can be shared or reloaded. */
export default function Listing({ products, categories, fixedType }: { products: Card[]; categories: Category[]; fixedType?: boolean }) {
  const { t, lang, settings } = useShop();
  const router = useRouter(), path = usePathname(), q = useSearchParams();
  const [shown, setShown] = useState(STEP);
  const [open, setOpen] = useState(false);
  const many = (k: string) => (q.get(k) ?? "").split(",").filter(Boolean);
  const f = { type: many("type"), size: many("size"), colour: many("colour"), max: Number(q.get("max")) || 0, stock: q.get("stock") === "1", sort: q.get("sort") ?? "" };
  const set = (patch: Record<string, string>) => { const n = new URLSearchParams(q.toString()); for (const [k, v] of Object.entries(patch)) { if (v) n.set(k, v); else n.delete(k); } setShown(STEP); router.replace(`${path}${n.size ? `?${n}` : ""}`, { scroll: false }); };
  const toggle = (k: "type" | "size" | "colour", v: string) => set({ [k]: (f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v]).join(",") });

  const opts = useMemo(() => {
    const sizes = new Set<number>(), colours = new Map<string, string>(), types = new Set<string>();
    let top = 0;
    for (const p of products) { top = Math.max(top, p.price); if (p.category) types.add(p.category); for (const c of p.colours) { if (c.name) colours.set(c.name, c.hex); c.variants.forEach((v) => sizes.add(v.size)); } }
    const step = top > 400000 ? 100000 : 50000;
    const prices = Array.from({ length: Math.min(6, Math.floor(top / step)) }, (_, i) => (i + 1) * step).filter((n) => n < top && products.some((p) => p.price <= n));
    return { sizes: [...sizes].sort((a, b) => a - b), colours: [...colours].sort(([a], [b]) => a.localeCompare(b)), types: categories.filter((c) => types.has(c.slug)), prices };
  }, [products, categories]);

  const key = q.toString();
  const list = useMemo(() => {
    const l = products.filter((p) =>
      (fixedType || !f.type.length || f.type.includes(p.category ?? "")) && (!f.max || p.price <= f.max) && (!f.colour.length || p.colours.some((c) => f.colour.includes(c.name))) &&
      (!f.size.length || p.colours.some((c) => c.variants.some((v) => v.stock > 0 && f.size.includes(String(v.size))))) && (!f.stock || p.colours.some(inStock)));
    return f.sort === "low" ? l.sort((a, b) => a.price - b.price) : f.sort === "high" ? l.sort((a, b) => b.price - a.price) : l;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, key, fixedType]);
  const active = (fixedType ? 0 : f.type.length) + f.size.length + f.colour.length + (f.max ? 1 : 0) + (f.stock ? 1 : 0);
  const chip = (on: boolean) => `min-h-11 rounded-full border px-4 text-sm font-semibold ${on ? "border-ink bg-ink text-white" : "border-black/25 bg-white"}`;
  const group = "mb-3 mt-7 text-sm font-semibold first:mt-0";
  return (
    <>
      <div className="sticky top-16 z-30 -mx-5 mb-8 flex items-center gap-2 border-b border-black/10 bg-cream/95 px-5 py-3 backdrop-blur sm:-mx-10 sm:px-10">
        <button onClick={() => setOpen(true)} className={chip(active > 0)}><W k="filter" />{active ? ` (${active})` : ""}</button>
        {active > 0 && <button onClick={() => set({ type: "", size: "", colour: "", max: "", stock: "" })} className="min-h-11 px-2 text-sm font-semibold underline underline-offset-4"><W k="clear" /></button>}
        <p aria-live="polite" className="ml-auto hidden text-sm text-black/65 sm:block">{t.items(list.length)}</p>
        <select aria-label={t.sort} value={f.sort} onChange={(e) => set({ sort: e.target.value })} className="ml-auto min-h-11 max-w-[52vw] rounded-full border border-black/25 bg-white px-4 text-sm font-semibold sm:ml-0"><option value="">{t.featured}</option><option value="low">{t.low}</option><option value="high">{t.high}</option></select>
      </div>
      {list.length ? <div key={key} className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">{list.slice(0, shown).map((p, i) => <ProductCard key={p.id} p={p} i={i} showCat={(() => { const c = categories.find((x) => x.slug === p.category); return c ? (lang === "sw" && c.name_sw) || c.name : undefined; })()} />)}</div>
        : <div className="py-24 text-center"><p className="font-display text-5xl uppercase text-black/35"><W k="noneFound" /></p><p className="mt-3 text-black/65"><W k="noneHelp" /></p></div>}
      {list.length > shown && <div className="mt-12 text-center"><button onClick={() => setShown(shown + STEP)} className="btn-line"><W k="showMore" /> ({list.length - shown})</button></div>}
      <Sheet open={open} onClose={() => setOpen(false)} label={t.filter}>
        <div className="flex items-center justify-between border-b border-black/10 p-5"><p className="font-display text-3xl uppercase"><W k="filter" /></p><button onClick={() => setOpen(false)} aria-label={t.close} className="grid h-11 w-11 place-items-center text-2xl">✕</button></div>
        <div className="flex-1 overflow-y-auto p-5">
          {!fixedType && opts.types.length > 1 && <><p className={group}><W k="category" /></p><div className="flex flex-wrap gap-2">{opts.types.map((c) => <button key={c.id} aria-pressed={f.type.includes(c.slug)} onClick={() => toggle("type", c.slug)} className={chip(f.type.includes(c.slug))}>{(lang === "sw" && c.name_sw) || c.name}</button>)}</div></>}
          {opts.sizes.length > 0 && <><p className={group}><W k="size" /> (<W k="eu" />)</p><div className="grid grid-cols-5 gap-2">{opts.sizes.map((s) => <button key={s} aria-pressed={f.size.includes(String(s))} onClick={() => toggle("size", String(s))} className={`${chip(f.size.includes(String(s)))} !px-1`}>{s}</button>)}</div></>}
          {opts.colours.length > 1 && <><p className={group}><W k="colour" /></p><div className="flex flex-wrap gap-2">{opts.colours.map(([n, h]) => <button key={n} aria-pressed={f.colour.includes(n)} onClick={() => toggle("colour", n)} className={`${chip(f.colour.includes(n))} flex items-center gap-2`}><span className="h-4 w-4 rounded-full border border-black/20" style={{ background: h }} />{n}</button>)}</div></>}
          {opts.prices.length > 0 && <><p className={group}><W k="price" /></p><div className="flex flex-wrap gap-2">{opts.prices.map((n) => <button key={n} aria-pressed={f.max === n} onClick={() => set({ max: f.max === n ? "" : String(n) })} className={chip(f.max === n)}><W k="under" /> {money(n, settings.currency)}</button>)}</div></>}
          <label className="mt-8 flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" checked={f.stock} onChange={(e) => set({ stock: e.target.checked ? "1" : "" })} className="h-6 w-6 accent-ink" /><W k="inStockOnly" /></label>
        </div>
        <div className="border-t border-black/10 p-5"><button onClick={() => setOpen(false)} className="btn-ink w-full"><W k="show" /> {t.items(list.length)}</button></div>
      </Sheet>
    </>
  );
}
