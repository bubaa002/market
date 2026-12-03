"use client";
import { useShop } from "./Shop";

/** One of the shop's words. In the owner's editor it can be tapped and changed. */
export function W({ k }: { k: string }) {
  const { t } = useShop();
  return <span data-edit={k}>{(t as unknown as Record<string, string>)[k]}</span>;
}
/** A part of the page the owner can switch off. */
export function Part({ id, children }: { id: string; children: React.ReactNode }) {
  const { settings } = useShop();
  return (settings.hidden ?? []).includes(id) ? null : <>{children}</>;
}
/** The big moving line under the first shoe. */
export function Strip() {
  const { settings: s } = useShop();
  const list = s.strip?.length ? s.strip : s.tagline ? [s.tagline] : [];
  if (!list.length) return null;
  const run = Array.from({ length: Math.ceil(8 / list.length) }, () => list).flat();
  return <div aria-hidden data-edit="strip" className="overflow-hidden bg-accent py-4 text-accent-ink sm:py-5"><div className="flex w-max animate-[marquee_22s_linear_infinite] font-display text-4xl uppercase sm:text-5xl">{[0, 1].map((n) => <div key={n} className="flex shrink-0 gap-10 pr-10">{run.map((x, i) => <span key={i} className="flex gap-10 whitespace-nowrap">{x}<span>●</span></span>)}</div>)}</div></div>;
}
export function ShopName() { return <span data-edit="name">{useShop().settings.name}</span>; }
export function Tagline() { return <span data-edit="tagline">{useShop().settings.tagline}</span>; }
