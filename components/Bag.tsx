"use client";
import { W } from "./W";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Photo from "./Photo";
import Sheet from "./Sheet";
import { buzz, useShop } from "./Shop";

export default function Bag() {
  const { t, lines, setQty, open, setOpen, total, price, settings, count } = useShop();
  const left = settings.free_delivery_over - total;
  return (
    <>
      <Sheet open={open} onClose={() => setOpen(false)} label={t.bag}>
        <div className="flex items-center justify-between border-b border-black/10 p-5 sm:p-6"><p className="font-display text-3xl uppercase"><W k="bag" /> <span className="text-black/50">({count})</span></p><button onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center text-2xl" aria-label={t.close}>✕</button></div>
        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 sm:p-6">
          {!lines.length && <div className="py-14 text-center"><p className="font-display text-5xl uppercase text-black/25"><W k="emptyBag" /></p><p className="mt-3 text-black/60"><W k="emptyBagHelp" /></p><Link href="/c/all" onClick={() => setOpen(false)} className="btn-ink mt-6"><W k="shopNow" /></Link></div>}
          {lines.map((l) => (
            <div key={l.id} className="flex animate-[fadeUp_.4s_both] gap-4 rounded-2xl bg-white p-3">
              <Link href={`/p/${l.slug}`} onClick={() => setOpen(false)} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl" style={{ background: l.bg }}><Photo src={l.image} alt={l.name} fill sizes="96px" className="object-cover" /></Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="truncate font-semibold leading-tight">{l.name}</p><p className="text-sm text-black/60">{[l.colour, `${t.size} ${l.size}`].filter(Boolean).join(" · ")}</p>
                <div className="mt-auto flex items-center justify-between gap-2">
                  <div className="flex items-center rounded-full border border-black/20"><button onClick={() => { setQty(l.id, l.qty - 1); buzz(); }} className="h-11 w-10" aria-label={`${t.less}: ${l.name}`}>−</button><span className="w-6 text-center text-sm">{l.qty}</span><button disabled={l.qty >= l.max} onClick={() => { setQty(l.id, l.qty + 1); buzz(); }} className="h-11 w-10 disabled:opacity-25" aria-label={`${t.more}: ${l.name}`}>+</button></div>
                  <p className="text-right font-semibold">{price(l.price * l.qty)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        {!!lines.length && (
          <div className="space-y-3 border-t border-black/10 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
            {settings.free_delivery_over > 0 && (
              <div><p className="text-sm font-semibold">{left > 0 ? t.toFree(price(left)) : `✓ ${t.delivery}: ${t.free}`}</p><div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/10"><div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${Math.min(100, (total / settings.free_delivery_over) * 100)}%` }} /></div></div>
            )}
            <div className="flex justify-between text-sm text-black/65"><span><W k="delivery" /></span><span>{left <= 0 && settings.free_delivery_over ? t.free : t.atCheckout}</span></div>
            <div className="flex justify-between text-xl font-semibold"><span><W k="subtotal" /></span><span>{price(total)}</span></div>
            <Link href="/checkout" onClick={() => setOpen(false)} className="btn-ink w-full"><W k="checkout" /> →</Link>
          </div>
        )}
      </Sheet>
      <SizePick />
      <BagBar />
    </>
  );
}

/** Phones: pick a size without leaving the list. */
function SizePick() {
  const { t, pick, setPick, add, price } = useShop();
  return (
    <Sheet open={!!pick} onClose={() => setPick(null)} label={t.selectSize} side="bottom">
      {pick && (
        <div className="overflow-y-auto p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-4"><div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl" style={{ background: pick.c.bg }}><Photo src={pick.c.images[0] ?? ""} alt="" fill sizes="80px" className="object-cover" /></div><div className="min-w-0 flex-1"><p className="font-semibold">{pick.p.name}</p><p className="text-black/60">{[pick.c.name, price(pick.p.price)].filter(Boolean).join(" · ")}</p></div><button onClick={() => setPick(null)} aria-label={t.close} className="grid h-11 w-11 place-items-center self-start text-xl">✕</button></div>
          <p className="mb-3 mt-5 text-sm font-semibold"><W k="chooseSize" /></p>
          <div className="grid grid-cols-4 gap-2">{pick.c.variants.map((v, i) => <button key={v.id} disabled={!v.stock} onClick={() => { add(pick.p, pick.c, v); setPick(null); }} style={{ animationDelay: `${i * 30}ms` }} className="h-14 animate-[fadeUp_.35s_backwards] rounded-2xl border border-black/25 bg-white text-lg font-semibold transition active:scale-90 enabled:hover:bg-ink enabled:hover:text-white disabled:border-black/10 disabled:bg-transparent disabled:text-black/45 disabled:line-through">{v.size}</button>)}</div>
          <Link href={`/p/${pick.p.slug}`} onClick={() => setPick(null)} className="mt-5 block text-center font-semibold underline underline-offset-4"><W k="details" /></Link>
        </div>
      )}
    </Sheet>
  );
}

function BagBar() {
  const { count, total, price, setOpen, toast, bump, ready } = useShop();
  const path = usePathname();
  const [show, setShow] = useState(false);
  useEffect(() => { const f = () => setShow(window.scrollY > window.innerHeight * 0.6); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, [path]);
  const hide = /^\/(checkout|p\/|track)/.test(path);
  return (
    <>
      <div role="status" className={`on-dark fixed inset-x-4 top-4 z-[80] flex items-center gap-3 rounded-2xl bg-ink p-3 pr-4 text-white shadow-2xl transition-all duration-500 ease-soft sm:left-auto sm:right-6 sm:w-96 ${toast ? "translate-y-0 opacity-100" : "pointer-events-none invisible -translate-y-24 opacity-0"}`}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-lg text-accent-ink">✓</span>
        <div className="min-w-0 flex-1"><p className="text-xs text-white/70"><W k="added" /></p><p className="truncate text-sm font-semibold">{toast}</p></div>
        <button onClick={() => setOpen(true)} className="min-h-11 text-sm font-semibold underline underline-offset-4"><W k="view" /></button>
      </div>
      {ready && count > 0 && !hide && (
        <button onClick={() => setOpen(true)} className={`fixed bottom-5 left-4 right-4 z-40 flex items-center justify-between rounded-full bg-accent px-6 py-4 font-semibold text-accent-ink shadow-2xl transition-all duration-500 ease-soft active:scale-[.98] sm:hidden ${show ? "translate-y-0 opacity-100" : "pointer-events-none invisible translate-y-24 opacity-0"}`}>
          <span className="flex items-center gap-3"><span key={bump} className="grid h-7 min-w-7 animate-[pop_.45s] place-items-center rounded-full bg-accent-ink px-1.5 text-sm text-accent">{count}</span><W k="viewBag" /></span><span>{price(total)}</span>
        </button>
      )}
    </>
  );
}
