"use client";
import Icon, { type IconName } from "./Icon";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getData, signOut } from "@/lib/duka-actions";
import { money } from "@/lib/format";
import type { DukaData, Lang, Staff } from "@/lib/types";
import Editor from "./Editor";
import MyShop from "./MyShop";
import Orders from "./Orders";
import Studio from "./Studio";
import Shoes, { stockOf } from "./Shoes";
import { box, DukaCtx, errorText, LangPick, orange, useDuka, useL } from "./ui";

type Toast = { text: string; bad?: boolean; undo?: () => void } | null;
export default function Duka({ start, me, lang0, demo }: { start: DukaData; me: Staff; lang0: Lang; demo: boolean }) {
  const [l, lang, setLang] = useL(lang0);
  const router = useRouter();
  const [d, setD] = useState(start);
  const [view, setView] = useState("home");
  const [toast, setToast] = useState<Toast>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const say = useCallback((text: string, o: { bad?: boolean; undo?: () => void } = {}) => { setToast({ text, ...o }); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(null), o.undo || o.bad ? 7000 : 3500); }, []);
  const reload = useCallback(async () => { const r = await getData().catch(() => null); if (r?.ok) setD(r.data.data); else if (r && r.error === "not_allowed") router.refresh(); }, [router]);
  const bad = (code: string, detail?: string) => { if (code === "not_allowed") router.refresh(); say(errorText(l, code, detail), { bad: true }); };
  // the phone's back button moves between screens
  const go = useCallback((v: string) => { window.history.pushState(null, "", v === "home" ? "/duka" : `/duka#${v}`); setView(v); window.scrollTo({ top: 0 }); }, []);
  useEffect(() => { const f = () => setView(decodeURIComponent(window.location.hash.slice(1)) || "home"); f(); window.addEventListener("popstate", f); return () => window.removeEventListener("popstate", f); }, []);
  useEffect(() => { const id = setInterval(() => { if (document.visibilityState === "visible") void reload(); }, 60000); const f = () => { if (document.visibilityState === "visible") void reload(); }; document.addEventListener("visibilitychange", f); return () => { clearInterval(id); document.removeEventListener("visibilitychange", f); }; }, [reload]);

  const [a, b] = view.split("/");
  const editing = a === "edit" || a === "copy" ? d.products.find((p) => p.id === b) : null;
  const isEditor = a === "new" || !!editing;
  // keep the shoe as it was when opened, so the minute-by-minute refresh doesn't disturb typing
  const opened = useMemo(() => editing ?? null, [view, !!editing]); // eslint-disable-line react-hooks/exhaustive-deps
  const studio = a === "studio" && me.role === "owner";
  const fresh = d.orders.filter((o) => o.status === "new").length;
  const tabs: [string, IconName, string][] = [["home", "home", l("Nyumbani", "Home")], ["shoes", "shoe", l("Viatu", "Shoes")], ["orders", "orders", l("Oda", "Orders")], ["shop", "shop", l("Duka", "Shop")]];
  return (
    <DukaCtx.Provider value={{ l, lang, setLang, d, me, owner: me.role === "owner", pro: d.settings.plan === "pro", reload, say, bad, go }}>
      <main lang={lang} className="mx-auto min-h-dvh max-w-xl px-4 pb-32 pt-4">
        {demo && <p className="mb-3 rounded-2xl bg-[#fff3c4] px-4 py-2 text-center text-sm">{l("Huu ni mfano. Mabadiliko yatapotea.", "This is a demo. Changes will be lost.")}</p>}
        {!isEditor && <header className="mb-5 flex items-center justify-between gap-2"><p className="font-display text-xl uppercase">{d.settings.name}</p><div className="flex items-center gap-2"><LangPick lang={lang} set={setLang} /><button onClick={async () => { await signOut(); router.refresh(); }} className="min-h-11 px-2 text-sm font-semibold text-black/65">{l("Toka", "Sign out")}</button></div></header>}
        {studio ? <Studio back={() => go("home")} /> : isEditor ? <Editor key={view} product={opened} copy={a === "copy"} onDone={() => go("shoes")} /> : a === "shoes" ? <Shoes only={b} /> : a === "orders" ? <Orders /> : a === "shop" ? <MyShop key={b} sub={b} go={go} /> : <Home fresh={fresh} go={go} />}
      </main>
      {!isEditor && !studio && <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-white pb-[env(safe-area-inset-bottom)]"><div className="mx-auto grid max-w-xl grid-cols-4">{tabs.map(([k, e, t]) => <button key={k} onClick={() => go(k)} aria-current={a === k ? "page" : undefined} className={`relative flex min-h-[68px] flex-col items-center justify-center gap-1 text-[13px] font-semibold transition active:scale-95 ${a === k ? "text-ink" : "text-black/60"}`}><span className={`grid h-8 w-16 place-items-center rounded-full transition-colors duration-300 ${a === k ? "bg-accent text-accent-ink" : ""}`}><Icon n={e} size={24} fill={a === k} /></span>{t}{k === "orders" && fresh > 0 && <span className="absolute right-[18%] top-1 grid h-6 min-w-6 place-items-center rounded-full bg-accent px-1 text-xs font-bold text-accent-ink">{fresh}</span>}</button>)}</div></nav>}
      {toast && <div role={toast.bad ? "alert" : "status"} className={`fixed inset-x-4 top-4 z-[60] mx-auto flex max-w-md animate-[fadeUp_.25s] items-center justify-center gap-4 rounded-2xl px-5 py-4 text-center text-lg font-semibold text-white shadow-xl ${toast.bad ? "bg-danger" : "bg-ink"}`}><span>{toast.text}</span>{toast.undo && <button onClick={() => { toast.undo!(); setToast(null); }} className="min-h-11 shrink-0 rounded-full bg-white px-5 text-ink">{l("Rudisha", "Undo")}</button>}</div>}
    </DukaCtx.Provider>
  );
}

