"use client";
import { W } from "./W";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cover, inStock, isDark } from "@/lib/format";
import type { Card } from "@/lib/types";
import Photo from "./Photo";
import { buzz, useShop } from "./Shop";

const ROTATE = 6500;
export default function Hero({ p }: { p: Card }) {
  const { t, settings, price, add } = useShop();
  const cols = p.colours.filter((c) => c.images.length);
  // one colour only: the hero moves through that shoe's photos instead, so it is never still
  const slides = cols.length > 1 ? cols.map((c) => ({ c, src: cover(c) })) : cols[0].images.slice(0, 5).map((src) => ({ c: cols[0], src }));
  const N = slides.length, many = cols.length > 1;
  const [idx, setIdx] = useState(0);
  const [vid, setVid] = useState<string | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState(0);
  const [paused, setPaused] = useState(false);
  const [spin, setSpin] = useState(0);
  const [still, setStill] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const at = Math.min(idx, N - 1);
  const c = slides[at].c;
  const light = isDark(c.bg); // light text on dark backdrops
  const go = useCallback((d: number) => { setIdx((i) => (i + d + N) % N); buzz(15); }, [N]);
  useEffect(() => { const m = window.matchMedia("(prefers-reduced-motion: reduce)"); setStill(m.matches); }, []);
  useEffect(() => { if (paused || still || N < 2) return; const id = setTimeout(() => setIdx((i) => (i + 1) % N), ROTATE); return () => clearTimeout(id); }, [idx, paused, still, N]);
  // tilting the phone moves the shoe (Android; iPhones would need a permission pop-up, so they are left alone)
  useEffect(() => {
    if (still || !window.matchMedia("(hover: none)").matches) return;
    const f = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null || window.scrollY > window.innerHeight) return;
      const r = (n: number) => Math.round(Math.max(-0.5, Math.min(0.5, n)) * 50) / 50, x = r(e.gamma / 50), y = r((e.beta - 45) / 70);
      setTilt((o) => (o.x === x && o.y === y ? o : { x, y }));
    };
    window.addEventListener("deviceorientation", f);
    return () => window.removeEventListener("deviceorientation", f);
  }, [still]);
  const v = c.variants.find((x) => x.id === vid && x.stock) ?? c.variants.find((x) => x.stock && c.variants.find((y) => y.id === vid)?.size === x.size) ?? null;
  const big = settings.hero_word || settings.name;
  return (
    <section aria-label={p.name} onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      onMouseMove={(e) => { if (still || !window.matchMedia("(hover: hover)").matches) return; const r = e.currentTarget.getBoundingClientRect(); setTilt({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 }); }}
      onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; setPaused(true); }}
      onTouchMove={(e) => { const s = touch.current; if (!s) return; const dx = e.touches[0].clientX - s.x; if (Math.abs(dx) > Math.abs(e.touches[0].clientY - s.y)) setDrag(dx); }}
      onTouchEnd={() => { if (Math.abs(drag) > 60 && N > 1) go(drag < 0 ? 1 : -1); setDrag(0); touch.current = null; setPaused(false); }}
      onTouchCancel={() => { setDrag(0); touch.current = null; setPaused(false); }}
      className={`relative flex min-h-[calc(100svh-36px)] touch-pan-y flex-col overflow-hidden pt-24 transition-colors duration-700 ${light ? "on-dark text-white" : "text-ink"}`} style={{ background: c.bg }}>
      {N > 1 && <div aria-hidden className="absolute inset-x-5 top-[4.9rem] z-20 flex gap-1.5 sm:hidden">{slides.map((x, i) => <div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-current/20" style={{ background: light ? "#ffffff40" : "#0d0d0d26" }}><div key={i === idx ? `${idx}-${paused}` : i} className="h-full rounded-full bg-current" style={{ width: i < idx ? "100%" : i > idx ? "0%" : undefined, animation: i === idx ? `fill ${ROTATE}ms linear forwards` : undefined, animationPlayState: paused ? "paused" : "running" }} /></div>)}</div>}
      <p aria-hidden data-edit="hero_word" className={`pointer-events-none absolute inset-x-0 top-[40%] z-10 -translate-y-1/2 select-none whitespace-nowrap transition-[color] duration-700 text-center font-display uppercase leading-none tracking-tight ${light ? "text-white/35 mix-blend-overlay" : "text-black/[.09] mix-blend-multiply"}`} style={{ fontSize: `${Math.min(30, 165 / big.length)}vw`, translate: `${tilt.x * -50 - drag * 0.25}px 0` }}>{big}</p>
      <button onClick={() => { setSpin((s) => s + 1); buzz(); }} aria-label={t.spin} className="relative mx-auto my-auto block h-[min(34svh,72vw)] w-full sm:h-[min(48svh,62vw)] sm:w-[min(1100px,96vw)]"
        style={{ transform: `translate(${tilt.x * 30 + drag * 0.6}px, ${tilt.y * 20}px) rotate(${tilt.x * 4 + drag / 25}deg)`, transition: drag ? "none" : "transform .45s cubic-bezier(.16,1,.3,1)" }}>
        <span key={spin} className={`absolute inset-0 block ${spin ? "animate-[hop_.8s_cubic-bezier(.16,1,.3,1)]" : ""}`}>
          {slides.map((x, i) => <Photo key={i} src={x.src} alt={i === idx ? `${p.name} ${x.c.name}` : ""} fill priority={i === 0} sizes="(min-width:1100px) 1100px, 100vw" className={`object-contain transition-all duration-700 ease-soft ${i === idx ? "opacity-100" : i < idx ? "-translate-x-[30%] -rotate-12 opacity-0" : "translate-x-[30%] rotate-12 opacity-0"}`} style={{ animation: i === idx ? "floaty 5s ease-in-out infinite" : undefined }} />)}
        </span>
      </button>
      {many && <p className="pointer-events-none -mt-3 text-center text-[11px] font-semibold uppercase tracking-[.2em] opacity-75 sm:hidden"><W k="swipe" /></p>}
      <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} className="wrap relative z-20 grid grid-cols-[minmax(0,1fr)] gap-4 pb-6 pt-3 sm:gap-6 sm:pb-8 lg:grid-cols-[1fr_auto_1fr] lg:items-end">
        <div key={c.id} className="flex min-w-0 items-end justify-between gap-4 lg:block">
          <div className="min-w-0 animate-[fadeUp_.7s_cubic-bezier(.16,1,.3,1)]"><p className="text-xs font-semibold uppercase tracking-[.2em] opacity-85 sm:text-sm">{p.is_new && <><span data-edit="newDrops">{t.newDrops}</span>{c.name && " · "}</>}{c.name}</p><h1 className="mt-1 break-words font-display text-4xl uppercase leading-[.92] sm:mt-2 sm:text-6xl xl:text-7xl"><Link href={`/p/${p.slug}`}>{p.name}</Link></h1></div>
          <p className="shrink-0 animate-[fadeUp_.7s_.1s_both] text-lg font-semibold sm:text-2xl lg:mt-3">{price(p.price)}</p>
        </div>
        {many && <div className="flex items-center justify-between gap-3 lg:flex-col"><div className="flex flex-wrap gap-2">{cols.map((x, i) => <button key={x.id} onClick={() => { setIdx(i); buzz(15); }} aria-label={`${t.colour}: ${x.name || i + 1}`} aria-pressed={i === idx} className={`h-11 w-11 rounded-full border-2 p-0.5 transition duration-300 active:scale-90 ${i === idx ? "scale-110 border-current" : "border-transparent hover:scale-105"}`}><span className="block h-full w-full rounded-full border-2" style={{ background: x.hex, borderColor: light ? "#ffffff88" : "#0d0d0d33" }} /></button>)}</div><p aria-hidden className="text-xs tabular-nums opacity-80">{String(at + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}</p></div>}
        <div className="min-w-0 lg:col-start-3 lg:w-full lg:max-w-md lg:justify-self-end">
          {inStock(c) ? (
            <>
              <div className="no-bar -mx-5 mb-3 flex gap-1.5 overflow-x-auto px-5 py-1 sm:mx-0 sm:flex-wrap sm:px-0">{c.variants.map((x) => <button key={x.id} disabled={!x.stock} aria-pressed={v?.id === x.id} onClick={() => { setVid(x.id); buzz(10); }} className={`h-11 w-12 shrink-0 rounded-xl border text-sm font-semibold transition active:scale-90 disabled:line-through disabled:opacity-40 ${v?.id === x.id ? (light ? "border-white bg-white text-ink" : "border-ink bg-ink text-white") : light ? "border-white/60" : "border-ink/50"}`}>{x.size}</button>)}</div>
              <button disabled={!v} onClick={() => v && add(p, c, v)} className={`group flex min-h-[56px] w-full items-center justify-between gap-6 rounded-full px-7 font-semibold transition hover:scale-[1.02] active:scale-[.97] ${light ? "bg-white text-ink" : "bg-ink text-white"}`}>{v ? `${t.addToBag} · ${v.size}` : t.selectSize}<span className="transition group-hover:translate-x-1">{v ? "→" : "↑"}</span></button>
            </>
          ) : <Link href={`/p/${p.slug}`} className={`flex min-h-[56px] w-full items-center justify-between rounded-full px-7 font-semibold ${light ? "bg-white text-ink" : "bg-ink text-white"}`}><W k="soldOut" /> · <W k="details" /><span>→</span></Link>}
        </div>
      </div>
    </section>
  );
}
