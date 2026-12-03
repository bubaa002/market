"use client";
import { Part, W } from "./W";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { setLang } from "@/lib/actions";
import { hasHours, openNow, waLink } from "@/lib/format";
import type { Base, Category, Page } from "@/lib/types";
import Photo from "./Photo";
import Sheet from "./Sheet";
import { useShop } from "./Shop";
import Subscribe from "./Subscribe";

export type Menu = { women: Category[]; men: Category[]; kids: Category[]; sale: boolean; drops: boolean; journal: boolean };
const audiences = ["women", "men", "kids"] as const;

export function Announce() {
  const { settings } = useShop();
  if (!settings.announcements.length || settings.hidden?.includes("announce")) return null;
  const run = Array.from({ length: Math.ceil(8 / settings.announcements.length) }, () => settings.announcements).flat();
  return (
    <div data-edit="announcements" className="relative z-[60] h-9 overflow-hidden bg-ink text-xs font-semibold uppercase tracking-widest text-white">
      <p className="sr-only">{settings.announcements.join(". ")}</p>
      <div aria-hidden className="flex h-full w-max animate-[marquee_30s_linear_infinite] items-center hover:[animation-play-state:paused]">
        {[0, 1].map((n) => <div key={n} className="flex shrink-0 items-center gap-10 pr-10">{run.map((a, i) => <span key={i} className="flex items-center gap-10">{a}<span className="text-accent">✦</span></span>)}</div>)}
      </div>
    </div>
  );
}

function LangSwitch({ className = "" }: { className?: string }) {
  const { lang } = useShop();
  const router = useRouter();
  const [busy, start] = useTransition();
  return (
    <div role="group" aria-label="Language / Lugha" className={`flex rounded-full border border-current p-0.5 text-xs font-bold ${className}`}>
      {(["sw", "en"] as const).map((l) => <button key={l} disabled={busy} aria-pressed={lang === l} onClick={() => start(async () => { await setLang(l); router.refresh(); })} className={`min-h-8 rounded-full px-3 ${lang === l ? "bg-accent text-accent-ink" : ""}`}>{l.toUpperCase()}</button>)}
    </div>
  );
}

