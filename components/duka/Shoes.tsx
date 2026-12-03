"use client";
import Icon from "./Icon";
import { useRef, useState } from "react";
import { readProducts } from "@/lib/csv";
import { saveProduct, setProduct } from "@/lib/duka-actions";
import { money } from "@/lib/format";
import type { Product } from "@/lib/types";
import { box, input, orange, useDuka } from "./ui";

export const stockOf = (p: Product) => p.colours.reduce((a, c) => a + c.variants.reduce((b, v) => b + v.stock, 0), 0);
export default function Shoes({ only }: { only?: string }) {
  const { l, d, go, reload, say, bad, pro } = useDuka();
  const [q, setQ] = useState(""), [busy, setBusy] = useState(""), [open, setOpen] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const list = d.products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()) && (only !== "low" || (p.status === "live" && stockOf(p) <= 2)));
  const act = async (p: Product, a: Parameters<typeof setProduct>[1], text: string, undo?: Parameters<typeof setProduct>[1]) => {
    setBusy(p.id); setOpen("");
    const r = await setProduct(p.id, a).catch(() => ({ ok: false as const, error: "failed" }));
    await reload(); setBusy("");
    if (!r.ok) return bad(r.error);
    say(text, undo ? { undo: async () => { const u = await setProduct(p.id, undo); if (!u.ok) bad(u.error); await reload(); } } : {});
  };
  const load = async (f?: File) => {
    if (!f) return;
    const rows = readProducts(await f.text()).slice(0, 300);
    if (!rows.length) return say(l("Faili halina viatu. Safu ya kwanza iwe: jina, bei, saizi, aina", "No shoes found. The first row must be: name, price, sizes, type"), { bad: true });
    setBusy("import"); let n = 0;
    for (const r of rows) {
      const x = await saveProduct({ name: r.name, price: r.price, was: r.was, new_category: r.category, audience: ["men", "women"], status: "draft", is_new: true, colours: [{ name: "", hex: "#151515", bg: "#e8e5e1", images: [], variants: r.sizes.map((size) => ({ size, stock: r.stock })) }] });
      if (!x.ok) { bad(x.error); break; } n++;
    }
    await reload(); setBusy("");
    if (n) say(l(`Rasimu ${n} zimeongezwa. Weka picha kwa kila kimoja.`, `${n} drafts added. Add a photo to each one.`));
  };
  return (
    <>
      <div className="flex items-end justify-between"><h1 className="text-4xl font-bold">{only === "low" ? l("Vinavyoisha", "Running low") : l("Viatu", "Shoes")}</h1><p className="text-black/65">{pro ? d.products.length : `${d.products.length} / 60`}</p></div>
      <button onClick={() => go("new")} className={`${orange} mt-4`}><span className="text-3xl leading-none">+</span>{l("Ongeza kiatu", "Add a shoe")}</button>
      {d.products.length > 6 && <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={l("Tafuta kiatu…", "Find a shoe…")} aria-label={l("Tafuta", "Search")} className={`${input} mt-4`} />}
      {!list.length && <div className={`${box} mt-6 py-12 text-center`}><p><Icon n="shoe" size={48} /></p><p className="mt-3 text-xl font-bold">{l("Hakuna viatu hapa", "No shoes here")}</p></div>}
      <ul className="mt-5 space-y-3">{list.map((p) => {
        const n = stockOf(p), c = p.colours[0];
        return (
          <li key={p.id} className={`overflow-hidden rounded-3xl bg-white shadow-sm ${busy === p.id ? "opacity-50" : ""}`}>
            <button onClick={() => go(`edit/${p.id}`)} className="flex w-full gap-4 p-3 text-left">
              <span className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl" style={{ background: c?.bg ?? "#e8e5e1" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c?.images[0] ? <img src={c.images[0]} alt="" className={`h-full w-full object-cover ${p.status !== "live" || !n ? "opacity-60 grayscale" : ""}`} /> : <span className="grid h-full place-items-center text-black/40"><Icon n="camera" size={32} /></span>}
              </span>
              <span className="min-w-0 flex-1"><span className="block break-words text-lg font-bold leading-tight">{p.name || l("(bila jina)", "(no name)")}</span><span className="mt-1 block text-lg font-semibold">{money(p.price, d.settings.currency)}</span>
                <span className="mt-1 flex flex-wrap gap-1.5 text-sm font-semibold">{p.status === "draft" && <span className="rounded-full bg-[#fff3c4] px-2.5 py-0.5">{l("Rasimu", "Draft")}</span>}{p.status === "hidden" && <span className="rounded-full bg-black/10 px-2.5 py-0.5">{l("Imefichwa", "Hidden")}</span>}<span className={`rounded-full px-2.5 py-0.5 ${n === 0 ? "bg-danger text-white" : n <= 2 ? "bg-[#fff3c4]" : "bg-[#d9f0e2]"}`}>{n === 0 ? l("Imeisha", "Sold out") : l(`jozi ${n}`, n === 1 ? "1 pair" : `${n} pairs`)}</span></span></span>
            </button>
            <div className="grid grid-cols-2 border-t border-black/10 font-semibold"><button disabled={!!busy} onClick={() => go(`edit/${p.id}`)} className="min-h-14"><Icon n="edit" /> {l("Badilisha", "Change")}</button><button disabled={!!busy} aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? "" : p.id)} className="min-h-14 border-l border-black/10">⋯ {l("Zaidi", "More")}</button></div>
            {open === p.id && <div className="grid border-t border-black/10 text-lg font-semibold [&>button]:min-h-14 [&>button]:px-5 [&>button]:text-left">
              <button onClick={() => go(`copy/${p.id}`)}><Icon n="copy" /> {l("Nakili (kiatu kinachofanana)", "Copy (similar shoe)")}</button>
              {p.status === "live" && <button onClick={() => act(p, "hide", l("Kimefichwa", "Hidden"), "show")}><Icon n="hide" /> {l("Ficha kwa sasa", "Hide for now")}</button>}
              {p.status === "hidden" && <button onClick={() => act(p, "show", l("Kinaonekana dukani ✓", "Back in the shop ✓"), "hide")}><Icon n="eye" /> {l("Onyesha dukani", "Show in shop")}</button>}
              {n > 0 && <button onClick={() => act(p, "sold_out", l("Saizi zote zimewekwa 0", "All sizes set to 0"))}><Icon n="ban" /> {l("Vyote vimeisha", "All sold out")}</button>}
              {p.status === "live" && <a href={`/p/${p.slug}`} target="_blank" className="flex min-h-14 items-center px-5">↗ {l("Kiangalie dukani", "View in shop")}</a>}
              <button className="text-danger" onClick={() => act(p, "delete", l("Kimefutwa", "Deleted"), "restore")}><Icon n="trash" /> {l("Futa", "Delete")}</button>
            </div>}
          </li>
        );
      })}</ul>
      <div className="mt-8 rounded-3xl border-2 border-dashed border-black/20 p-5 text-center"><p className="font-semibold">{l("Una orodha kwenye Excel?", "Have a list in Excel?")}</p><p className="mt-1 text-sm text-black/65">{l("Hifadhi kama CSV. Safu: jina, bei, saizi, aina, idadi. Vitaingia kama rasimu.", "Save it as CSV. Columns: name, price, sizes, type, stock. They come in as drafts.")}</p><input ref={file} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} /><button disabled={busy === "import"} onClick={() => file.current?.click()} className="mt-3 min-h-12 rounded-full bg-white px-6 font-semibold shadow-sm">{busy === "import" ? l("Inaingiza…", "Importing…") : l("Chagua faili", "Choose file")}</button></div>
    </>
  );
}
