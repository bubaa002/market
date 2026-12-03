"use client";
import { W } from "./W";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Photo from "./Photo";
import { buzz, useShop } from "./Shop";

export type CatTile = { slug: string; name: string; img: string; bg: string; count: number };
export default function Categories({ list }: { list: CatTile[] }) {
  const { t } = useShop();
  const [hover, setHover] = useState<number | null>(null);
  const [spy, setSpy] = useState(0);
  const [mobile, setMobile] = useState(false);
  const pre = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLAnchorElement | null)[]>([]);
  useEffect(() => { const m = window.matchMedia("(max-width: 1023px), (hover: none)"); const f = () => setMobile(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  useEffect(() => {
    if (!mobile) return;
    let raf = 0;
    const calc = () => { raf = 0; const line = window.innerHeight * 0.62; let best = 0; rows.current.forEach((r, i) => { if (!r) return; const b = r.getBoundingClientRect(); if (b.top + b.height / 2 < line) best = i; }); setSpy((was) => { if (was !== best) buzz(8); return best; }); };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc(); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, [mobile, list.length]);
  if (list.length < 2) return null;
  const active = mobile ? Math.min(spy, list.length - 1) : hover;
  const now = list[Math.min(spy, list.length - 1)];
  return (
    <section className="on-dark relative bg-ink py-20 text-white sm:py-28" onMouseMove={(e) => { if (pre.current) pre.current.style.transform = `translate(${e.clientX + 24}px, ${e.clientY - 128}px)`; }}>
      <div className="wrap">
        <h2 className="mb-8 text-sm font-semibold uppercase tracking-[.2em] text-white/65"><W k="byCategory" /></h2>
        <div aria-hidden className="sticky top-20 z-10 mb-6 lg:hidden">
          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl shadow-2xl shadow-black/50" style={{ background: now.bg }}>
            {list.map((c, i) => <Photo key={c.slug} src={c.img} alt="" fill sizes="100vw" className={`object-cover transition-all duration-700 ease-soft ${spy === i ? "scale-100 opacity-100" : i < spy ? "-translate-y-6 scale-110 opacity-0" : "translate-y-6 scale-110 opacity-0"}`} />)}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent" />
            <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4"><div key={now.slug} className="min-w-0 animate-[fadeUp_.45s_cubic-bezier(.16,1,.3,1)]"><p className="font-display text-4xl uppercase leading-none">{now.name}</p><p className="mt-1 text-xs text-white/85">{now.count} {t.styles(now.count)} · <W k="tapToShop" /></p></div><div className="flex shrink-0 gap-1">{list.length < 9 && list.map((c, i) => <span key={c.slug} className={`h-1.5 rounded-full transition-all duration-500 ${spy === i ? "w-5 bg-accent" : "w-1.5 bg-white/40"}`} />)}</div></div>
          </div>
        </div>
        <div className="border-t border-white/10">
          {list.map((c, i) => (
            <Link key={c.slug} href={`/c/${c.slug}`} ref={(el) => { rows.current[i] = el; }} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className="flex items-center justify-between gap-4 border-b border-white/10 py-5 active:opacity-70 lg:items-baseline">
              <span className={`min-w-0 break-words font-display text-[13vw] uppercase leading-none transition duration-500 lg:text-[clamp(4rem,8vw,9rem)] ${active === null || active === i ? "text-white" : "text-white/35"} ${active === i ? "translate-x-2 !text-accent lg:translate-x-4" : ""}`}><span data-go="shop/types">{c.name}</span></span>
              <span className={`shrink-0 text-sm transition ${active === i ? "text-white" : "text-white/65"}`}>{c.count} <span className="hidden sm:inline">{t.styles(c.count)}</span> ↗</span>
            </Link>
          ))}
        </div>
        {list.length > 3 && <div className="h-[24vh] lg:hidden" aria-hidden />}
      </div>
      {!mobile && <div ref={pre} aria-hidden className={`pointer-events-none fixed left-0 top-0 z-40 hidden h-64 w-80 lg:block`}><div className={`relative h-full w-full overflow-hidden rounded-2xl shadow-2xl transition-[opacity,transform] duration-300 ${hover === null ? "rotate-0 scale-[.6] opacity-0" : "-rotate-[4deg] scale-100 opacity-100"}`} style={{ background: list[hover ?? 0].bg }}>{list.map((c, i) => <Photo key={c.slug} src={c.img} alt="" fill sizes="320px" className={`object-cover transition-opacity duration-300 ${hover === i ? "opacity-100" : "opacity-0"}`} />)}</div></div>}
    </section>
  );
}
