"use client";
import { W } from "./W";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { placeOrder, quote, type Draft } from "@/lib/actions";
import { waLink } from "@/lib/format";
import { orderText } from "@/lib/order-text";
import type { Order, Quote, StoreLoc, Zone } from "@/lib/types";
import StreetMap, { locate, type Spot } from "./Map";
import Photo from "./Photo";
import { useShop } from "./Shop";

export default function Checkout({ zones, stores }: { zones: Zone[]; stores: StoreLoc[] }) {
  const { t, lines, drop, setQty, clear, price, settings, ready, lang, total } = useShop();
  const [f, setF] = useState({ name: "", phone: "", method: "delivery", zone: zones.length === 1 ? zones[0].id : "", store: stores.length === 1 ? stores[0].id : "", address: "", note: "" });
  const [pin, setPin] = useState<Spot | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [loc, setLoc] = useState("");
  const [promo, setPromo] = useState(""), [applied, setApplied] = useState("");
  const [q, setQ] = useState<Quote | null>(null);
  const [error, setError] = useState<{ code: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Order | null>(null);
  const seq = useRef(0);
  const errBox = useRef<HTMLParagraphElement>(null);

  // remember the shopper's name/phone/address on this phone; show the last order again if the page reloads
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("me") ?? "null"); if (s) setF((x) => ({ ...x, name: s.name ?? "", phone: s.phone ?? "", address: s.address ?? "" }));
      const o = JSON.parse(sessionStorage.getItem("placed") ?? "null"); if (o && !JSON.parse(localStorage.getItem("bag") ?? "[]").length) setDone(o);
    } catch { /* ignore */ }
  }, []);

  const draft = (): Draft => ({ lines: lines.map((l) => ({ id: l.id, qty: l.qty })), ...f, lat: f.method === "delivery" ? pin?.lat ?? null : null, lng: f.method === "delivery" ? pin?.lng ?? null : null, promo: applied, lang });
  const problem = (code: string, detail?: string) => {
    if (code === "gone" && detail) drop(detail);
    setError({ code, text: t.err[code] ?? t.err.failed });
    setTimeout(() => errBox.current?.scrollIntoView({ block: "center" }), 50);
  };
  const bagKey = lines.map((l) => `${l.id}:${l.qty}`).join();
  useEffect(() => {
    if (!ready || !lines.length || done) return;
    const n = ++seq.current;
    const id = setTimeout(async () => {
      const r = await quote(draft()).catch(() => null);
      if (n !== seq.current || !r) return;
      if (r.ok) { setQ(r.data); if (r.data.promo_error) { setApplied(""); problem(r.data.promo_error); } }
      else problem(r.error, r.detail);
    }, 250);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, bagKey, f.method, f.zone, applied, done]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return;
    setError(null);
    const miss = f.name.trim().length < 2 ? "need_name" : f.phone.replace(/\D/g, "").length < 9 ? "bad_phone" : f.method === "pickup" ? (!f.store ? "need_store" : "") : zones.length && !f.zone ? "need_zone" : !f.address.trim() && !pin ? "need_address" : "";
    if (miss) return problem(miss);
    setBusy(true);
    const r = await placeOrder(draft()).catch(() => ({ ok: false as const, error: "failed", detail: undefined }));
    setBusy(false);
    if (!r.ok) return problem(r.error, r.detail);
    try { localStorage.setItem("me", JSON.stringify({ name: f.name, phone: f.phone, address: f.address })); sessionStorage.setItem("placed", JSON.stringify(r.data)); localStorage.setItem("last-order", JSON.stringify({ number: r.data.number, phone: r.data.phone })); } catch { /* private mode */ }
    setDone(r.data); clear(); window.scrollTo({ top: 0 });
  };

  if (!ready) return <div className="h-96" />;
  if (done) return (
    <div className="mx-auto max-w-xl text-center">
      <p aria-hidden className="mx-auto grid h-20 w-20 animate-[pop_.6s] place-items-center rounded-full bg-accent text-4xl text-accent-ink">✓</p>
      <h1 className="h1 mt-6">{settings.whatsapp ? t.doneTitle : t.orderNo}</h1>
      <p className="mt-4 text-lg text-black/75">{settings.whatsapp ? t.doneHelp : t.doneNoWa}</p>
      <div className="my-8 rounded-3xl bg-white p-6"><p className="text-sm text-black/65"><W k="orderNo" /></p><p className="font-display text-6xl tracking-widest">{done.number}</p><p className="mt-2 text-xl font-semibold">{price(done.total)}</p><p className="mt-2 text-sm text-black/65"><W k="doneSaved" /></p></div>
      {settings.whatsapp && <a href={waLink(settings.whatsapp, orderText(done, settings))} target="_blank" rel="noreferrer" className="btn-wa w-full text-lg"><W k="sendWa" /></a>}
      <div className="mt-4 flex flex-wrap justify-center gap-3"><Link href={`/track?n=${done.number}`} className="btn-line"><W k="trackThis" /></Link><Link href="/c/all" onClick={() => sessionStorage.removeItem("placed")} className="btn-line"><W k="keepShopping" /></Link></div>
    </div>
  );
  if (!lines.length) return <div className="py-20 text-center"><h1 className="font-display text-6xl uppercase text-black/35"><W k="emptyBag" /></h1><p className="mt-3 text-black/65"><W k="emptyBagHelp" /></p><Link href="/c/all" className="btn-ink mt-8"><W k="shopNow" /></Link></div>;

  const up = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => { setF({ ...f, [k]: e.target.value }); if (error) setError(null); };
  const bad = (code: string) => (error?.code === code ? { "aria-invalid": true, "aria-describedby": "order-error" } : {});
  const tab = (on: boolean) => `min-h-[52px] rounded-2xl border-2 px-3 font-semibold ${on ? "border-ink bg-ink text-white" : "border-black/15 bg-white"}`;
  return (
    <form onSubmit={submit} noValidate className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-7">
        <h1 className="h1"><W k="orderTitle" /></h1>
        <div className="grid gap-5 sm:grid-cols-2">
          <label><span className="label"><W k="yourName" /></span><input {...bad("need_name")} value={f.name} onChange={up("name")} maxLength={60} autoComplete="name" placeholder={t.namePh} className="field" /></label>
          <label><span className="label"><W k="phone" /></span><input {...bad("bad_phone")} value={f.phone} onChange={up("phone")} maxLength={20} type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" className="field" /></label>
        </div>
        <fieldset><legend className="label"><W k="howGet" /></legend><div className="grid grid-cols-2 gap-3"><button type="button" aria-pressed={f.method === "delivery"} onClick={() => setF({ ...f, method: "delivery" })} className={tab(f.method === "delivery")}>🛵 <W k="deliver" /></button>{stores.length > 0 && <button type="button" aria-pressed={f.method === "pickup"} onClick={() => setF({ ...f, method: "pickup" })} className={tab(f.method === "pickup")}>🛍️ <W k="pickup" /></button>}</div></fieldset>
        {f.method === "delivery" ? (
          <div className="space-y-5">
            {zones.length > 0 && <label className="block"><span className="label"><W k="area" /></span><select {...bad("need_zone")} value={f.zone} onChange={up("zone")} className="field"><option value="">{t.choose}</option>{zones.map((z) => <option key={z.id} value={z.id}>{z.name}: {z.fee ? price(z.fee) : t.free}{z.eta ? ` (${z.eta})` : ""}</option>)}</select></label>}
            <label className="block"><span className="label"><W k="address" /></span><textarea {...bad("need_address")} value={f.address} onChange={up("address")} maxLength={300} rows={2} autoComplete="street-address" placeholder={t.addressPh} className="field" /></label>
            <div className="rounded-3xl bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="font-semibold">📍 {pin ? t.pinned : t.pinTitle}</p><p className="text-sm text-black/65"><W k="pinHelp" /></p></div>
                {pin && <button type="button" onClick={() => setPin(null)} className="min-h-11 text-sm font-semibold underline"><W k="clearPin" /></button>}</div>
              <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={async () => { setMapOpen(true); setLoc(t.locating); try { setPin(await locate()); setLoc(""); } catch { setLoc(t.noLocation); } }} className="btn-line !px-5 text-sm">⌖ <W k="useLocation" /></button>{!mapOpen && <button type="button" onClick={() => setMapOpen(true)} className="btn-line !px-5 text-sm">🗺️ <W k="pinTitle" /></button>}</div>
              {loc && <p role="status" className="mt-2 text-sm font-semibold">{loc}</p>}
              {mapOpen && <StreetMap pin={pin} onPin={(p) => { setPin(p); setLoc(""); }} center={stores[0]} className="mt-3 h-72" />}
            </div>
          </div>
        ) : stores.length > 1 && <label className="block"><span className="label"><W k="whichShop" /></span><select {...bad("need_store")} value={f.store} onChange={up("store")} className="field"><option value="">{t.choose}</option>{stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
        <label className="block"><span className="label"><W k="note" /> <span className="font-normal text-black/60">(<W k="optional" />)</span></span><input value={f.note} onChange={up("note")} maxLength={300} className="field" /></label>
      </div>
      <aside className="space-y-4 self-start rounded-3xl bg-white p-5 sm:p-7 lg:sticky lg:top-24">
        {lines.map((l) => <div key={l.id} className="flex items-center gap-3"><div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl" style={{ background: l.bg }}><Photo src={l.image} alt="" fill sizes="64px" className="object-cover" /></div><div className="min-w-0 flex-1"><p className="truncate font-semibold">{l.name}</p><p className="text-sm text-black/65">{[l.colour, l.size].filter(Boolean).join(" · ")}</p></div><div className="flex shrink-0 items-center text-sm"><button type="button" aria-label={`${t.less}: ${l.name}`} onClick={() => setQty(l.id, l.qty - 1)} className="h-11 w-8">−</button>{l.qty}<button type="button" aria-label={`${t.more}: ${l.name}`} disabled={l.qty >= l.max} onClick={() => setQty(l.id, l.qty + 1)} className="h-11 w-8 disabled:opacity-25">+</button></div></div>)}
        {settings.plan === "pro" && <div className="flex gap-2 border-t border-black/10 pt-4"><input aria-label={t.promo} placeholder={t.promo} value={promo} maxLength={16} onChange={(e) => setPromo(e.target.value.toUpperCase())} className="field !py-2.5" /><button type="button" onClick={() => { setError(null); setApplied(promo.trim()); }} className="btn-line !px-5 text-sm"><W k="apply" /></button></div>}
        <dl aria-live="polite" className="space-y-2 border-t border-black/10 pt-4">
          <div className="flex justify-between"><dt><W k="subtotal" /></dt><dd>{price(q?.subtotal ?? total)}</dd></div>
          {!!q?.discount && <div className="flex justify-between text-accent-deep"><dt><W k="discount" /> ({q.promo})</dt><dd>-{price(q.discount)}</dd></div>}
          {f.method === "delivery" && <div className="flex justify-between"><dt><W k="delivery" /></dt><dd>{zones.length && !f.zone ? "–" : q ? (q.fee ? price(q.fee) : t.free) : "…"}</dd></div>}
          <div className="flex justify-between text-xl font-semibold"><dt><W k="total" /></dt><dd>{price(q?.total ?? total)}</dd></div>
        </dl>
        {error && <p ref={errBox} id="order-error" role="alert" className="rounded-2xl bg-danger px-4 py-3 font-semibold text-white">{error.text}</p>}
        <button disabled={busy} className="btn-accent w-full text-lg">{busy ? t.placing : t.place}</button>
        <p className="text-center text-sm text-black/65"><W k="noPay" /> <Link href="/help/privacy" className="underline"><W k="privacyNote" /></Link></p>
      </aside>
    </form>
  );
}
