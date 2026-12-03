"use client";
import { useMemo, useState } from "react";
import type { Card, Category } from "@/lib/types";
import ProductCard from "./ProductCard";
import { useShop } from "./Shop";

const plain = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
export default function Search({ products, categories, start }: { products: Card[]; categories: Category[]; start: string }) {
  const { t, lang } = useShop();
  const [v, setV] = useState(start);
  const index = useMemo(() => products.map((p) => { const c = categories.find((x) => x.slug === p.category); return { p, text: plain([p.name, c?.name, c?.name_sw, ...p.audience, ...p.audience.map((a) => ({ men: "wanaume", women: "wanawake", kids: "watoto" })[a]), ...p.colours.map((x) => x.name)].join(" ")) }; }), [products, categories]);
  const terms = plain(v).split(/\s+/).filter(Boolean);
  const found = terms.length ? index.filter((x) => terms.every((w) => x.text.includes(w))).map((x) => x.p) : [];
  return (
    <>
      <input autoFocus type="search" value={v} maxLength={60} onChange={(e) => { setV(e.target.value); window.history.replaceState(null, "", e.target.value ? `/search?q=${encodeURIComponent(e.target.value)}` : "/search"); }} aria-label={t.search} placeholder={t.searchPh} className="w-full border-b-2 border-ink bg-transparent py-4 font-display text-3xl uppercase outline-none placeholder:text-black/40 sm:text-6xl" />
      <p aria-live="polite" className="mt-4 min-h-6 text-black/65">{terms.length ? (found.length ? t.items(found.length) : t.noneFound) : ""}</p>
      {!terms.length && <div className="mt-4 flex flex-wrap gap-2">{categories.filter((c) => products.some((p) => p.category === c.slug)).map((c) => <button key={c.id} onClick={() => setV((lang === "sw" && c.name_sw) || c.name)} className="min-h-11 rounded-full border border-black/25 bg-white px-5 font-semibold">{(lang === "sw" && c.name_sw) || c.name}</button>)}</div>}
      <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">{found.slice(0, 48).map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>
    </>
  );
}
