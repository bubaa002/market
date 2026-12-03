"use client";
import { W } from "./W";
import { useEffect, useMemo, useState } from "react";
import { DAYS, directions, hasHours, km, openNow, waLink } from "@/lib/format";
import type { StoreLoc } from "@/lib/types";
import StreetMap, { locate, type Spot } from "./Map";
import { useShop } from "./Shop";

export default function Stores({ stores }: { stores: StoreLoc[] }) {
  const { t, settings } = useShop();
  const [me, setMe] = useState<Spot | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const id = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(id); }, []);
  const spots = useMemo(() => stores.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, label: s.name })), [stores]);
  if (!stores.length) return <p className="text-xl text-black/65"><W k="noStores" /></p>;
  const list = me ? [...stores].sort((a, b) => km(me, a) - km(me, b)) : stores;
  const near = async () => { setMsg(t.locating); try { const p = await locate(); setMe(p); setMsg(""); setActive([...stores].sort((a, b) => km(p, a) - km(p, b))[0].id); } catch { setMsg(t.noLocation.split(".")[0] + "."); } };
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
      <div className="order-2 space-y-4 lg:order-1">
        {stores.length > 1 && <div><button onClick={near} className="btn-line w-full">⌖ <W k="nearest" /></button>{msg && <p role="status" className="mt-2 text-sm font-semibold">{msg}</p>}</div>}
        {list.map((s) => {
          const o = now && hasHours(s) ? openNow(s.hours, now) : null;
          const phone = s.phone || settings.whatsapp;
          return (
            <section key={s.id} className={`rounded-3xl border-2 bg-white p-6 ${active === s.id ? "border-ink" : "border-transparent"}`}>
              <button onClick={() => setActive(s.id)} className="text-left text-2xl font-semibold hover:underline">{s.name}</button>
              <p className="mt-1 text-sm">{o && <b className={o.open ? "text-[#17603c]" : "text-danger"}>{o.open ? `${t.openNow} ${t.untilT(o.until!)}` : t.closedNow}</b>}{me && <span className="text-black/65">{o ? " · " : ""}{t.away(km(me, s).toFixed(1))}</span>}</p>
              <p className="mt-3 text-black/75">{s.address}</p>{s.directions && <p className="text-sm text-black/65">{s.directions}</p>}
              <div className="mt-4 flex flex-wrap gap-2"><a href={directions(s)} target="_blank" rel="noreferrer" className="btn-ink !px-5 text-sm"><W k="directions" /></a>{phone && <><a href={`tel:+${phone.replace(/\D/g, "").replace(/^0/, "255")}`} className="btn-line !px-5 text-sm"><W k="call" /></a><a href={waLink(phone.replace(/\D/g, "").replace(/^0/, "255"))} target="_blank" rel="noreferrer" className="btn-line !px-5 text-sm"><W k="whatsapp" /></a></>}</div>
              {hasHours(s) && <details className="mt-4"><summary className="min-h-11 cursor-pointer content-center text-sm font-semibold"><W k="hours" /></summary><dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-1 text-sm">{DAYS.map((d, i) => <div key={d} className="contents"><dt className="text-black/65">{t.dayNames[i]}</dt><dd>{s.hours[d] ? `${s.hours[d]![0]} – ${s.hours[d]![1]}` : t.closed}</dd></div>)}</dl></details>}
            </section>
          );
        })}
      </div>
      <StreetMap spots={spots} active={active} onSpot={setActive} className="order-1 h-[46svh] lg:sticky lg:top-24 lg:order-2 lg:h-[calc(100dvh-8rem)]" />
    </div>
  );
}