export function Nav({ menu }: { menu: Menu }) {
  const { t, settings, lang, count, setOpen, bump, ready } = useShop();
  const path = usePathname();
  const [solid, setSolid] = useState(false);
  const [show, setShow] = useState(false);
  const [mega, setMega] = useState<string | null>(null);
  useEffect(() => { const f = () => setSolid(window.scrollY > 80); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  useEffect(() => { setShow(false); setMega(null); }, [path]);
  const home = path === "/";
  const name = (c: Category) => (lang === "sw" && c.name_sw ? c.name_sw : c.name);
  const groups = audiences.filter((a) => menu[a].length);
  const top = settings.announcements.length && !settings.hidden?.includes("announce") && home ? "top-9" : "top-0";
  return (
    <header onMouseLeave={() => setMega(null)} onKeyDown={(e) => e.key === "Escape" && setMega(null)}
      className={`on-dark inset-x-0 z-50 text-white transition-[background-color,top] duration-500 ${home ? `fixed ${solid ? "!top-0" : top}` : "sticky top-0"} ${solid || !home || mega ? "bg-ink" : "bg-ink/85 backdrop-blur-xl"}`}>
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <button onClick={() => setShow(true)} aria-label={t.menu} className="grid h-11 w-11 shrink-0 place-items-center lg:hidden"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7h18M3 12h18M3 17h12" /></svg></button>
          <Link href="/" data-edit="name" className={`relative line-clamp-2 min-w-0 break-words font-display uppercase tracking-wide ${settings.name.length > 18 ? "text-base leading-tight sm:text-2xl" : settings.name.length > 9 ? "text-xl leading-tight sm:text-3xl" : "text-3xl"}`}>{settings.logo_url ? <span className="relative block h-10 w-28"><Photo src={settings.logo_url} alt={settings.name} fill sizes="112px" className="object-contain object-left" /></span> : settings.name}</Link>
        </div>
        <nav aria-label={t.menu} className="hidden items-center gap-7 text-sm font-semibold lg:flex">
          <Link href="/c/new" className="nav-link py-5 hover:text-accent" onMouseEnter={() => setMega(null)}><W k="new" /></Link>
          {groups.map((a) => <Link key={a} href={`/c/${a}`} onMouseEnter={() => setMega(a)} onFocus={() => setMega(a)} className={`nav-link py-5 hover:text-accent ${mega === a ? "nav-on text-accent" : ""}`}><W k={a} /></Link>)}
          {menu.sale && <Link href="/c/sale" className="nav-link py-5 hover:text-accent" onMouseEnter={() => setMega(null)}><W k="sale" /></Link>}
          {menu.drops && <Link href="/drops" className="nav-link py-5 hover:text-accent"><W k="drops" /></Link>}
          <Link href="/stores" className="nav-link py-5 hover:text-accent" onMouseEnter={() => setMega(null)}><W k="stores" /></Link>
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          <LangSwitch className="hidden xl:flex" />
          <Link href="/search" aria-label={t.search} className="grid h-11 w-11 place-items-center"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg></Link>
          <Link href="/wishlist" aria-label={t.wishlist} className="hidden h-11 w-11 place-items-center sm:grid"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11Z" /></svg></Link>
          <button key={bump} onClick={() => setOpen(true)} aria-label={`${t.bag} (${count})`} className={`flex min-h-11 items-center gap-2 rounded-full border border-white/60 px-4 text-sm font-semibold ${bump ? "animate-[wiggle_.5s]" : ""}`}><W k="bag" /><span className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold ${ready && count ? "bg-accent text-accent-ink" : "border border-current"}`}>{ready ? count : 0}</span></button>
        </div>
      </div>
      {mega && groups.includes(mega as (typeof groups)[number]) && (
        <div className="absolute inset-x-0 top-16 hidden animate-[fadeIn_.25s] border-t border-white/10 bg-ink lg:block">
          <div className="wrap flex flex-wrap gap-x-12 gap-y-4 py-8">
            <Link href={`/c/${mega}`} className="font-display text-3xl uppercase text-accent"><W k="seeAll" /></Link>
            {menu[mega as "women"].map((c) => <Link key={c.id} href={`/c/${mega}?type=${c.slug}`} className="font-display text-3xl uppercase text-white/70 hover:text-white">{name(c)}</Link>)}
          </div>
        </div>
      )}
      <Sheet open={show} onClose={() => setShow(false)} label={t.menu} side="left" dark>
        <div className="flex items-center justify-between p-5"><LangSwitch /><button onClick={() => setShow(false)} aria-label={t.close} className="grid h-11 w-11 place-items-center text-2xl">✕</button></div>
        <nav onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setShow(false); }} className="flex-1 overflow-y-auto px-6 pb-10">
          <Link href="/c/new" className="block py-2 font-display text-5xl uppercase"><W k="new" /></Link>
          {groups.map((a) => (
            <div key={a} className="py-2">
              <Link href={`/c/${a}`} className="block font-display text-5xl uppercase"><W k={a} /></Link>
              <div className="mt-2 flex flex-wrap gap-2">{menu[a].map((c) => <Link key={c.id} href={`/c/${a}?type=${c.slug}`} className="rounded-full border border-white/25 px-4 py-2 text-sm font-semibold">{name(c)}</Link>)}</div>
            </div>
          ))}
          {menu.sale && <Link href="/c/sale" className="block py-2 font-display text-5xl uppercase text-accent"><W k="sale" /></Link>}
          {menu.drops && <Link href="/drops" className="block py-2 font-display text-5xl uppercase"><W k="drops" /></Link>}
          <div className="mt-6 space-y-1 border-t border-white/15 pt-6 text-lg font-semibold">
            {([["/stores", t.stores], ["/wishlist", t.wishlist], ["/track", t.track], ...(menu.journal ? [["/journal", t.journal]] : []), ["/help/about", t.story]] as [string, string][]).map(([h, l]) => <Link key={h} href={h} className="block py-2">{l}</Link>)}
          </div>
        </nav>
      </Sheet>
    </header>
  );
}

export function Footer({ base, menu }: { base: Base; menu: Menu }) {
  const { t, settings: s, lang } = useShop();
  const title = (p: Page) => (lang === "sw" && p.title_sw ? p.title_sw : p.title);
  const store = base.stores[0];
  const [open, setOpen] = useState<ReturnType<typeof openNow> | null>(null);
  useEffect(() => { if (store && hasHours(store)) setOpen(openNow(store.hours)); }, [store]);
  const social = ([["Instagram", s.instagram], ["TikTok", s.tiktok], ["Facebook", s.facebook]] as const).filter(([, u]) => /^https:\/\//.test(u));
  const legal = ["privacy", "terms"];
  return (
    <footer className="on-dark bg-ink pb-32 pt-20 text-white sm:pb-16">
      <div className="wrap">
        <div className="grid gap-12 border-b border-white/10 pb-14 md:grid-cols-4">
          <div className="md:col-span-2"><Part id="join">
            <p className="text-2xl font-semibold"><W k="joinTitle" /></p>
            {s.plan === "pro" && <p className="mt-2 text-white/60"><W k="joinDeal" /></p>}
            <div className="mt-5 max-w-md"><Subscribe kind="news" dark /></div></Part>
          </div>
          <div className="text-sm">
            <p className="mb-3 font-semibold"><W k="help" /></p>
            <ul className="space-y-2.5 text-white/65">
              <li><Link href="/track" className="hover:text-white"><W k="track" /></Link></li>
              {base.pages.filter((p) => !legal.includes(p.slug) && p.body).map((p) => <li key={p.slug}><Link href={`/help/${p.slug}`} className="hover:text-white"><span data-go="shop/pages">{title(p)}</span></Link></li>)}
              {menu.journal && <li><Link href="/journal" className="hover:text-white"><W k="journal" /></Link></li>}
            </ul>
          </div>
          <div className="space-y-6 text-sm">
            <div>
              <p className="mb-3 font-semibold"><W k="visit" /></p>
              <div className="space-y-2 text-white/65">
                {store && <p data-go="shop/stores">{store.address}</p>}
                {open && <p>{open.open ? `● ${t.openNow} ${t.untilT(open.until!)}` : `○ ${t.closedNow}`}</p>}
                <Link href="/stores" className="inline-block font-semibold text-white underline underline-offset-4"><W k="directions" /></Link>
              </div>
            </div>
            {s.whatsapp && <a href={waLink(s.whatsapp)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-full bg-[#25d366] px-5 font-semibold text-black"><W k="askWa" /></a>}
            {social.length > 0 && <div><p className="mb-2 font-semibold"><W k="follow" /></p><div className="flex gap-4 text-white/65">{social.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noreferrer" className="hover:text-white">{n}</a>)}</div></div>}
          </div>
        </div>
        <p aria-hidden data-edit="name" className="mt-10 whitespace-nowrap font-display uppercase leading-[.85] tracking-tight" style={{ fontSize: `min(${Math.min(22, 150 / s.name.length)}vw, 340px)` }}>{s.name}</p>
        <div className="mt-8 flex flex-wrap justify-between gap-4 text-xs text-white/55"><span>© {new Date().getFullYear()} <span data-edit="name">{s.name}</span>. <span data-edit="city">{s.city}</span>.</span><span className="flex gap-4">{base.pages.filter((p) => legal.includes(p.slug)).map((p) => <Link key={p.slug} href={`/help/${p.slug}`} className="hover:text-white">{title(p)}</Link>)}</span></div>
      </div>
    </footer>
  );
}
