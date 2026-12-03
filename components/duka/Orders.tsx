"use client";
import Icon from "./Icon";
import { useState } from "react";
import { setOrder, setPaid } from "@/lib/duka-actions";
import { mapPin, money, waLink } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";
import { Ask, big, black, box, orange, useDuka, type L } from "./ui";

export const statusName = (l: L, s: OrderStatus, pickup?: boolean) => ({ new: l("Mpya", "New"), confirmed: l("Imethibitishwa", "Confirmed"), sent: pickup ? l("Iko tayari", "Ready") : l("Imetumwa", "Sent"), delivered: pickup ? l("Imechukuliwa", "Collected") : l("Imefika", "Delivered"), cancelled: l("Imeghairiwa", "Cancelled") })[s];
const reply = (o: Order, shop: string) => {
  const sw = o.lang === "sw", hi = `${sw ? "Habari" : "Hello"} ${o.name.split(" ")[0]}, ${shop}. ${sw ? "Oda" : "Order"} ${o.number}: `;
  const pick = o.method === "pickup";
  return hi + { new: sw ? "tumeipokea. Tunaithibitisha sasa." : "we have received it and are confirming now.", confirmed: sw ? "tumeithibitisha ✓" : "confirmed ✓", sent: pick ? (sw ? "iko tayari dukani, karibu uchukue." : "ready to collect at the shop.") : sw ? "iko njiani kuja kwako." : "on its way to you.", delivered: sw ? "asante kwa kununua kwetu!" : "thank you for shopping with us!", cancelled: sw ? "imeghairiwa. Wasiliana nasi kama una swali." : "has been cancelled. Message us with any question." }[o.status];
};
export default function Orders() {
  const { l, d, reload, say, bad } = useDuka();
  const [tab, setTab] = useState<"todo" | "done">("todo");
  const [busy, setBusy] = useState(""), [cancel, setCancel] = useState<Order | null>(null);
  const todo = d.orders.filter((o) => ["new", "confirmed", "sent"].includes(o.status));
  const list = tab === "todo" ? todo : d.orders.filter((o) => !todo.includes(o));
  const move = async (o: Order, s: OrderStatus) => { setCancel(null); setBusy(o.id); const r = await setOrder(o.id, s).catch(() => ({ ok: false as const, error: "failed", detail: undefined })); if (!r.ok) bad(r.error, r.detail); await reload(); setBusy(""); if (r.ok) say(`${o.number}: ${statusName(l, s, o.method === "pickup")} ✓`); };
  const go: Partial<Record<OrderStatus, [OrderStatus, string, string]>> = { new: ["confirmed", "✓ Thibitisha oda", "✓ Confirm order"], confirmed: ["sent", "Imetumwa", "Sent out"], sent: ["delivered", "Imefika", "Delivered"] };
  return (
    <>
      <h1 className="text-4xl font-bold">{l("Oda", "Orders")}</h1>
      <div className="mt-4 grid grid-cols-2 rounded-2xl bg-black/5 p-1 font-semibold">{(["todo", "done"] as const).map((x) => <button key={x} aria-pressed={tab === x} onClick={() => setTab(x)} className={`min-h-12 rounded-xl ${tab === x ? "bg-white shadow-sm" : "text-black/65"}`}>{x === "todo" ? `${l("Za kushughulikia", "To do")} (${todo.length})` : l("Zilizomalizika", "Finished")}</button>)}</div>
      {!list.length && <div className={`${box} mt-6 py-12 text-center`}><p><Icon n="orders" size={48} /></p><p className="mt-3 text-xl font-bold">{l("Hakuna oda hapa", "No orders here")}</p></div>}
      <ul className="mt-5 space-y-4">{list.map((o) => {
        const n = go[o.status], pick = o.method === "pickup";
        return (
          <li key={o.id} className={`${box} ${busy === o.id ? "opacity-50" : ""}`}>
            <div className="flex items-start justify-between gap-3"><div><p className="font-display text-2xl tracking-widest">{o.number}</p><p className="text-sm text-black/65">{new Date(o.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Dar_es_Salaam" })}</p></div><span className={`rounded-full px-3 py-1.5 text-sm font-bold ${o.status === "new" ? "bg-accent text-accent-ink" : o.status === "cancelled" ? "bg-black/10" : o.status === "delivered" ? "bg-[#d9f0e2]" : "bg-ink text-white"}`}>{statusName(l, o.status, pick)}</span></div>
            <ul className="mt-4 space-y-2">{o.items.map((i) => <li key={i.id} className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {i.image && <img src={i.image} alt="" className="h-14 w-14 rounded-xl object-cover" />}<span className="min-w-0 flex-1"><b className="break-words">{i.name}</b><br /><span className="text-black/70">{[i.colour, `${l("saizi", "size")} ${i.size}`, `× ${i.qty}`].filter(Boolean).join(" · ")}</span></span></li>)}</ul>
            <p className="mt-3 text-2xl font-bold">{money(o.total, d.settings.currency)}</p>{(o.fee > 0 || o.discount > 0) && <p className="text-sm text-black/65">{[o.fee && `${l("usafiri", "delivery")} ${money(o.fee)}`, o.discount && `${o.promo_code} -${money(o.discount)}`].filter(Boolean).join(" · ")}</p>}
            <div className="mt-3 rounded-2xl bg-cream p-4"><p className="text-lg font-bold">{o.name}</p><p>+{o.phone}</p><p className="mt-1 break-words">{<Icon n={pick ? "shop" : "truck"} size={18} />} {pick ? `${l("Atachukua", "Collecting")}: ${o.store?.name ?? ""}` : `${[o.zone_name, o.address].filter(Boolean).join(", ")}`}</p>{o.lat != null && o.lng != null && <a href={mapPin(o.lat, o.lng)} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center font-semibold underline"><Icon n="pin" /> {l("Fungua kwenye ramani", "Open on the map")}</a>}{o.note && <p className="mt-1 break-words italic">“{o.note}”</p>}</div>
            <div className="mt-3 grid grid-cols-2 gap-3"><a href={waLink(o.phone, reply(o, d.settings.name))} target="_blank" rel="noreferrer" className={`${big} bg-[#25d366]`}>WhatsApp</a><a href={`tel:+${o.phone}`} className={`${big} bg-black/5`}><Icon n="phone" /> {l("Piga", "Call")}</a></div>
            {n && <button disabled={!!busy} onClick={() => move(o, n[0])} className={`${o.status === "new" ? orange : black} mt-3`}>{pick && o.status === "confirmed" ? l("Iko tayari", "Ready to collect") : pick && o.status === "sent" ? l("✓ Imechukuliwa", "✓ Collected") : l(n[1], n[2])}</button>}
            {o.status === "new" && <p className="mt-2 text-center text-sm text-black/65">{l("Ukithibitisha, idadi dukani inapungua yenyewe.", "Confirming lowers your stock automatically.")}</p>}
            <div className="mt-2 flex items-center justify-between">
              <label className="flex min-h-12 items-center gap-3 font-semibold"><input type="checkbox" checked={o.paid} disabled={!!busy} onChange={async (e) => { setBusy(o.id); const r = await setPaid(o.id, e.target.checked); if (!r.ok) bad(r.error); await reload(); setBusy(""); }} className="h-6 w-6 accent-ink" />{l("Imelipwa", "Paid")}</label>
              {o.status === "cancelled" ? <button disabled={!!busy} onClick={() => move(o, "new")} className="min-h-12 font-semibold underline">{l("Rudisha", "Reopen")}</button> : o.status !== "delivered" && <button disabled={!!busy} onClick={() => setCancel(o)} className="min-h-12 font-semibold text-danger underline">{l("Ghairi", "Cancel")}</button>}
            </div>
          </li>
        );
      })}</ul>
      {cancel && <Ask title={l(`Ghairi oda ${cancel.number}?`, `Cancel order ${cancel.number}?`)} text={l("Viatu vitarudi kwenye idadi ya duka.", "The shoes go back into your stock.")} yes={l("Ndiyo, ghairi", "Yes, cancel")} no={l("Hapana", "No")} onYes={() => move(cancel, "cancelled")} onNo={() => setCancel(null)} />}
    </>
  );
}
