"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { setLang } from "@/lib/actions";
import type { DukaData, Lang, Staff } from "@/lib/types";

/** l("Kiswahili", "English") */
export type L = (sw: string, en: string) => string;
export function useL(start: Lang): [L, Lang, (l: Lang) => void] {
  const [lang, set] = useState(start);
  return [(sw, en) => (lang === "sw" ? sw : en), lang, (x) => { set(x); void setLang(x); }];
}
type Ctx = { l: L; lang: Lang; setLang: (l: Lang) => void; d: DukaData; me: Staff; owner: boolean; pro: boolean; reload: () => Promise<void>; say: (text: string, opt?: { bad?: boolean; undo?: () => void }) => void; bad: (code: string, detail?: string) => void; go: (view: string) => void };
export const DukaCtx = createContext<Ctx | null>(null);
export const useDuka = () => useContext(DukaCtx)!;

export function errorText(l: L, code: string, detail?: string) {
  const m: Record<string, string> = {
    wrong: l("Barua pepe au nenosiri si sahihi.", "Wrong email or password."), too_many: l("Umejaribu mara nyingi. Subiri kidogo.", "Too many tries. Wait a little."), not_allowed: l("Ingia tena kuendelea.", "Please sign in again."),
    need_shop_name: l("Andika jina la duka.", "Write your shop's name."), save_first: l("Hifadhi kwanza.", "Save first."), need_name: l("Andika jina la kiatu.", "Write the shoe's name."), need_price: l("Andika bei.", "Write the price."), need_photo: l("Ongeza picha kwa kila rangi.", "Add a photo for each colour."), need_size: l("Chagua angalau saizi moja kwa kila rangi.", "Pick at least one size for each colour."),
    stock: l(`Hakuna idadi ya kutosha${detail ? `: ${detail}` : ""}. Rekebisha idadi kwanza.`, `Not enough in stock${detail ? `: ${detail}` : ""}. Fix the amount first.`),
    limit_products: l("Mpango wako una nafasi ya viatu 60. Futa kimoja au hamia Duka Pro.", "Your plan holds 60 shoes. Delete one or move to Duka Pro."), limit_stores: l("Mpango wako una nafasi ya duka moja.", "Your plan has one shop location."), limit_logins: l("Umefikia idadi ya watu wanaoweza kuingia.", "You've reached the number of logins in your plan."), pro_only: l("Hii ipo kwenye Duka Pro.", "This is part of Duka Pro."),
    bad_photo: l("Picha hii haifai. Jaribu nyingine.", "This photo can't be used. Try another one."), short: l("Nenosiri liwe na herufi 8 au zaidi.", "Use at least 8 characters."), same: l("Tumia nenosiri jipya.", "Use a new password."), exists: l("Barua pepe hii tayari inatumika.", "This email is already in use."), bad_email: l("Angalia barua pepe.", "Check the email."), expired: l("Kiungo kimeisha muda. Omba kingine.", "The link has expired. Ask for a new one."), not_linked: l("Nenosiri limehifadhiwa, lakini barua pepe hii bado haijaunganishwa na duka. Wasiliana na aliyekutengenezea duka.", "Password saved, but this email isn't connected to the shop yet. Contact the person who built your shop."), demo: l("Haipo kwenye mfano.", "Not available in the demo."),
    failed: l("Imeshindikana. Angalia intaneti kisha jaribu tena.", "Didn't work. Check your internet and try again."),
  };
  return m[code] ?? m.failed;
}

export function LangPick({ lang, set }: { lang: Lang; set: (l: Lang) => void }) {
  return <div role="group" aria-label="Lugha / Language" className="flex rounded-full bg-black/5 p-1 text-sm font-semibold">{(["sw", "en"] as const).map((x) => <button key={x} type="button" onClick={() => set(x)} aria-pressed={lang === x} className={`min-h-10 rounded-full px-3 ${lang === x ? "bg-white shadow-sm" : "text-black/65"}`}>{x === "sw" ? "Kiswahili" : "English"}</button>)}</div>;
}
export const big = "flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-lg font-bold transition active:scale-[.98] disabled:opacity-40";
export const orange = `${big} bg-accent text-accent-ink`;
export const black = `${big} bg-ink text-white`;
export const pale = `${big} bg-white shadow-sm`;
export const box = "rounded-3xl bg-white p-5 shadow-sm";
export const input = "w-full rounded-2xl border-2 border-black/15 bg-white px-4 py-3.5 text-lg outline-none focus:border-ink";

export function Field({ label, help, max, value, children }: { label: string; help?: string; max?: number; value?: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 flex items-baseline justify-between gap-2 text-lg font-bold">{label}{max && value !== undefined && value.length > max * 0.7 && <span className={`text-sm font-normal ${value.length >= max ? "text-danger" : "text-black/60"}`}>{value.length}/{max}</span>}</span>{help && <span className="mb-2 block text-black/65">{help}</span>}{children}</label>;
}
export function Text({ value, set, max, ph, rows, type, mode }: { value: string; set: (v: string) => void; max: number; ph?: string; rows?: number; type?: string; mode?: "numeric" | "tel" | "email" | "url" }) {
  return rows ? <textarea value={value} onChange={(e) => set(e.target.value)} maxLength={max} rows={rows} placeholder={ph} className={input} /> : <input value={value} onChange={(e) => set(e.target.value)} maxLength={max} placeholder={ph} type={type} inputMode={mode} className={input} />;
}
export function Money({ value, set, ph = "120,000" }: { value: number; set: (n: number) => void; ph?: string }) {
  return <div className="relative"><span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-black/60">TZS</span><input value={value ? value.toLocaleString("en-US") : ""} onChange={(e) => set(Number(e.target.value.replace(/\D/g, "").slice(0, 8)))} inputMode="numeric" placeholder={ph} className={`${input} pl-16 font-semibold`} /></div>;
}
export function Count({ value, set, label }: { value: number; set: (n: number) => void; label: string }) {
  return <div className="flex items-center rounded-2xl border-2 border-black/15 bg-white"><button type="button" aria-label={`− ${label}`} onClick={() => set(Math.max(0, value - 1))} className="h-12 w-11 text-2xl">−</button><input aria-label={label} inputMode="numeric" value={value} onChange={(e) => set(Math.min(9999, Number(e.target.value.replace(/\D/g, ""))))} onFocus={(e) => e.target.select()} className="w-10 bg-transparent text-center text-lg font-bold outline-none" /><button type="button" aria-label={`+ ${label}`} onClick={() => set(Math.min(9999, value + 1))} className="h-12 w-11 text-2xl">+</button></div>;
}
export function Ask({ title, text, yes, no, onYes, onNo }: { title: string; text?: string; yes: string; no: string; onYes: () => void; onNo: () => void }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === "Escape" && onNo(); window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onNo]);
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={onNo}><div role="alertdialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-3xl bg-white p-6 text-center" onClick={(e) => e.stopPropagation()}><h2 className="text-2xl font-bold">{title}</h2>{text && <p className="mt-2 text-black/70">{text}</p>}<div className="mt-6 grid grid-cols-2 gap-3"><button autoFocus onClick={onNo} className={`${big} bg-black/5`}>{no}</button><button onClick={onYes} className={`${big} bg-danger text-white`}>{yes}</button></div></div></div>;
}
