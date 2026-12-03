"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { money } from "@/lib/format";
import type { Card, Colour, Lang, Settings, Variant } from "@/lib/types";
import { wordsFor, type Words } from "@/lib/words";
import { usePreview } from "./Preview";

export type Line = { id: string; slug: string; name: string; colour: string; size: number; price: number; image: string; bg: string; qty: number; max: number };
export type Pick = { p: Card; c: Colour } | null;
type Ctx = {
  lang: Lang; t: Words; settings: Settings; price: (n: number) => string;
  lines: Line[]; add: (p: Card, c: Colour, v: Variant) => void; setQty: (id: string, qty: number) => void; drop: (id: string) => void; clear: () => void; count: number; total: number;
  open: boolean; setOpen: (o: boolean) => void; pick: Pick; setPick: (p: Pick) => void; toast: string; bump: number; ready: boolean;
  wish: string[]; toggleWish: (id: string) => void;
};
const ShopCtx = createContext<Ctx | null>(null);
export const useShop = () => useContext(ShopCtx)!;
export const buzz = (ms = 20) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };

const read = <T,>(k: string, fallback: T): T => { try { const v = JSON.parse(localStorage.getItem(k) ?? "null"); return Array.isArray(v) ? (v as T) : fallback; } catch { return fallback; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

export function ShopProvider({ lang, settings: saved, children }: { lang: Lang; settings: Settings; children: React.ReactNode }) {
  const settings = usePreview(saved);
  const t = useMemo(() => wordsFor(lang, settings.texts), [lang, settings.texts]);
  const [lines, setLines] = useState<Line[]>([]);
  const [wish, setWish] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<Pick>(null);
  const [toast, setToast] = useState("");
  const [bump, setBump] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const load = () => { setLines(read<Line[]>("bag", []).filter((l) => l && typeof l.id === "string" && l.qty > 0)); setWish(read<string[]>("wish", [])); };
    load(); setReady(true);
    // an emailed owner link that landed on the shop's front page
    if (/^#(access_token=|error=.*error_code=)/.test(window.location.hash)) window.location.replace("/duka" + window.location.hash);
    const on = (e: StorageEvent) => { if (e.key === "bag" || e.key === "wish") load(); };
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, []);
  useEffect(() => { if (ready) write("bag", lines); }, [lines, ready]);
  useEffect(() => { if (ready) write("wish", wish); }, [wish, ready]);

  const add = useCallback((p: Card, c: Colour, v: Variant) => {
    setLines((ls) => {
      const max = Math.min(v.stock, 20);
      if (ls.some((l) => l.id === v.id)) return ls.map((l) => (l.id === v.id ? { ...l, max, price: p.price, qty: Math.min(l.qty + 1, max) } : l));
      return [...ls, { id: v.id, slug: p.slug, name: p.name, colour: c.name, size: v.size, price: p.price, image: c.images[0] ?? "/shoes/campaign.jpg", bg: c.bg, qty: 1, max }];
    });
    setBump((b) => b + 1); buzz(30);
    if (window.matchMedia("(hover: none)").matches) {
      setToast(`${p.name} · ${v.size}`); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(""), 2400);
    } else setOpen(true);
  }, []);
  const value = useMemo<Ctx>(() => ({
    lang, t, settings, price: (n) => money(n, settings.currency),
    lines, add, drop: (id) => setLines((ls) => ls.filter((l) => l.id !== id)), clear: () => setLines([]),
    setQty: (id, qty) => setLines((ls) => (qty <= 0 ? ls.filter((l) => l.id !== id) : ls.map((l) => (l.id === id ? { ...l, qty: Math.min(qty, l.max) } : l)))),
    count: lines.reduce((a, l) => a + l.qty, 0), total: lines.reduce((a, l) => a + l.qty * l.price, 0),
    open, setOpen, pick, setPick, toast, bump, ready, wish, toggleWish: (id) => { buzz(); setWish((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id])); },
  }), [lang, t, settings, lines, add, open, pick, toast, bump, ready, wish]);
  return <ShopCtx.Provider value={value}>{children}</ShopCtx.Provider>;
}
