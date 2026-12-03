"use client";
import { W } from "./W";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { comingSoon, inStock, off, waLink } from "@/lib/format";
import type { Product } from "@/lib/types";
import Photo from "./Photo";
import { Heart } from "./ProductCard";
import Sheet from "./Sheet";
import { buzz, useShop } from "./Shop";
import Subscribe from "./Subscribe";

const SIZES: [number, number][] = [[30, 18.5], [31, 19], [32, 20], [33, 20.5], [34, 21.5], [35, 22], [36, 22.5], [37, 23.5], [38, 24], [39, 24.5], [40, 25.5], [41, 26], [42, 26.5], [43, 27.5], [44, 28], [45, 28.5], [46, 29.5], [47, 30]];
export function SizeTable() {
  return <table className="w-full max-w-md border-collapse text-left"><thead><tr className="border-b-2 border-ink"><th className="py-2"><W k="eu" /></th><th><W k="cm" /></th></tr></thead><tbody>{SIZES.map(([a, b]) => <tr key={a} className="border-b border-black/10"><td className="py-2 font-semibold">{a}</td><td>{b}</td></tr>)}</tbody></table>;
}

export default function ProductView({ p, start, crumb }: { p: Product; start: number; crumb: { href: string; label: string }[] }) {
  const { t, price, add, settings } = useShop();
  const [ci, setCi] = useState(Math.min(Math.max(0, start), p.colours.length - 1));
  const [vid, setVid] = useState<string | null>(null);
  const [img, setImg] = useState(0);
  const [guide, setGuide] = useState(false);
  const [waitFor, setWaitFor] = useState<string | null>(null);
  const [nudge, setNudge] = useState(false);
  const [copied, setCopied] = useState(false);
  const [bar, setBar] = useState(false);
  const strip = useRef<HTMLDivElement>(null), cta = useRef<HTMLDivElement>(null), sizeBox = useRef<HTMLDivElement>(null);
  const c = p.colours[ci];
  const v = c.variants.find((x) => x.id === vid && x.stock > 0);
  const sale = off(p), soon = comingSoon(p);
  useEffect(() => { const el = cta.current; if (!el) return; const io = new IntersectionObserver(([e]) => setBar(!e.isIntersecting && e.boundingClientRect.top < 0 || !e.isIntersecting), { threshold: 0.2 }); io.observe(el); return () => io.disconnect(); }, []);
  const colour = (n: number) => { const size = v?.size; setCi(n); setImg(0); setWaitFor(null); strip.current?.scrollTo({ left: 0 }); setVid(p.colours[n].variants.find((x) => x.size === size && x.stock)?.id ?? null); window.history.replaceState(null, "", n ? `?c=${n}` : window.location.pathname); buzz(10); };
  const buy = () => { if (v) return add(p, c, v); setNudge(true); setTimeout(() => setNudge(false), 900); sizeBox.current?.scrollIntoView({ block: "center" }); };
  const share = async () => { const url = window.location.href; try { if (navigator.share) return await navigator.share({ title: p.name, url }); await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* cancelled */ } };
  const avg = p.reviews.length ? p.reviews.reduce((a, r) => a + r.rating, 0) / p.reviews.length : 0;
  const facts = ([[t.upper, p.upper], [t.sole, p.sole], [t.lining, p.lining], [t.care, p.care]] as const).filter(([, x]) => x);
  const label = v ? `${t.addToBag} · ${v.size}` : t.selectSize;
  return (
    <>
      <div className="wrap grid gap-8 py-6 lg:grid-cols-[1.25fr_1fr] lg:gap-14 lg:py-10">
        <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="relative">
            <div key={c.id} ref={strip} onScroll={(e) => setImg(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="no-bar -mx-5 flex animate-[fadeIn_.45s] snap-x snap-mandatory overflow-x-auto sm:mx-0 sm:rounded-3xl" tabIndex={0} aria-label={p.name}>
              {(c.images.length ? c.images : ["/shoes/campaign.jpg"]).map((src, i) => <div key={src + i} className="relative aspect-square w-full shrink-0 snap-center" style={{ background: c.bg }}><Photo src={src} alt={`${p.name} ${c.name} ${i + 1}`} fill priority={i === 0} sizes="(min-width:1024px) 55vw, 100vw" className="object-cover" /></div>)}
            </div>
            {c.images.length > 1 && <span className="pointer-events-none absolute bottom-4 right-2 rounded-full bg-black/60 px-3 py-1 text-sm font-semibold text-white sm:right-4">{img + 1} / {c.images.length}</span>}
            <Heart id={p.id} className="absolute right-0 top-3 sm:right-4 sm:top-4" />
          </div>
          {c.images.length > 1 && <div className="no-bar mt-3 flex gap-2 overflow-x-auto p-1">{c.images.map((src, i) => <button key={src + i} onClick={() => strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: "smooth" })} aria-label={`${i + 1}`} aria-pressed={i === img} className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl ${i === img ? "ring-2 ring-ink" : "opacity-70"}`} style={{ background: c.bg }}><Photo src={src} alt="" fill sizes="80px" className="object-cover" /></button>)}</div>}
        </div>
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="flex flex-wrap gap-2 text-sm text-black/65">{crumb.map((b, i) => <span key={b.href} className="flex gap-2">{i > 0 && <span aria-hidden>›</span>}<Link href={b.href} className="hover:underline">{b.label}</Link></span>)}</nav>
          <h1 className="mt-3 break-words font-display text-5xl uppercase leading-[.95] sm:text-7xl" data-go={`edit/${p.id}`}>{p.name}</h1>
          <div className="mt-3 flex flex-wrap items-baseline gap-3"><p className={`text-2xl font-semibold ${sale ? "text-accent-deep" : ""}`}>{price(p.price)}</p>{sale > 0 && <><p className="text-lg text-black/55 line-through">{price(p.was!)}</p><span className="rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-ink">-{sale}%</span></>}{avg > 0 && <a href="#reviews" className="text-sm font-semibold underline underline-offset-4">★ {avg.toFixed(1)} ({p.reviews.length})</a>}</div>
          {(p.colours.length > 1 || c.name) && <p className="mt-6 text-sm"><b><W k="colour" />:</b> {c.name}</p>}
          {p.colours.length > 1 && <div className="mt-2 flex flex-wrap gap-2">{p.colours.map((x, n) => <button key={x.id} onClick={() => colour(n)} aria-pressed={n === ci} aria-label={`${t.colour}: ${x.name || n + 1}`} className={`relative h-20 w-20 overflow-hidden rounded-2xl ${n === ci ? "ring-2 ring-ink ring-offset-2 ring-offset-cream" : ""}`} style={{ background: x.bg }}>{x.images[0] && <Photo src={x.images[0]} alt="" fill sizes="80px" className={`object-cover ${inStock(x) ? "" : "opacity-40"}`} />}</button>)}</div>}
          {soon ? <div className="mt-8 rounded-3xl bg-white p-6"><p className="font-display text-3xl uppercase"><W k="soon" /></p><p className="mb-4 mt-1 text-black/70" suppressHydrationWarning>{new Date(p.drop_at!).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Dar_es_Salaam" })}</p><Subscribe kind="drop" /></div> : (
            <>
              <div ref={sizeBox} className={`mt-7 rounded-3xl transition ${nudge ? "animate-[wiggle_.5s]" : ""}`}>
                <div className="mb-3 flex items-center justify-between"><p className={`font-semibold ${nudge ? "text-danger" : ""}`}><W k="chooseSize" /></p><button onClick={() => setGuide(true)} className="min-h-11 text-sm font-semibold underline underline-offset-4"><W k="sizeGuide" /></button></div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">{c.variants.map((x) => <button key={x.id} aria-pressed={vid === x.id} aria-label={x.stock ? `${x.size}` : `${x.size}, ${t.soldOut}. ${t.tellMe}`} onClick={() => { if (x.stock) { setVid(x.id); setWaitFor(null); } else setWaitFor(x.id); buzz(10); }} className={`relative h-14 overflow-hidden rounded-2xl border text-lg font-semibold transition active:scale-95 ${vid === x.id ? "border-ink bg-ink text-white" : waitFor === x.id ? "border-ink bg-transparent text-black/60" : x.stock ? "border-black/25 bg-white" : "border-dashed border-black/30 text-black/50 line-through"}`}>{x.size}</button>)}</div>
                {v && v.stock <= 3 && <p className="mt-3 text-sm font-semibold text-accent-deep">{t.lastFew(v.stock)}</p>}
                {waitFor && <div key={waitFor} className="mt-4 rounded-2xl bg-white p-5"><p className="font-semibold"><W k="tellMe" /> · {c.variants.find((x) => x.id === waitFor)?.size}</p><p className="mb-3 text-sm text-black/65"><W k="tellMeHelp" /></p><Subscribe kind="restock" variant={waitFor} /></div>}
              </div>
              <div ref={cta} className="mt-6 space-y-3">
                {inStock(c) ? <button onClick={buy} className="btn-ink w-full text-lg">{label}</button> : <p className="rounded-full bg-black/10 py-4 text-center font-semibold"><W k="soldOut" /></p>}
                <div className="grid grid-cols-2 gap-3">{settings.whatsapp && <a href={waLink(settings.whatsapp, `${p.name} ${c.name}`)} target="_blank" rel="noreferrer" className="btn-line !px-3 text-sm"><W k="askWa" /></a>}<button onClick={share} className="btn-line !px-3 text-sm">{copied ? t.copied : t.share}</button></div>
              </div>
            </>
          )}
          <ul className="mt-7 space-y-2 border-y border-black/10 py-5 text-sm">
            <li>🚚 {settings.free_delivery_over ? t.promiseDelivery(price(settings.free_delivery_over)) : t.promiseDeliveryPlain}</li>
            {settings.return_days > 0 && <li>↩️ {t.promiseReturn(settings.return_days)}</li>}
            {settings.guarantee && <li>✓ {settings.guarantee}</li>}
            <li>📍 <Link href="/stores" className="underline underline-offset-4"><W k="pickup" /></Link></li>
          </ul>
          {p.description && <details open className="border-b border-black/10 py-4"><summary className="min-h-11 cursor-pointer content-center text-lg font-semibold"><W k="description" /></summary><p className="whitespace-pre-line break-words pb-3 leading-relaxed text-black/75">{p.description}</p></details>}
          {facts.length > 0 && <details className="border-b border-black/10 py-4"><summary className="min-h-11 cursor-pointer content-center text-lg font-semibold"><W k="details" /></summary><dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 pb-3">{facts.map(([k, x]) => <div key={k} className="contents"><dt className="text-black/65">{k}</dt><dd className="break-words">{x}</dd></div>)}</dl></details>}
          {p.reviews.length > 0 && <section id="reviews" className="scroll-mt-24 py-6"><h2 className="font-display text-4xl uppercase">{avg.toFixed(1)}<span className="text-accent-deep">★</span></h2><div className="mt-4 space-y-4">{p.reviews.slice(0, 20).map((r, i) => <figure key={i} className="rounded-2xl bg-white p-5"><p className="text-accent-deep" aria-label={`${r.rating} ${t.stars}`}>{"★".repeat(r.rating)}</p><blockquote className="mt-2 break-words">{r.body}</blockquote><figcaption className="mt-2 text-sm text-black/65">{r.name}</figcaption></figure>)}</div></section>}
        </div>
      </div>
      {!soon && inStock(c) && <div className={`on-dark fixed inset-x-0 bottom-0 z-40 bg-ink text-white transition duration-300 ${bar ? "" : "pointer-events-none invisible translate-y-full"}`}><div className="wrap flex items-center justify-between gap-4 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))]"><div className="min-w-0"><p className="truncate text-sm">{p.name}</p><p className="font-semibold">{price(p.price)}</p></div><button onClick={buy} className="btn shrink-0 bg-white !px-6 text-ink">{label}</button></div></div>}
      <Sheet open={guide} onClose={() => setGuide(false)} label={t.sizeGuide}><div className="flex items-center justify-between border-b border-black/10 p-5"><p className="font-display text-3xl uppercase"><W k="sizeGuide" /></p><button onClick={() => setGuide(false)} aria-label={t.close} className="grid h-11 w-11 place-items-center text-2xl">✕</button></div><div className="overflow-y-auto p-5"><SizeTable /></div></Sheet>
    </>
  );
}
