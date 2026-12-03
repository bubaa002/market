"use client";
import Icon from "./Icon";
import { useEffect, useRef, useState } from "react";
import { saveProduct, uploadPhoto } from "@/lib/duka-actions";
import { money, SWATCHES } from "@/lib/format";
import type { Product } from "@/lib/types";
import { prepare } from "./photo";
import { Ask, black, box, Count, Field, input, Money, orange, pale, Text, useDuka } from "./ui";

type V = { size: number; stock: number; was?: number };
type Col = { id: string; name: string; hex: string; bg: string; images: string[]; variants: V[] };
type Form = { id: string; name: string; price: number; was: number; category_id: string; new_category: string; audience: string[]; is_new: boolean; description: string; upper: string; sole: string; lining: string; care: string; status: string; drop_at: string; colours: Col[] };
const KEY = "duka-draft";
const blank = (): Form => ({ id: crypto.randomUUID(), name: "", price: 0, was: 0, category_id: "", new_category: "", audience: ["men", "women"], is_new: true, description: "", upper: "", sole: "", lining: "", care: "", status: "draft", drop_at: "", colours: [newCol()] });
const newCol = (): Col => ({ id: crypto.randomUUID(), name: "", hex: "#151515", bg: "#e8e5e1", images: [], variants: [] });
const fromProduct = (p: Product): Form => ({ id: p.id, name: p.name, price: p.price, was: p.was ?? 0, category_id: p.category_id ?? "", new_category: "", audience: p.audience, is_new: p.is_new, description: p.description, upper: p.upper, sole: p.sole, lining: p.lining, care: p.care, status: p.status, drop_at: p.drop_at ?? "", colours: p.colours.length ? p.colours.map((c) => ({ id: c.id, name: c.name, hex: c.hex, bg: c.bg, images: c.images, variants: c.variants.map((v) => ({ size: v.size, stock: v.stock, was: v.stock })) })) : [newCol()] });
export const localTime = (iso: string) => (iso ? new Date(new Date(iso).getTime() + 3 * 36e5).toISOString().slice(0, 16) : "");
export const fromLocal = (v: string) => (v ? new Date(v + ":00+03:00").toISOString() : "");

