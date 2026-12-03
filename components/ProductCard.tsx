"use client";
import { W } from "./W";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { comingSoon, cover, inStock, off, soldOut } from "@/lib/format";
import type { Card } from "@/lib/types";
import Photo from "./Photo";
import { buzz, useShop } from "./Shop";

export function Heart({ id, className = "" }: { id: string; className?: string }) {
  const { wish, toggleWish, t, ready } = useShop();
  const on = ready && wish.includes(id);
  return <button onClick={() => toggleWish(id)} aria-pressed={on} aria-label={on ? t.saved : t.save} className={`grid h-11 w-11 place-items-center rounded-full bg-white/90 text-ink transition active:scale-90 ${className}`}><svg width="20" height="20" viewBox="0 0 24 24" fill={on ? "var(--accent)" : "none"} stroke={on ? "var(--accent-deep)" : "currentColor"} strokeWidth="2"><path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11Z" /></svg></button>;
}

export default function ProductCard({ p, i = 0, showCat }: { p: Card; i?: number; showCat?: string }) {
  const { t, price, add, setPick } = useShop();
  const [ci, setCi] = useState(0);
  const [sizes, setSizes] = useState(false);
  const c = p.colours[ci] ?? p.colours[0];
  const ref = useRef<HTMLElement>(null);
  const [press, setPress] = useState(false);
  const [vis, setVis] = useState(false);
  useEffect(() => { const el = ref.current; if (!el) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVis(true); io.disconnect(); } }, { threshold: 0.08 }); io.observe(el); return () => io.disconnect(); }, []);
  if (!c) return null;
  const gone = soldOut(p), soon = comingSoon(p), sale = off(p);
  const badge = gone ? t.soldOut : soon ? t.soon : sale ? `-${sale}%` : p.is_new ? t.newBadge : "";
  const href = `/p/${p.slug}${ci ? `?c=${ci}` : ""}`;
  return (
    <article ref={ref} onMouseLeave={() => setSizes(false)} className={`group transition-all duration-700 ease-soft motion-reduce:translate-y-0 motion-reduce:opacity-100 ${vis ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"}`} style={{ transitionDelay: `${(i % 4) * 80}ms` }}>
      <div onTouchStart={() => setPress(true)} onTouchEnd={() => setPress(false)} onTouchCancel={() => setPress(false)} className={`relative aspect-square overflow-hidden rounded-3xl transition-[transform,background-color] duration-300 ${press ? "scale-[.97]" : ""}`} style={{ background: c.bg }}>
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0"><Photo key={c.id} src={cover(c)} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className={`object-cover transition duration-700 ease-soft [@media(hover:hover)]:group-hover:-rotate-6 [@media(hover:hover)]:group-hover:scale-110 ${press ? "-rotate-3 scale-105" : ""} ${ci ? "animate-[fadeIn_.4s]" : ""} ${gone ? "opacity-60 grayscale" : ""}`} /></Link>
        {badge && <span className={`pointer-events-none absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase sm:px-3 sm:text-xs ${sale && !gone && !soon ? "bg-accent text-accent-ink" : "bg-ink text-white"}`}>{badge}</span>}
        <Heart id={p.id} className="absolute right-2 top-2 sm:right-3 sm:top-3" />
        {!gone && !soon && inStock(c) && (
          <>
            <button onClick={() => { setPick({ p, c }); buzz(15); }} aria-label={`${t.addToBag}: ${p.name}`} className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-ink text-2xl text-white shadow-lg transition active:scale-90 [@media(hover:hover)]:hidden">+</button>
            <div className="absolute inset-x-3 bottom-3 hidden translate-y-4 rounded-2xl bg-white/95 p-2 opacity-0 backdrop-blur transition duration-500 focus-within:translate-y-0 focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 [@media(hover:hover)]:block">
              {sizes ? <div className="flex flex-wrap gap-1">{c.variants.map((v) => <button key={v.id} disabled={!v.stock} onClick={() => { add(p, c, v); setSizes(false); }} className="h-9 min-w-10 flex-1 rounded-lg border border-black/20 text-sm font-semibold transition enabled:hover:bg-ink enabled:hover:text-white disabled:text-black/40 disabled:line-through">{v.size}</button>)}</div>
                : <button onClick={() => setSizes(true)} className="w-full rounded-xl bg-ink py-3 text-sm font-semibold text-white"><W k="quickAdd" /></button>}
            </div>
          </>
        )}
      </div>
      <div className="mt-3 sm:mt-4">
        <Link href={href} className="line-clamp-2 break-words text-sm font-semibold leading-snug hover:underline sm:text-base">{p.name}</Link>
        {showCat && <p className="text-xs text-black/60 sm:text-sm">{showCat}</p>}
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2"><span className={`text-sm font-semibold sm:text-base ${sale ? "text-accent-deep" : ""}`}>{price(p.price)}</span>{sale > 0 && <span className="text-xs text-black/55 line-through sm:text-sm">{price(p.was!)}</span>}</p>
        {p.colours.length > 1 && (
          <div className="mt-1 flex flex-wrap items-center">
            {p.colours.slice(0, 6).map((x, n) => <button key={x.id} onClick={() => setCi(n)} aria-label={`${t.colour}: ${x.name || n + 1}`} aria-pressed={n === ci} className="grid h-8 w-7 place-items-center"><span className={`block h-5 w-5 rounded-full border border-black/20 ${n === ci ? "ring-2 ring-ink ring-offset-2 ring-offset-cream" : ""}`} style={{ background: x.hex }} /></button>)}
            {p.colours.length > 6 && <span className="ml-1 text-xs font-semibold text-black/60">+{p.colours.length - 6}</span>}
          </div>
        )}
      </div>
    </article>
  );
}
