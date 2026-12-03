import { mapPin } from "./format";
import type { Order, Settings } from "./types";
import { words } from "./words";

/** The WhatsApp message the shopper sends to the shop. */
export function orderText(o: Order, s: Settings) {
  const t = words[o.lang], m = (n: number) => `${s.currency} ${n.toLocaleString("en-US")}`;
  return [
    `*${s.name}: ${t.orderNo} ${o.number}*`, "",
    ...o.items.map((i) => `• ${i.name}${i.colour ? `, ${i.colour}` : ""}, ${t.size} ${i.size} × ${i.qty} = ${m(i.price * i.qty)}`), "",
    ...(o.discount ? [`${t.discount} (${o.promo_code}): -${m(o.discount)}`] : []),
    ...(o.method === "delivery" ? [`${t.delivery}: ${o.fee ? m(o.fee) : t.free}`] : []),
    `*${t.total}: ${m(o.total)}*`, "",
    `${o.name}, +${o.phone}`,
    o.method === "pickup" ? `${t.collectAt}: ${o.store?.name ?? ""}` : [o.zone_name, o.address].filter(Boolean).join(", "),
    ...(o.lat != null && o.lng != null ? [mapPin(o.lat, o.lng)] : []),
    ...(o.note ? [o.note] : []),
  ].join("\n");
}
