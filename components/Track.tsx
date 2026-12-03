"use client";
import { W } from "./W";
import { useEffect, useState } from "react";
import { addReview, trackOrder } from "@/lib/actions";
import { directions, waLink } from "@/lib/format";
import type { Order } from "@/lib/types";
import Photo from "./Photo";
import { useShop } from "./Shop";

const STEP = { new: 0, confirmed: 1, sent: 2, delivered: 3, cancelled: -1 } as const;
export default function Track({ number }: { number: string }) {
  const { t, price, settings } = useShop();
  const [n, setN] = useState(number), [phone, setPhone] = useState("");
  const [o, setO] = useState<Order | null>(null);
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const look = async (num: string, ph: string) => {
    setBusy(true); setError("");
    const r = await trackOrder(num, ph).catch(() => ({ ok: false as const, error: "failed" }));
    setBusy(false);
    if (r.ok && r.data) setO(r.data); else setError(r.ok ? t.notFound : t.err[r.error] ?? t.err.failed);
  };
  useEffect(() => {
    try { const l = JSON.parse(localStorage.getItem("last-order") ?? "null"); if (l && (!number || l.number === number)) { setN(l.number); setPhone(l.phone); if (number) look(l.number, l.phone); } } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const steps = o?.method === "pickup" ? t.stepsPickup : t.steps;
  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); look(n, phone); }} className="grid max-w-3xl gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label><span className="label"><W k="orderNo" /></span><input required value={n} onChange={(e) => setN(e.target.value.toUpperCase())} maxLength={10} autoCapitalize="characters" autoComplete="off" className="field" /></label>
        <label><span className="label"><W k="phone" /></span><input required value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" maxLength={20} autoComplete="tel" className="field" /></label>
        <button disabled={busy} className="btn-ink">{busy ? "…" : t.find}</button>
      </form>
      {error && <p role="alert" className="mt-4 font-semibold text-danger">{error}</p>}
      {o && (
        <div className="mt-10 max-w-3xl rounded-3xl bg-white p-6 sm:p-8">
          <div className="flex flex-wrap justify-between gap-3"><p className="font-display text-4xl tracking-widest">{o.number}</p><p className="text-sm text-black/65"><W k="orderedOn" /> {new Date(o.created_at).toLocaleDateString("en-GB", { timeZone: "Africa/Dar_es_Salaam" })}</p></div>
          {o.status === "cancelled" ? <p className="mt-6 text-xl font-semibold text-danger"><W k="cancelled" /></p> : (
            <ol className="mt-6 grid grid-cols-4 gap-1.5">{steps.map((s, i) => <li key={s} aria-current={i === STEP[o.status] ? "step" : undefined} className={i <= STEP[o.status] ? "font-semibold" : "text-black/55"}><span className={`mb-2 block h-2 rounded-full ${i <= STEP[o.status] ? "bg-accent" : "bg-black/10"}`} /><span className="text-xs sm:text-sm">{s}</span></li>)}</ol>
          )}
          <ul className="mt-8 space-y-4">{o.items.map((i) => <li key={i.id}><div className="flex items-center gap-4"><div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-black/5">{i.image && <Photo src={i.image} alt="" fill sizes="64px" className="object-cover" />}</div><div className="min-w-0 flex-1"><p className="font-semibold">{i.name}</p><p className="text-sm text-black/65">{[i.colour, i.size, `× ${i.qty}`].filter(Boolean).join(" · ")}</p></div><p>{price(i.price * i.qty)}</p></div>{o.status === "delivered" && settings.plan === "pro" && i.product_id && <Rate o={o} product={i.product_id} />}</li>)}</ul>
          <p className="mt-6 flex justify-between border-t border-black/10 pt-4 text-xl font-semibold"><span><W k="total" /></span><span>{price(o.total)}</span></p>
          {o.store && <p className="mt-3 text-black/70"><W k="collectAt" />: {o.store.name}. <a href={directions(o.store)} target="_blank" rel="noreferrer" className="underline"><W k="directions" /></a></p>}
          {settings.whatsapp && <a href={waLink(settings.whatsapp, `${t.orderNo} ${o.number}`)} target="_blank" rel="noreferrer" className="btn-wa mt-6"><W k="askWa" /></a>}
        </div>
      )}
    </>
  );
}

function Rate({ o, product }: { o: Order; product: string }) {
  const { t } = useShop();
  const [open, setOpen] = useState(false), [rating, setRating] = useState(5), [body, setBody] = useState(""), [msg, setMsg] = useState("");
  if (msg === "ok") return <p role="status" className="mt-2 font-semibold"><W k="reviewThanks" /></p>;
  if (!open) return <button onClick={() => setOpen(true)} className="mt-1 min-h-11 text-sm font-semibold underline underline-offset-4"><W k="rateIt" /></button>;
  return (
    <form onSubmit={async (e) => { e.preventDefault(); const r = await addReview({ number: o.number, phone: o.phone, product, rating, body }).catch(() => ({ ok: false as const, error: "failed" })); setMsg(r.ok ? "ok" : t.err[r.error] ?? t.err.failed); }} className="mt-3 space-y-3">
      <div role="radiogroup" aria-label={t.rateIt} className="flex">{[1, 2, 3, 4, 5].map((s) => <button key={s} type="button" role="radio" aria-checked={rating === s} aria-label={`${s} ${t.stars}`} onClick={() => setRating(s)} className={`h-11 w-11 text-3xl ${s <= rating ? "text-accent-deep" : "text-black/25"}`}>★</button>)}</div>
      <textarea required minLength={3} maxLength={500} value={body} onChange={(e) => setBody(e.target.value)} aria-label={t.yourReview} placeholder={t.reviewPh} className="field" rows={2} />
      <button className="btn-ink"><W k="sendReview" /></button>{msg && <p role="alert" className="font-semibold text-danger">{msg}</p>}
    </form>
  );
}
