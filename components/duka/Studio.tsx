"use client";
import Icon, { type IconName } from "./Icon";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { setLang as rememberLang } from "@/lib/actions";
import { saveSettings } from "@/lib/duka-actions";
import { PALETTES } from "@/lib/format";
import type { Settings } from "@/lib/types";
import Panel, { type Draft } from "./StudioPanels";
import { LangPick, useDuka } from "./ui";

const PLACES = [["/", "Mbele", "Front"], ["/c/all", "Viatu", "Shoes"], ["shoe", "Kiatu", "One shoe"], ["/checkout", "Oda", "Order"], ["/stores", "Tupo hapa", "Find us"], ["/track", "Kufuatilia", "Tracking"], ["/help/about", "Hadithi", "Story"]] as const;
type Words = Settings["texts"];

/** The owner's editor: their real shop, where every word can be tapped and changed. */
export default function Studio({ back }: { back: () => void }) {
  const { l, lang, setLang, d, say, bad, reload, go } = useDuka();
  const frame = useRef<HTMLIFrameElement>(null);
  const [panel, setPanel] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({});
  const [busy, setBusy] = useState(false);
  const [wide, setWide] = useState(false);
  const [path, setPath] = useState<string>("/");
  const [tries, setTries] = useState(0); // a new frame when the language changes
  const [hint, setHint] = useState(true);
  const [leave, setLeave] = useState<string | null>(null); // where to go once unsaved words are thrown away
  const shown = useMemo(() => ({ ...d.settings, ...draft }), [d.settings, draft]);
  const dirty = Object.keys(draft).some((k) => JSON.stringify(draft[k as keyof Draft] || null) !== JSON.stringify(d.settings[k as keyof Draft] || null));
  const send = useCallback((m: object) => frame.current?.contentWindow?.postMessage({ studio: m }, window.location.origin), []);
  const now = useRef({ shown, panel, dirty });
  now.current = { shown, panel, dirty };

  useEffect(() => { send({ settings: shown }); }, [shown, send]);
  useEffect(() => { send({ focus: panel ?? "" }); }, [panel, send]);
  const open = useCallback((to: string | null) => {
    if (to === now.current.panel) return;
    if (now.current.dirty) return setLeave(to ?? "close");
    setDraft({}); setPanel(to); setHint(false);
  }, []);
  useEffect(() => {
    const f = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow || !e.data?.shop) return;
      const m = e.data.shop as { ready?: boolean; edit?: string; go?: string };
      if (m.ready) { send({ settings: now.current.shown }); if (now.current.panel) send({ focus: now.current.panel }); }
      if (m.edit) open(m.edit);
      if (m.go) open(`go:${m.go}`);
    };
    window.addEventListener("message", f);
    send({ settings: now.current.shown }); // the frame may have been ready before we listened
    return () => window.removeEventListener("message", f);
  }, [open, send]);
  useEffect(() => { document.documentElement.style.overflow = "hidden"; return () => { document.documentElement.style.overflow = ""; }; }, []);
  useEffect(() => { if (!dirty) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener("beforeunload", f); return () => window.removeEventListener("beforeunload", f); }, [dirty]);
  useEffect(() => { const id = setTimeout(() => setHint(false), 8000); return () => clearTimeout(id); }, []);

  // the shop must open in the language the owner is reading
  const [ready, setReady] = useState(false);
  useEffect(() => { void rememberLang(lang).finally(() => setReady(true)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (x: Draft) => setDraft((o) => ({ ...o, ...x }));
  const save = async () => {
    if (busy || !dirty) return;
    // send only the words that changed, so two people editing don't undo each other
    const diff = (to: Words, from: Words) => Object.fromEntries([...new Set([...Object.keys(to), ...Object.keys(from)])].filter((k) => JSON.stringify(to[k]) !== JSON.stringify(from[k])).map((k) => [k, to[k] ?? null]));
    const put: Record<string, unknown> = { ...draft }, before: Record<string, unknown> = {};
    for (const k of Object.keys(draft) as (keyof Draft)[]) before[k] = d.settings[k] ?? "";
    if (draft.texts) { put.texts = diff(draft.texts, d.settings.texts); before.texts = diff(d.settings.texts, draft.texts); }
    setBusy(true);
    const r = await saveSettings(put).catch(() => ({ ok: false as const, error: "failed", detail: undefined }));
    if (!r.ok) { setBusy(false); return bad(r.error === "need_name" ? "need_shop_name" : r.error, r.detail); }
    await reload(); setDraft({}); setPanel(null); setBusy(false); send({ refresh: true });
    say(l("Imebadilika dukani ✓", "Your shop is updated ✓"), { undo: async () => { const u = await saveSettings(before).catch(() => null); if (u?.ok) { await reload(); send({ refresh: true }); } else bad("failed"); } });
  };
  const shoe = d.products.find((p) => p.status === "live");
  const url = (p: string) => (p === "shoe" ? (shoe ? `/p/${shoe.slug}` : "/c/all") : p);
  const show = (p: string) => { setPath(p); if (frame.current) frame.current.src = url(p); };

  const tools: [string, IconName, string, string][] = [
    ["name", "name", l("Jina na nembo", "Name & logo"), shown.name],
    ["announcements", "line", l("Maneno yanayopita juu", "Moving words at the top"), shown.announcements.join(" · ")],
    ["strip", "big", l("Maneno makubwa yanayopita", "Big moving words"), (shown.strip.length ? shown.strip : [shown.tagline]).join(" · ")],
    ["colour", "palette", l("Rangi ya duka", "Shop colour"), ""],
    ["hero", "shoe", l("Kiatu cha mbele", "Front shoe"), d.products.find((p) => p.id === shown.hero_product_id)?.name ?? l("Kipya zaidi", "Newest")],
    ["parts", "layout", l("Sehemu za ukurasa", "Page sections"), shown.hidden.length ? l(`${shown.hidden.length} zimefichwa`, `${shown.hidden.length} hidden`) : l("Zote zinaonekana", "All showing")],
    ["words", "text", l("Maneno mengine yote", "All other words"), l("Vitufe, menyu, oda…", "Buttons, menu, order…")],
  ];
  const badge = (k: string, g: IconName) => <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-ink font-display text-xl text-white" style={k === "colour" ? { background: PALETTES[shown.accent][0], color: PALETTES[shown.accent][1] } : undefined}><Icon n={g} size={24} /></span>;
  const title = !panel ? "" : tools.find((x) => x[0] === panel)?.[2] ?? (panel.startsWith("go:") ? l("Inabadilishwa kwingine", "Changed somewhere else") : ["hero_word", "city", "tagline"].includes(panel) ? tools[0][2] : panel === "drop_title" ? l("Toleo lijalo", "Next drop") : l("Badilisha maneno", "Change the words"));

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#e7e2da]">
      <header className="on-dark flex items-center gap-2 bg-ink px-3 py-2 text-white">
        <button onClick={() => (dirty ? setLeave("exit") : back())} aria-label={l("Rudi", "Back")} className="min-h-11 rounded-full px-3 font-semibold">← <span className="hidden sm:inline">{l("Rudi", "Back")}</span></button>
        <h1 className="min-w-0 flex-1 truncate font-display text-xl uppercase tracking-wide">{l("Pamba duka", "Design your shop")}</h1>
        <div className="hidden rounded-full bg-white/10 p-1 text-sm font-semibold lg:flex">{([[false, l("Simu", "Phone")], [true, l("Kompyuta", "Computer")]] as const).map(([w, t]) => <button key={t} aria-pressed={wide === w} onClick={() => setWide(w)} className={`min-h-9 rounded-full px-4 ${wide === w ? "bg-white text-ink" : "text-white/75"}`}>{t}</button>)}</div>
        <span className="shrink-0 text-ink [&>div]:bg-white [&_[aria-pressed=true]]:bg-ink [&_[aria-pressed=true]]:text-white [&_button]:px-2.5"><LangPick lang={lang} set={(x) => { if (dirty) return bad("save_first"); setLang(x); void rememberLang(x).finally(() => setTries((n) => n + 1)); }} /></span>
        <a href="/" target="_blank" className="hidden min-h-11 items-center rounded-full px-3 font-semibold sm:flex">{l("Fungua", "Open")} ↗</a>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row-reverse">
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="no-bar flex shrink-0 gap-1.5 overflow-x-auto px-3 py-2 lg:justify-center">{PLACES.map(([p, sw, en]) => <button key={p} aria-pressed={path === p} onClick={() => show(p)} className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition ${path === p ? "bg-ink text-white" : "bg-white/80 text-black/75"}`}>{l(sw, en)}</button>)}</div>
          <div className="flex min-h-0 flex-1 justify-center lg:p-4 lg:pt-1">
            {ready && <iframe key={tries} ref={frame} title={l("Duka lako", "Your shop")} src={url(path)} className={`h-full w-full bg-cream transition-[max-width] duration-500 ease-soft lg:shadow-2xl ${wide ? "lg:rounded-2xl" : "lg:max-w-[402px] lg:rounded-[38px] lg:border-[10px] lg:border-ink"}`} />}
          </div>
          {hint && !panel && <p className="pointer-events-none absolute inset-x-6 bottom-5 mx-auto max-w-xs animate-[fadeUp_.5s_both] rounded-full bg-ink px-5 py-3 text-center font-semibold text-white shadow-xl lg:bottom-10">{l("Gusa neno lolote kulibadilisha", "Tap any word to change it")}</p>}
        </div>
        <aside className={`shrink-0 bg-cream lg:w-[400px] lg:overflow-y-auto lg:border-r lg:border-black/10 ${panel ? "z-10 -mt-4 max-h-[58dvh] overflow-y-auto overscroll-contain rounded-t-[28px] shadow-[0_-12px_40px_rgba(0,0,0,.18)] lg:mt-0 lg:max-h-none lg:rounded-none lg:shadow-none" : ""}`}>
          {!panel ? (
            <>
              <nav aria-label={l("Badilisha", "Change")} className="no-bar flex gap-2 overflow-x-auto p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] lg:hidden">{tools.map(([k, g, t]) => <button key={k} onClick={() => open(k)} className="flex min-h-[92px] w-[104px] shrink-0 flex-col items-center gap-1.5 rounded-2xl bg-white p-2 text-center text-xs font-semibold leading-tight shadow-sm transition active:scale-95">{badge(k, g)}{t}</button>)}</nav>
              <nav aria-label={l("Badilisha", "Change")} className="hidden space-y-2 p-5 lg:block"><p className="pb-3 text-black/65">{l("Gusa neno lolote kwenye duka lako, au chagua hapa.", "Click any word in your shop, or choose here.")}</p>{tools.map(([k, g, t, v]) => <button key={k} onClick={() => open(k)} className="flex w-full items-center gap-4 rounded-2xl bg-white p-3 text-left shadow-sm transition hover:translate-x-1 hover:shadow-md">{badge(k, g)}<span className="min-w-0 flex-1"><span className="block font-bold">{t}</span><span className="block truncate text-sm text-black/60">{v}</span></span><span aria-hidden>›</span></button>)}</nav>
            </>
          ) : (
            <form key={panel} onSubmit={(e) => { e.preventDefault(); void save(); }}>
              <div className="sticky top-0 z-10 flex items-center gap-2 bg-cream/95 px-4 py-3 backdrop-blur">
                <button type="button" aria-label={l("Funga", "Close")} onClick={() => open(null)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white shadow-sm"><Icon n="close" /></button>
                <h2 className="min-w-0 flex-1 truncate text-lg font-bold">{title}</h2>
                {!panel.startsWith("go:") && panel !== "words" && <button disabled={!dirty || busy} className="min-h-11 shrink-0 rounded-full bg-accent px-6 font-bold text-accent-ink transition active:scale-95 disabled:opacity-35">{busy ? "…" : l("Hifadhi", "Save")}</button>}
              </div>
              <div className="animate-[fadeUp_.3s_both] space-y-5 px-4 pb-8 pt-1"><Panel id={panel} s={shown} set={set} open={open} go={go} /></div>
            </form>
          )}
        </aside>
      </div>
      {leave !== null && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"><div role="alertdialog" aria-modal="true" aria-label={l("Hujahifadhi", "Not saved yet")} className="w-full max-w-md rounded-3xl bg-white p-6 text-center"><h2 className="text-2xl font-bold">{l("Hujahifadhi mabadiliko", "You haven't saved yet")}</h2><div className="mt-6 grid grid-cols-2 gap-3"><button autoFocus onClick={() => setLeave(null)} className="min-h-[56px] rounded-2xl bg-ink px-3 font-bold text-white">{l("Endelea kuandika", "Keep editing")}</button><button onClick={() => { const to = leave; setLeave(null); setDraft({}); if (to === "exit") back(); else setPanel(to === "close" ? null : to); }} className="min-h-[56px] rounded-2xl bg-black/5 px-3 font-bold">{l("Acha mabadiliko", "Throw away")}</button></div></div></div>}
    </div>
  );
}
