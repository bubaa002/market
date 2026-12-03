"use client";
import { W } from "./W";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useShop } from "./Shop";
import Subscribe from "./Subscribe";

export default function Countdown() {
  const { t, settings } = useShop();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  if (!settings.drop_at) return null;
  const left = new Date(settings.drop_at).getTime() - (now ?? 0);
  if (now !== null && left <= 0) return null;
  const parts = [[t.days, Math.floor(left / 864e5)], [t.hours, Math.floor(left / 36e5) % 24], [t.mins, Math.floor(left / 6e4) % 60], [t.secs, Math.floor(left / 1e3) % 60]] as const;
  return (
    <section className="on-dark relative overflow-hidden bg-ink text-white">
      <Image src="/shoes/campaign.jpg" alt="" fill sizes="100vw" className="object-cover object-[70%_center] opacity-60" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/75 to-ink/20 sm:bg-gradient-to-r sm:via-ink/65 sm:to-transparent" />
      <div className="wrap relative py-24 sm:py-32">
        <p className="text-sm font-semibold uppercase tracking-[.2em] text-white/75"><W k="nextDrop" /></p>
        <h2 data-edit="drop_title" className="h1 mt-4 max-w-2xl break-words">{settings.drop_title || t.nextDrop}</h2>
        <div role="timer" aria-live="off" className="mt-10 grid max-w-lg grid-cols-4 gap-2 sm:gap-4">{parts.map(([l, v]) => <div key={l} className="rounded-2xl border border-white/20 bg-black/30 py-4 text-center backdrop-blur-md"><p key={String(v)} className="animate-[tick_.35s_ease-out] font-display text-4xl tabular-nums sm:text-6xl">{now === null ? "--" : String(v).padStart(2, "0")}</p><p className="mt-1 text-[11px] uppercase tracking-wider text-white/75">{l}</p></div>)}</div>
        <div className="mt-8 max-w-md"><Subscribe kind="drop" dark /></div>
      </div>
    </section>
  );
}