function Home({ fresh, go }: { fresh: number; go: (v: string) => void }) {
  const { l, d, me, owner } = useDuka();
  const [guide, setGuide] = useState(false);
  const low = d.products.filter((p) => p.status === "live" && stockOf(p) <= 2).length;
  const drafts = d.products.filter((p) => p.status === "draft").length;
  const open = d.orders.filter((o) => ["new", "confirmed", "sent"].includes(o.status));
  const todo: [boolean, string, string][] = [[!["My Shop", "STRYDE"].includes(d.settings.name), l("Weka jina la duka lako", "Put your shop's name"), "studio"], [!!d.settings.whatsapp && d.settings.whatsapp !== "255700000000", l("Weka namba yako ya WhatsApp", "Add your WhatsApp number"), "shop/contact"], [d.stores.length > 0 && !d.stores.some((s) => /sample/i.test(s.name)), l("Weka duka kwenye ramani", "Put your shop on the map"), "shop/stores"], [d.zones.length > 0, l("Weka maeneo ya usafiri", "Add delivery areas"), "shop/delivery"], [d.products.some((p) => p.status === "live"), l("Ongeza kiatu cha kwanza", "Add your first shoe"), "new"]];
  const left = owner ? todo.filter((x) => !x[0]) : [];
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold">{l("Karibu", "Welcome")}</h1>
      <button onClick={() => go("new")} className={`${orange} min-h-[76px] text-2xl`}><span className="text-4xl leading-none">+</span>{l("Ongeza kiatu", "Add a shoe")}</button>
      {owner && <button onClick={() => go("studio")} className="group relative flex min-h-[132px] w-full items-end gap-3 overflow-hidden rounded-3xl bg-ink p-5 text-left text-white transition active:scale-[.98]"><span aria-hidden className="absolute -right-2 -top-3 select-none whitespace-nowrap font-display text-[88px] uppercase leading-none text-white/10">{d.settings.name}</span><span aria-hidden className="absolute right-5 top-5 flex -space-x-2">{["#ff4d1f", "#2759fd", "#1f7a4d", "#e6ddcc"].map((c) => <span key={c} className="h-7 w-7 rounded-full border-2 border-ink" style={{ background: c }} />)}</span><span className="relative"><span className="block font-display text-3xl uppercase tracking-wide">{l("Pamba duka lako", "Design your shop")}</span><span className="text-white/75">{l("Jina, maneno, rangi. Gusa neno, libadilishe.", "Name, words, colours. Tap a word, change it.")}</span></span><span aria-hidden className="relative ml-auto text-2xl transition group-hover:translate-x-1">→</span></button>}
      <button onClick={() => go("orders")} className={`${box} flex w-full items-center justify-between text-left ${fresh ? "ring-4 ring-accent" : ""}`}><span><span className="block text-xl font-bold">{fresh ? l(`Oda mpya ${fresh}`, fresh === 1 ? "1 new order" : `${fresh} new orders`) : l("Hakuna oda mpya", "No new orders")}</span><span className="text-black/65">{l(`${open.length} za kushughulikia`, `${open.length} to handle`)}{open.length > 0 && ` · ${money(open.reduce((x, o) => x + o.total, 0))}`}</span></span><span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-cream"><Icon n="orders" size={28} /></span></button>
      <div className="grid grid-cols-2 gap-3"><button onClick={() => go("shoes/low")} className={`${box} text-left`}><span className="block text-3xl font-bold">{low}</span><span className="text-black/65">{l("vinavyoisha", "running low")}</span></button><button onClick={() => go("shoes")} className={`${box} text-left`}><span className="block text-3xl font-bold">{d.products.filter((p) => p.status === "live").length}</span><span className="text-black/65">{l("viko dukani", "in your shop")}{drafts > 0 && ` · ${drafts} ${l("rasimu", "draft")}`}</span></button></div>
      {left.length > 0 && <div className={box}><p className="mb-2 text-xl font-bold">{l("Kamilisha duka lako", "Finish your shop")}</p>{left.map(([, t, v]) => <button key={v} onClick={() => go(v)} className="flex min-h-14 w-full items-center gap-3 border-t border-black/10 text-left text-lg"><span className="h-6 w-6 rounded-full border-2 border-black/30" />{t}<span className="ml-auto">›</span></button>)}</div>}
      <a href="/" target="_blank" className="flex min-h-14 items-center justify-center rounded-2xl bg-white text-lg font-semibold shadow-sm">{l("Angalia duka", "View shop")} ↗</a>
      <div className={box}><button aria-expanded={guide} onClick={() => setGuide(!guide)} className="flex min-h-11 w-full items-center justify-between text-lg font-bold"><Icon n="help" /> {l("Jinsi ya kutumia (sekunde 60)", "How it works (60 seconds)")}<span>{guide ? "−" : "+"}</span></button>{guide && <ol className="mt-3 list-decimal space-y-2 pl-5 text-lg">
        <li>{l("Kiatu kipya: bonyeza Ongeza kiatu, piga picha, andika bei, gusa saizi.", "New shoe: press Add a shoe, take a photo, write the price, tap the sizes.")}</li><li>{l("Oda ikija: inaonekana hapa na WhatsApp. Ongea na mteja, kisha bonyeza Thibitisha. Idadi inapungua yenyewe.", "An order comes: you see it here and on WhatsApp. Talk to the customer, then press Confirm. Stock goes down by itself.")}</li><li>{l("Umetuma? Bonyeza Imetumwa. Imefika? Bonyeza Imefika.", "Sent it? Press Sent out. Arrived? Press Delivered.")}</li><li>{l("Umeuza dukani? Fungua kiatu, Saizi, punguza idadi.", "Sold one in the shop? Open the shoe, Sizes, lower the amount.")}</li><li>{l("Umekosea? Unapofuta kiatu, bonyeza Rudisha.", "Made a mistake? After deleting a shoe, press Undo.")}</li></ol>}</div>
      <p className="text-center text-sm text-black/60">{me.email}</p>
    </div>
  );
}