export default function Editor({ product, copy, onDone }: { product: Product | null; copy?: boolean; onDone: () => void }) {
  const { l, lang, d, pro, say, bad, reload } = useDuka();
  const fresh = !product || copy;
  const [f, setF] = useState<Form>(() => {
    if (!product) return blank();
    const x = fromProduct(product);
    return copy ? { ...x, id: crypto.randomUUID(), name: `${x.name} 2`.slice(0, 40), status: "draft", colours: x.colours.map((c) => ({ ...c, id: crypto.randomUUID(), variants: c.variants.map((v) => ({ size: v.size, stock: v.stock })) })) } : x;
  });
  const [step, setStep] = useState(0);
  const [ci, setCi] = useState(0);
  const [busy, setBusy] = useState(false), [up, setUp] = useState(0);
  const [warn, setWarn] = useState<Record<string, "small" | "blurry">>({});
  const [last, setLast] = useState<{ file: Blob; url: string; fit: "fill" | "whole"; col: string } | null>(null);
  const [resume, setResume] = useState<Form | null>(null);
  const [kids, setKids] = useState(f.audience.includes("kids"));
  const [leave, setLeave] = useState(false);
  const cam = useRef<HTMLInputElement>(null), file = useRef<HTMLInputElement>(null);
  const touched = useRef(false);
  const set = (p: Partial<Form>) => { touched.current = true; setF((x) => ({ ...x, ...p })); };
  const setColId = (id: string, p: (c: Col) => Partial<Col>) => { touched.current = true; setF((x) => ({ ...x, colours: x.colours.map((c) => (c.id === id ? { ...c, ...p(c) } : c)) })); };
  const c = f.colours[Math.min(ci, f.colours.length - 1)];

  useEffect(() => { if (!product) try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (s?.colours?.length && (s.name || s.colours[0].images.length)) setResume(s); } catch { /* ignore */ } }, [product]);
  useEffect(() => { if (product || !touched.current) return; const id = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(f)); } catch { /* full */ } }, 400); return () => clearTimeout(id); }, [f, product]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [step]);
  useEffect(() => { const w = (e: BeforeUnloadEvent) => { if (touched.current && product) e.preventDefault(); }; window.addEventListener("beforeunload", w); return () => window.removeEventListener("beforeunload", w); }, [product]);

  const send = async (src: Blob, col: string, fit?: "fill" | "whole", replace?: string) => {
    setUp((n) => n + 1);
    try {
      const s = await prepare(src, fit);
      const form = new FormData(); form.set("photo", s.blob, "photo.jpg");
      const r = await uploadPhoto(form);
      if (!r.ok) return bad(r.error, r.detail);
      setColId(col, (x) => ({ images: replace ? x.images.map((u) => (u === replace ? r.data : u)) : [...x.images, r.data].slice(0, 6), ...(x.images.length === 0 || replace === x.images[0] ? { bg: s.bg } : {}) }));
      setLast({ file: src, url: r.data, fit: s.fit, col });
      if (s.warn) setWarn((w) => ({ ...w, [r.data]: s.warn! }));
    } catch { bad("bad_photo"); } finally { setUp((n) => n - 1); }
  };
  const pick = async (list: FileList | null) => { const col = c.id; for (const x of Array.from(list ?? []).slice(0, Math.max(0, 6 - c.images.length))) await send(x, col); };

  const missing = (s: number) => s === 0 ? (f.colours.some((x) => !x.images.length) ? "need_photo" : "") : s === 1 ? (f.name.trim().length < 2 ? "need_name" : f.price < 500 ? "need_price" : "") : s === 2 ? (f.colours.some((x) => !x.variants.length) ? "need_size" : "") : "";
  const next = () => { const m = missing(step); if (m) { if (step === 0) { const i = f.colours.findIndex((x) => !x.images.length); if (i >= 0) setCi(i); } if (step === 2) { const i = f.colours.findIndex((x) => !x.variants.length); if (i >= 0) setCi(i); } return bad(m); } setStep(step + 1); };
  const save = async (status: string) => {
    if (busy || up) return;
    if (status !== "draft") for (let s = 0; s < 3; s++) { const m = missing(s); if (m) { setStep(s); return bad(m); } }
    setBusy(true);
    const r = await saveProduct({ ...f, status, was: f.was || null }).catch(() => ({ ok: false as const, error: "failed", detail: undefined }));
    setBusy(false);
    if (!r.ok) return bad(r.error, r.detail);
    if (!product) try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    await reload();
    say(status === "draft" ? l("Imehifadhiwa kama rasimu", "Saved as a draft") : l("Iko dukani sasa ✓", "It's in your shop now ✓"));
    onDone();
  };
  const back = () => (step ? setStep(step - 1) : touched.current && product ? setLeave(true) : onDone());
  const steps = [l("Picha", "Photos"), l("Jina na bei", "Name & price"), l("Saizi", "Sizes"), l("Angalia", "Check")];
  const all = kids ? Array.from({ length: 12 }, (_, i) => 24 + i) : [];
  const sizes = [...all, ...Array.from({ length: 13 }, (_, i) => 35 + i).filter((s) => !all.includes(s))];
  const tab = (on: boolean) => `min-h-12 rounded-full border-2 px-5 text-base font-semibold ${on ? "border-ink bg-ink text-white" : "border-black/15 bg-white"}`;

  const colourTabs = (f.colours.length > 1 || step === 0) && (
    <div className="flex flex-wrap gap-2">{f.colours.map((x, i) => <button key={x.id} type="button" onClick={() => setCi(i)} aria-pressed={i === ci} className={`${tab(i === ci)} flex items-center gap-2`}><span className="h-5 w-5 rounded-full border border-black/20" style={{ background: x.hex }} />{x.name || l(`Rangi ${i + 1}`, `Colour ${i + 1}`)}</button>)}
      {step === 0 && f.colours.length < 8 && <button type="button" onClick={() => { set({ colours: [...f.colours, newCol()] }); setCi(f.colours.length); setLast(null); }} className="min-h-12 rounded-full border-2 border-dashed border-black/30 px-5 font-semibold">+ {l("Rangi nyingine", "Another colour")}</button>}</div>
  );

  return (
    <div className="pb-40">
      <div className="flex items-center gap-3"><button type="button" onClick={back} className="min-h-12 rounded-full bg-white px-5 font-semibold shadow-sm">← {l("Rudi", "Back")}</button><h1 className="text-2xl font-bold">{fresh ? l("Kiatu kipya", "New shoe") : l("Badilisha kiatu", "Change shoe")}</h1></div>
      <ol className="mt-5 grid grid-cols-4 gap-1.5">{steps.map((s, i) => <li key={s}><button type="button" disabled={fresh && i > step} onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined} className="w-full text-left"><span className={`block h-2 rounded-full ${i <= step ? "bg-accent" : "bg-black/10"}`} /><span className={`mt-1 block text-sm ${i === step ? "font-bold" : "text-black/65"}`}>{s}</span></button></li>)}</ol>
      {resume && <div className={`${box} mt-5`}><p className="text-lg font-bold">{l("Uliacha kiatu katikati", "You left a shoe unfinished")}{resume.name && `: ${resume.name}`}</p><div className="mt-3 grid grid-cols-2 gap-3"><button className={black} onClick={() => { setF(resume); setResume(null); }}>{l("Endelea", "Continue")}</button><button className={pale} onClick={() => { localStorage.removeItem(KEY); setResume(null); }}>{l("Anza upya", "Start over")}</button></div></div>}

      {step === 0 && (
        <div className="mt-6 space-y-5">
          {colourTabs}
          <input ref={cam} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
          <input ref={file} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
          {c.images.length > 0 && <div className="grid grid-cols-3 gap-2">{c.images.map((u, i) => (
            <div key={u} className="relative aspect-square overflow-hidden rounded-2xl" style={{ background: c.bg }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="h-full w-full object-cover" />
              <button type="button" aria-label={l("Ondoa picha", "Remove photo")} onClick={() => setColId(c.id, (x) => ({ images: x.images.filter((y) => y !== u) }))} className="absolute right-1 top-1 grid h-11 w-11 place-items-center rounded-full bg-black/75 text-white"><Icon n="close" size={18} /></button>
              {i === 0 ? <span className="absolute inset-x-0 bottom-0 bg-black/75 py-1 text-center text-xs font-bold text-white">{l("Picha kuu", "Main photo")}</span> : <button type="button" onClick={() => setColId(c.id, (x) => ({ images: [u, ...x.images.filter((y) => y !== u)] }))} className="absolute inset-x-1 bottom-1 min-h-9 rounded-xl bg-white/90 text-xs font-bold"><Icon n="star" size={14} /> {l("Iwe kuu", "Make main")}</button>}
              {warn[u] && <span className="absolute left-1 top-1 rounded-full bg-[#ffd84d] px-2 py-1 text-xs font-bold"><Icon n="warn" /></span>}
            </div>))}</div>}
          {c.images.some((u) => warn[u]) && <p role="status" className="rounded-2xl bg-[#fff3c4] p-4"><Icon n="warn" /> {c.images.some((u) => warn[u] === "blurry") ? l("Picha moja inaonekana na ukungu. Shika simu vizuri, kwenye mwanga, upige tena.", "One photo looks blurry. Hold the phone still in good light and try again.") : l("Picha moja ni ndogo. Tumia kamera ya simu badala ya picha ya WhatsApp.", "One photo is small. Use your camera instead of a WhatsApp picture.")}</p>}
          {last && last.col === c.id && c.images.includes(last.url) && !up && <button type="button" onClick={() => send(last.file, c.id, last.fit === "fill" ? "whole" : "fill", last.url)} className="min-h-12 w-full rounded-2xl border-2 border-black/15 bg-white font-semibold">{last.fit === "fill" ? l("Kiatu kimekatwa? Onyesha chote", "Shoe cut off? Show all of it") : l("Jaza fremu yote", "Fill the whole frame")}</button>}
          {c.images.length < 6 && <div className="grid grid-cols-2 gap-3"><button type="button" onClick={() => cam.current?.click()} className={c.images.length ? pale : orange}><Icon n="camera" /> {l("Piga picha", "Take photo")}</button><button type="button" onClick={() => file.current?.click()} className={pale}><Icon n="image" /> {l("Chagua", "Choose")}</button></div>}
          {up > 0 && <p role="status" className="text-center text-lg font-semibold">{l("Inapakia picha…", "Uploading photo…")}</p>}
          {!c.images.length && <ul className="space-y-1 rounded-2xl bg-white p-4 text-black/75"><li>✓ {l("Kiatu kimoja, ubavu mmoja", "One shoe, from the side")}</li><li>✓ {l("Ukuta au karatasi nyeupe nyuma", "Plain wall or white paper behind")}</li><li>✓ {l("Karibu na dirisha, bila flash", "Near a window, no flash")}</li></ul>}
          <div><p className="mb-2 text-lg font-bold">{l("Rangi ya kiatu", "Shoe colour")}</p><div className="flex flex-wrap gap-2">{SWATCHES.map(([h, en, sw]) => <button key={h} type="button" aria-label={lang === "sw" ? sw : en} aria-pressed={c.hex === h && !!c.name} onClick={() => setColId(c.id, () => ({ hex: h, name: lang === "sw" ? sw : en }))} className={`h-12 w-12 rounded-full border border-black/20 ${c.hex === h && c.name ? "ring-4 ring-ink ring-offset-2 ring-offset-cream" : ""}`} style={{ background: h }} />)}</div>
            <div className="mt-3"><Text value={c.name} set={(v) => setColId(c.id, () => ({ name: v }))} max={20} ph={l("Jina la rangi, mf. Nyeusi", "Colour name, e.g. Black")} /></div></div>
          {f.colours.length > 1 && <button type="button" onClick={() => { set({ colours: f.colours.filter((x) => x.id !== c.id) }); setCi(0); }} className="min-h-11 font-semibold text-danger underline">{l("Ondoa rangi hii", "Remove this colour")}</button>}
        </div>
      )}

      {step === 1 && (
        <div className="mt-6 space-y-6">
          <Field label={l("Jina la kiatu", "Shoe name")} max={40} value={f.name}><Text value={f.name} set={(name) => set({ name })} max={40} ph={l("mf. Court Hi", "e.g. Court Hi")} /></Field>
          <Field label={l("Bei", "Price")}><Money value={f.price} set={(price) => set({ price })} /></Field>
          <Field label={l("Bei ya zamani", "Old price")} help={l("Jaza tu kama kuna punguzo. Si lazima.", "Only if it's on sale. Optional.")}><Money value={f.was} set={(was) => set({ was })} ph="" />{f.was > 0 && f.was <= f.price && <span className="mt-1 block text-danger">{l("Iwe kubwa kuliko bei mpya.", "Must be more than the price.")}</span>}</Field>
          <fieldset><legend className="mb-2 text-lg font-bold">{l("Aina", "Type")}</legend><div className="flex flex-wrap gap-2">{d.categories.map((x) => <button key={x.id} type="button" aria-pressed={f.category_id === x.id && !f.new_category} onClick={() => set({ category_id: x.id, new_category: "" })} className={tab(f.category_id === x.id && !f.new_category)}>{(lang === "sw" && x.name_sw) || x.name}</button>)}</div><input value={f.new_category} maxLength={18} onChange={(e) => set({ new_category: e.target.value })} placeholder={l("+ Andika aina mpya", "+ Write a new type")} className={`${input} mt-3`} /></fieldset>
          <fieldset><legend className="mb-2 text-lg font-bold">{l("Ni cha nani?", "Who is it for?")}</legend><div className="flex flex-wrap gap-2">{([["men", "Wanaume", "Men"], ["women", "Wanawake", "Women"], ["kids", "Watoto", "Kids"]] as const).map(([k, s, e]) => <button key={k} type="button" aria-pressed={f.audience.includes(k)} onClick={() => { if (k === "kids" && !f.audience.includes(k)) setKids(true); set({ audience: f.audience.includes(k) ? f.audience.filter((x) => x !== k) : [...f.audience, k] }); }} className={tab(f.audience.includes(k))}>{l(s, e)}</button>)}</div></fieldset>
          <details className={box}><summary className="min-h-11 cursor-pointer content-center text-lg font-bold">{l("Maelezo zaidi (si lazima)", "More details (optional)")}</summary><div className="mt-4 space-y-5">
            <Field label={l("Maelezo", "Description")} max={1200} value={f.description}><Text value={f.description} set={(description) => set({ description })} max={1200} rows={4} ph={l("Sentensi mbili: kinafaa wapi, kinakaaje mguuni?", "Two sentences: where do you wear it, how does it feel?")} /></Field>
            <Field label={l("Juu (malighafi)", "Upper (material)")}><Text value={f.upper} set={(upper) => set({ upper })} max={60} ph={l("mf. Ngozi", "e.g. Leather")} /></Field>
            <Field label={l("Soli", "Sole")}><Text value={f.sole} set={(sole) => set({ sole })} max={60} ph={l("mf. Raba", "e.g. Rubber")} /></Field>
            <Field label={l("Ndani", "Lining")}><Text value={f.lining} set={(lining) => set({ lining })} max={60} /></Field>
            <Field label={l("Utunzaji", "Care")}><Text value={f.care} set={(care) => set({ care })} max={200} ph={l("mf. Futa kwa kitambaa chenye unyevu", "e.g. Wipe with a damp cloth")} /></Field>
            {pro && <Field label={l("Kitatoka lini? (toleo)", "Release time (drop)")} help={l("Kabla ya muda huu kinaonekana 'Karibuni' na hakiuzwi.", "Until then it shows as 'Soon' and can't be ordered.")}><input type="datetime-local" value={localTime(f.drop_at)} onChange={(e) => set({ drop_at: fromLocal(e.target.value) })} className={input} /></Field>}
          </div></details>
          <label className={`${box} flex cursor-pointer items-center gap-4`}><input type="checkbox" checked={f.is_new} onChange={(e) => set({ is_new: e.target.checked })} className="h-7 w-7 accent-ink" /><span className="text-lg font-semibold">{l('Onyesha alama "Mpya"', 'Show a "New" label')}</span></label>
        </div>
      )}

      {step === 2 && (
        <div className="mt-6 space-y-5">
          {colourTabs}
          <p className="text-lg">{l("Gusa saizi ulizonazo, kisha weka ni jozi ngapi.", "Tap the sizes you have, then set how many pairs.")}</p>
          <div className="grid grid-cols-5 gap-2">{sizes.map((s) => { const on = c.variants.some((v) => v.size === s); return <button key={s} type="button" aria-pressed={on} onClick={() => setColId(c.id, (x) => ({ variants: on ? x.variants.filter((v) => v.size !== s) : [...x.variants, { size: s, stock: 1 }].sort((a, b) => a.size - b.size) }))} className={`min-h-14 rounded-2xl border-2 text-xl font-bold ${on ? "border-ink bg-ink text-white" : "border-black/15 bg-white text-black/65"}`}>{s}</button>; })}</div>
          <button type="button" onClick={() => setKids(!kids)} className="min-h-11 font-semibold underline">{kids ? l("Ficha saizi za watoto", "Hide kids' sizes") : l("Saizi za watoto", "Kids' sizes")}</button>
          {c.variants.length > 0 && <div className={`${box} space-y-3`}>{c.variants.map((v) => <div key={v.size} className="flex items-center justify-between"><span className="text-xl font-bold">{l("Saizi", "Size")} {v.size}</span><Count label={`${l("Saizi", "Size")} ${v.size}`} value={v.stock} set={(stock) => setColId(c.id, (x) => ({ variants: x.variants.map((y) => (y.size === v.size ? { ...y, stock } : y)) }))} /></div>)}</div>}
          {f.colours.length > 1 && c.variants.length > 0 && <button type="button" onClick={() => { set({ colours: f.colours.map((x) => (x.variants.length ? x : { ...x, variants: c.variants.map((v) => ({ size: v.size, stock: v.stock })) })) }); say(l("Imewekwa kwa rangi zisizo na saizi ✓", "Copied to colours without sizes ✓")); }} className={pale}>{l("Rangi nyingine ziwe na saizi hizi", "Use these sizes for the other colours")}</button>}
        </div>
      )}

      {step === 3 && (
        <div className="mt-6 space-y-5">
          <p className="text-lg">{l("Hivi ndivyo wateja watakavyokiona:", "This is how customers will see it:")}</p>
          <div className="mx-auto max-w-xs"><div className="relative aspect-square overflow-hidden rounded-3xl" style={{ background: f.colours[0].bg }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.colours[0].images[0] && <img src={f.colours[0].images[0]} alt="" className="h-full w-full object-cover" />}
            {(f.was > f.price || f.is_new) && <span className={`absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-bold uppercase ${f.was > f.price ? "bg-accent text-accent-ink" : "bg-ink text-white"}`}>{f.was > f.price ? `-${Math.round((1 - f.price / f.was) * 100)}%` : l("Mpya", "New")}</span>}</div>
            <p className="mt-3 break-words font-semibold">{f.name || "…"}</p><p className="flex gap-2"><span className="font-semibold">{money(f.price, d.settings.currency)}</span>{f.was > f.price && <span className="text-black/60 line-through">{money(f.was, d.settings.currency)}</span>}</p>
            <div className="mt-2 flex gap-1.5">{f.colours.length > 1 && f.colours.map((x) => <span key={x.id} className="h-5 w-5 rounded-full border border-black/20" style={{ background: x.hex }} />)}</div>
            <p className="mt-2 text-sm text-black/70">{[...new Set(f.colours.flatMap((x) => x.variants.filter((v) => v.stock).map((v) => v.size)))].sort((a, b) => a - b).join(" · ")}</p></div>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-cream via-cream to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8">
        <div className="mx-auto flex max-w-xl gap-3">
          {(step === 3 || (step > 0 && f.status === "draft")) && f.status === "draft" && <button type="button" disabled={busy || up > 0} onClick={() => save("draft")} className={`${pale} !w-auto shrink-0`}>{l("Rasimu", "Draft")}</button>}
          {step < 3 && fresh ? <button type="button" disabled={up > 0} onClick={next} className={orange}>{l("Endelea", "Next")} →</button>
            : <button type="button" disabled={busy || up > 0} onClick={() => save(f.status === "hidden" ? "hidden" : "live")} className={orange}>{busy ? l("Inahifadhi…", "Saving…") : f.status === "draft" ? `✓ ${l("Weka dukani", "Publish")}` : `✓ ${l("Hifadhi", "Save")}`}</button>}
        </div>
      </div>
      {leave && <Ask title={l("Uondoke bila kuhifadhi?", "Leave without saving?")} yes={l("Ondoka", "Leave")} no={l("Baki", "Stay")} onYes={onDone} onNo={() => setLeave(false)} />}
    </div>
  );
}
