"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MlMap, Marker } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { useShop } from "./Shop";

export type Spot = { lat: number; lng: number; id?: string; label?: string };
type Props = { spots?: Spot[]; active?: string | null; onSpot?: (id: string) => void; pin?: Spot | null; onPin?: (s: Spot) => void; center?: Spot; className?: string; words?: { loadingMap: string; mapOff: string } };

/** MapLibre + OpenFreeMap: no account, no key, no bill. If it can't start, says so and the page carries on without it. */
export default function StreetMap({ spots = [], active, onSpot, pin, onPin, center, className = "", words }: Props) {
  const shop = useShop() as ReturnType<typeof useShop> | null;
  const t = words ?? shop!.t;
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const lib = useRef<typeof import("maplibre-gl") | null>(null);
  const marks = useRef<Map<string, Marker>>(new Map());
  const pinMark = useRef<Marker | null>(null);
  const cb = useRef({ onSpot, onPin }); cb.current = { onSpot, onPin };
  const [state, setState] = useState<"load" | "ok" | "off">("load");

  useEffect(() => {
    let dead = false, done = false;
    const giveUp = setTimeout(() => { if (!done && !dead) setState("off"); }, 15000);
    (async () => {
      try {
        const ml = await import("maplibre-gl");
        if (dead || !box.current) return;
        lib.current = ml;
        ml.setWorkerUrl("/vendor/maplibre-gl-worker.mjs");
        const c = pin ?? center ?? spots[0] ?? { lat: -6.8, lng: 39.26 };
        const m = new ml.Map({ container: box.current, style: "https://tiles.openfreemap.org/styles/positron", center: [c.lng, c.lat], zoom: pin || spots.length === 1 ? 14 : 11, attributionControl: { compact: true }, cooperativeGestures: !onPin });
        map.current = m;
        m.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
        m.on("load", () => { done = true; clearTimeout(giveUp); if (!dead) setState("ok"); });
        m.on("error", () => { if (!done && !dead) { clearTimeout(giveUp); setState("off"); } });
        m.on("click", (e) => cb.current.onPin?.({ lat: e.lngLat.lat, lng: e.lngLat.lng }));
        if (spots.length > 1) { const b = new ml.LngLatBounds(); spots.forEach((s) => b.extend([s.lng, s.lat])); m.fitBounds(b, { padding: 70, maxZoom: 14, animate: false }); }
      } catch { if (!dead) setState("off"); }
    })();
    const held = marks.current;
    return () => { dead = true; clearTimeout(giveUp); held.clear(); pinMark.current = null; map.current?.remove(); map.current = null; };
    // the map is created once; later changes are handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const ml = lib.current, m = map.current;
    if (state !== "ok" || !ml || !m) return;
    for (const s of spots) {
      if (!s.id || marks.current.has(s.id)) continue;
      const el = document.createElement("button");
      el.type = "button"; el.setAttribute("aria-label", s.label ?? ""); el.className = "map-pin";
      el.style.cssText = "width:38px;height:46px;cursor:pointer;background:none;border:0;padding:0";
      el.innerHTML = `<svg viewBox="0 0 38 46" width="38" height="46"><path d="M19 45S36 29 36 18A17 17 0 0 0 2 18c0 11 17 27 17 27Z" fill="#0d0d0d" stroke="#fff" stroke-width="2"/><circle cx="19" cy="18" r="7" fill="var(--accent)"/></svg>`;
      el.addEventListener("click", (e) => { e.stopPropagation(); cb.current.onSpot?.(s.id!); });
      marks.current.set(s.id, new ml.Marker({ element: el, anchor: "bottom" }).setLngLat([s.lng, s.lat]).addTo(m));
    }
  }, [state, spots]);
  useEffect(() => {
    const s = spots.find((x) => x.id === active);
    if (state === "ok" && s) map.current?.flyTo({ center: [s.lng, s.lat], zoom: 15, animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches });
  }, [active, state, spots]);
  useEffect(() => {
    const ml = lib.current, m = map.current;
    if (state !== "ok" || !ml || !m) return;
    if (!pin) { pinMark.current?.remove(); pinMark.current = null; return; }
    if (!pinMark.current) {
      const k = new ml.Marker({ color: "#0d0d0d", draggable: true }).setLngLat([pin.lng, pin.lat]).addTo(m);
      k.on("dragend", () => { const p = k.getLngLat(); cb.current.onPin?.({ lat: p.lat, lng: p.lng }); });
      pinMark.current = k;
    } else pinMark.current.setLngLat([pin.lng, pin.lat]);
    if (!m.getBounds().contains([pin.lng, pin.lat])) m.jumpTo({ center: [pin.lng, pin.lat], zoom: 15 });
  }, [pin, state]);

  return (
    <div className={`relative overflow-hidden rounded-3xl bg-[#e3e0da] ${className}`}>
      <div ref={box} className={`!absolute inset-0 h-full w-full ${state === "off" ? "hidden" : ""}`} />
      {state !== "ok" && <p role="status" className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center font-semibold text-black/65">{state === "load" ? t.loadingMap : t.mapOff}</p>}
    </div>
  );
}

export function locate(): Promise<Spot> {
  return new Promise((res, rej) => navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }), rej, { enableHighAccuracy: true, timeout: 12000 }) : rej(new Error("none")));
}
