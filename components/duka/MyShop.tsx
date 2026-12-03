"use client";
import { useState } from "react";
import { addHelper, changePassword, deleteRow, getExport, getSales, saveRow, saveSettings, setReview, uploadPhoto } from "@/lib/duka-actions";
import { toCsv } from "@/lib/csv";
import { DAYS, money, PALETTES, waLink } from "@/lib/format";
import type { Accent, Hours, Page, Post, Promo, Sales, StoreLoc, Zone } from "@/lib/types";
import { words } from "@/lib/words";
import StreetMap, { locate, type Spot } from "../Map";
import { fromLocal, localTime } from "./Editor";
import { prepare } from "./photo";
import { Ask, big, black, box, Field, input, Money, orange, pale, Text, useDuka } from "./ui";

type Go = { back: () => void };
function Frame({ title, back, children }: { title: string; back: () => void; children: React.ReactNode }) {
  const { l } = useDuka();
  return <><div className="mb-5 flex items-center gap-3"><button onClick={back} className="min-h-12 rounded-full bg-white px-5 font-semibold shadow-sm">← {l("Rudi", "Back")}</button><h1 className="text-2xl font-bold">{title}</h1></div><div className="space-y-5">{children}</div></>;
}
/** One saving helper for every screen here. */
function useSave() {
  const { l, say, bad, reload } = useDuka();
  const [busy, setBusy] = useState(false);
  const save = async (fn: () => Promise<{ ok: boolean; error?: string; detail?: string }>, text?: string) => {
    setBusy(true);
    const r = await fn().catch(() => ({ ok: false, error: "failed", detail: undefined }));
    if (r.ok) await reload();
    setBusy(false);
    if (r.ok) say(text ?? l("Imehifadhiwa ✓", "Saved ✓")); else bad(r.error ?? "failed", r.detail);
    return r.ok;
  };
  return { busy, save };
}

export default function MyShop({ sub, go }: { sub?: string; go: (v: string) => void }) {
  const { l, owner, pro, d } = useDuka();
  const back = () => go("shop");
  if (sub === "look") return <Look back={back} />;
  if (sub === "contact") return <Contact back={back} />;
  if (sub === "stores") return <StoresEdit back={back} />;
  if (sub === "delivery") return <Delivery back={back} />;
  if (sub === "types") return <Types back={back} />;
  if (sub === "pages") return <Pages back={back} />;
  if (sub === "promos") return <Promos back={back} />;
  if (sub === "drop") return <Drop back={back} />;
  if (sub === "reviews") return <Reviews back={back} />;
  if (sub === "posts") return <Posts back={back} />;
  if (sub === "sales") return <SalesView back={back} />;
  if (sub === "people") return <People back={back} />;
  if (sub === "team") return <Team back={back} />;
  if (sub === "account") return <Account back={back} />;
  const waiting = d.reviews.filter((r) => r.status === "pending").length;
  const items: [string, string, string, boolean][] = [
    ["look", "🎨", l("Muonekano na tangazo", "Look & announcements"), owner], ["contact", "💬", l("WhatsApp na mitandao", "WhatsApp & social"), owner], ["stores", "📍", l("Duka liko wapi", "Shop location"), owner], ["delivery", "🛵", l("Usafiri na kubadilisha", "Delivery & exchanges"), owner], ["types", "🗂️", l("Aina za viatu", "Shoe types"), true], ["pages", "📄", l("Kurasa za msaada", "Help pages"), owner],
    ["people", "🔔", l("Wanaosubiri taarifa", "People waiting to hear"), true],
    ["reviews", "⭐", l("Maoni ya wateja", "Customer reviews") + (waiting ? ` (${waiting})` : ""), pro], ["sales", "📈", l("Mauzo", "Sales"), pro && owner], ["promos", "🏷️", l("Kodi za punguzo", "Promo codes"), pro && owner], ["drop", "⏳", l("Toleo lijalo", "Next drop"), pro && owner], ["posts", "📰", l("Jarida", "Journal"), pro && owner], ["team", "👥", l("Wasaidizi", "Helpers"), pro && owner],
    ["account", "🔑", l("Nenosiri na nakala", "Password & backup"), true],
  ];
  return <><h1 className="mb-5 text-4xl font-bold">{l("Duka langu", "My shop")}</h1><ul className="space-y-2">{items.filter((i) => i[3]).map(([k, e, t]) => <li key={k}><button onClick={() => go(`shop/${k}`)} className="flex min-h-16 w-full items-center gap-4 rounded-2xl bg-white px-5 text-left text-lg font-semibold shadow-sm"><span className="text-2xl" aria-hidden>{e}</span><span className="flex-1">{t}</span>›</button></li>)}</ul>{!pro && owner && <p className="mt-6 rounded-2xl bg-black/5 p-4 text-sm text-black/70">{l("Duka Pro inaongeza: viatu bila kikomo, maduka mengi, kodi za punguzo, maoni, mauzo, toleo, jarida na wasaidizi.", "Duka Pro adds: unlimited shoes, more locations, promo codes, reviews, sales report, drops, journal and helpers.")}</p>}</>;
}

function Look({ back }: Go) {
  const { l, d } = useDuka(); const { busy, save } = useSave(); const s = d.settings;
  const [f, setF] = useState({ name: s.name, tagline: s.tagline, city: s.city, accent: s.accent, logo_url: s.logo_url, hero_product_id: s.hero_product_id ?? "", announcements: [...s.announcements, "", "", ""].slice(0, 3) });
  const logo = async (file?: File) => { if (!file) return; await save(async () => { const bmp = await createImageBitmap(file); const k = Math.min(1, 600 / bmp.width); const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height); const b = await new Promise<Blob>((r, x) => c.toBlob((y) => (y ? r(y) : x()), "image/png")); const form = new FormData(); form.set("photo", b, "logo.png"); const r = await uploadPhoto(form); if (r.ok) { setF((x) => ({ ...x, logo_url: r.data })); return saveSettings({ logo_url: r.data }); } return r; }); };
  return (
    <Frame title={l("Muonekano", "Look")} back={back}>
      <Field label={l("Jina la duka", "Shop name")} max={14} value={f.name}><Text value={f.name} set={(name) => setF({ ...f, name })} max={14} /></Field>
      <Field label={l("Kauli mbiu", "Slogan")} max={40} value={f.tagline}><Text value={f.tagline} set={(tagline) => setF({ ...f, tagline })} max={40} ph={l("mf. Tembea tofauti", "e.g. Walk different")} /></Field>
      <Field label={l("Mji", "City")}><Text value={f.city} set={(city) => setF({ ...f, city })} max={40} /></Field>
      <div><p className="text-lg font-bold">{l("Nembo", "Logo")}</p><p className="mb-2 text-black/65">{l("Yenye uwazi nyuma na rangi nyeupe inaonekana vizuri. Bila nembo, jina linaonyeshwa.", "White with a clear background looks best. Without one, your name is shown.")}</p><div className="flex items-center gap-3">{f.logo_url && <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={f.logo_url} alt="" className="h-16 rounded-xl bg-ink p-2" /><button onClick={() => { setF({ ...f, logo_url: "" }); save(() => saveSettings({ logo_url: "" })); }} className="min-h-11 font-semibold text-danger underline">{l("Ondoa", "Remove")}</button></>}<label className="flex min-h-12 cursor-pointer items-center rounded-2xl bg-white px-5 font-semibold shadow-sm">{l("Chagua nembo", "Choose logo")}<input type="file" accept="image/*" className="sr-only" onChange={(e) => logo(e.target.files?.[0])} /></label></div></div>
      <fieldset><legend className="mb-2 text-lg font-bold">{l("Rangi ya duka", "Shop colour")}</legend><div className="flex gap-3">{(Object.keys(PALETTES) as Accent[]).map((a) => <button key={a} aria-label={a} aria-pressed={f.accent === a} onClick={() => setF({ ...f, accent: a })} className={`h-14 w-14 rounded-full ${f.accent === a ? "ring-4 ring-ink ring-offset-2 ring-offset-cream" : ""}`} style={{ background: PALETTES[a][0] }} />)}</div></fieldset>
      <Field label={l("Kiatu cha ukurasa wa mbele", "Front page shoe")} help={l("Chenye picha nzuri na rangi nyingi.", "One with great photos and several colours.")}><select value={f.hero_product_id} onChange={(e) => setF({ ...f, hero_product_id: e.target.value })} className={input}><option value="">{l("Kipya zaidi (yenyewe)", "Newest (automatic)")}</option>{d.products.filter((p) => p.status === "live").map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
      <div className="space-y-3"><p className="text-lg font-bold">{l("Matangazo ya juu", "Top announcements")}</p>{f.announcements.map((a, i) => <Text key={i} value={a} set={(v) => setF({ ...f, announcements: f.announcements.map((x, n) => (n === i ? v : x)) })} max={60} ph={i === 0 ? l("mf. Usafiri bure Dar es Salaam", "e.g. Free delivery in Dar es Salaam") : ""} />)}</div>
      <button disabled={busy || !f.name.trim()} onClick={() => save(() => saveSettings(f))} className={orange}>{l("Hifadhi", "Save")}</button>
    </Frame>
  );
}

function Contact({ back }: Go) {
  const { l, d } = useDuka(); const { busy, save } = useSave(); const s = d.settings;
  const [f, setF] = useState({ whatsapp: s.whatsapp, email: s.email, instagram: s.instagram, tiktok: s.tiktok, facebook: s.facebook });
  const link = (v: string, site: string) => { const x = v.trim(); if (!x || /^https:\/\//.test(x)) return x; const h = x.replace(/^http:\/\//, "").replace(/^@/, ""); return h.includes(".com") ? `https://${h}` : `https://www.${site}.com/${site === "tiktok" ? "@" : ""}${h}`; };
  return (
    <Frame title="WhatsApp" back={back}>
      <Field label={l("Namba ya WhatsApp ya duka", "Shop's WhatsApp number")} help={l("Oda zote zinakuja hapa.", "All orders come here.")}><Text value={f.whatsapp} set={(whatsapp) => setF({ ...f, whatsapp })} max={20} mode="tel" ph="0712 345 678" /></Field>
      {f.whatsapp && <a href={waLink(f.whatsapp.replace(/\D/g, "").replace(/^0/, "255"), "Test")} target="_blank" rel="noreferrer" className={`${big} bg-[#25d366]`}>{l("Jaribu namba hii", "Test this number")}</a>}
      <Field label={l("Barua pepe", "Email")}><Text value={f.email} set={(email) => setF({ ...f, email })} max={80} type="email" mode="email" /></Field>
      {(["instagram", "tiktok", "facebook"] as const).map((k) => <Field key={k} label={k[0].toUpperCase() + k.slice(1)}><Text value={f[k]} set={(v) => setF({ ...f, [k]: v })} max={120} ph="@duka" /></Field>)}
      <button disabled={busy} onClick={() => save(() => saveSettings({ ...f, instagram: link(f.instagram, "instagram"), tiktok: link(f.tiktok, "tiktok"), facebook: link(f.facebook, "facebook") }))} className={orange}>{l("Hifadhi", "Save")}</button>
    </Frame>
  );
}

function StoresEdit({ back }: Go) {
  const { l, lang, d, pro } = useDuka(); const { busy, save } = useSave();
  const [e, setE] = useState<(Omit<StoreLoc, "id" | "lat" | "lng"> & { id?: string; lat: number | null; lng: number | null }) | null>(null);
  const [msg, setMsg] = useState(""), [link, setLink] = useState(""), [del, setDel] = useState<StoreLoc | null>(null);
  const t = words[lang];
  const paste = (v: string) => { setLink(v); const m = v.match(/(?:!3d|@|q=|query=|ll=|^)\s*(-?\d{1,2}\.\d+)(?:!4d|\s*,\s*|%2C)(-?\d{1,3}\.\d+)/); if (m && e) { setE({ ...e, lat: Number(m[1]), lng: Number(m[2]) }); setMsg(""); } else if (v.length > 12) setMsg(l("Kiungo kifupi hakina mahali. Kifungue, kisha nakili kiungo kirefu, au weka alama kwenye ramani.", "Short links don't hold the place. Open it and copy the long link, or tap the map.")); };
  if (e) return (
    <Frame title={e.id ? e.name : l("Duka jipya", "New location")} back={() => setE(null)}>
      <Field label={l("Jina", "Name")}><Text value={e.name} set={(name) => setE({ ...e, name })} max={40} ph={l("mf. Duka la Kariakoo", "e.g. Kariakoo shop")} /></Field>
      <Field label={l("Anwani", "Address")}><Text value={e.address} set={(address) => setE({ ...e, address })} max={160} ph={l("Mtaa, jengo, ghorofa", "Street, building, floor")} /></Field>
      <Field label={l("Alama iliyo karibu", "Landmark")}><Text value={e.directions} set={(directions) => setE({ ...e, directions })} max={160} ph={l("mf. Mkabala na soko", "e.g. Opposite the market")} /></Field>
      <Field label={l("Simu ya duka", "Shop phone")}><Text value={e.phone} set={(phone) => setE({ ...e, phone })} max={20} mode="tel" /></Field>
      <div className={box}><p className="text-lg font-bold">📍 {e.lat == null ? l("Duka liko wapi?", "Where is the shop?") : l("Alama imewekwa ✓", "Pin placed ✓")}</p><p className="mb-3 text-black/65">{l("Ukiwa dukani bonyeza hapa, au gusa ramani.", "If you're in the shop press this, or tap the map.")}</p>
        <button onClick={async () => { setMsg(t.locating); try { const p = await locate(); setE((x) => x && { ...x, lat: p.lat, lng: p.lng }); setMsg(""); } catch { setMsg(t.noLocation); } }} className={black}>⌖ {l("Nipo dukani sasa", "I'm in the shop now")}</button>
        {msg && <p role="status" className="mt-2 font-semibold">{msg}</p>}
        <StreetMap words={t} pin={e.lat == null ? null : ({ lat: e.lat, lng: e.lng! } as Spot)} onPin={(p) => setE((x) => x && { ...x, lat: p.lat, lng: p.lng })} className="mt-3 h-72" />
        <div className="mt-3"><Text value={link} set={paste} max={600} ph={l("Au bandika kiungo cha Google Maps", "Or paste a Google Maps link")} /></div></div>
      <div className={box}><p className="mb-3 text-lg font-bold">{l("Saa za kufungua", "Opening hours")}</p>{DAYS.map((k, i) => { const h = (e.hours as Hours)[k]; return <div key={k} className="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 py-2"><label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={!!h} onChange={(x) => setE({ ...e, hours: { ...e.hours, [k]: x.target.checked ? ["09:00", "18:00"] : null } })} className="h-6 w-6 accent-ink" />{t.dayNames[i]}</label>{h ? <span className="flex items-center gap-1">{[0, 1].map((n) => <input key={n} type="time" aria-label={`${t.dayNames[i]} ${n ? l("kufunga", "close") : l("kufungua", "open")}`} value={h[n]} onChange={(x) => setE({ ...e, hours: { ...e.hours, [k]: n ? [h[0], x.target.value] : [x.target.value, h[1]] } })} className="min-h-11 rounded-xl border-2 border-black/15 px-2" />)}</span> : <span className="text-black/65">{t.closed}</span>}</div>; })}</div>
      <button disabled={busy || !e.name.trim() || e.lat == null} onClick={async () => { if (await save(() => saveRow("store", e))) setE(null); }} className={orange}>{l("Hifadhi", "Save")}</button>
      {e.lat == null && <p className="text-center text-black/65">{l("Weka alama kwenye ramani kwanza.", "Place the pin first.")}</p>}
    </Frame>
  );
  return (
    <Frame title={l("Duka liko wapi", "Shop location")} back={back}>
      {d.stores.map((s) => <div key={s.id} className={box}><p className="text-xl font-bold">{s.name}</p><p className="text-black/70">{s.address}</p><div className="mt-3 grid grid-cols-2 gap-3"><button onClick={() => setE(s)} className={`${big} bg-black/5`}>✏️ {l("Badilisha", "Change")}</button><button onClick={() => setDel(s)} className={`${big} bg-black/5 text-danger`}>🗑️ {l("Futa", "Delete")}</button></div></div>)}
      {(pro || !d.stores.length) && <button onClick={() => { setMsg(""); setLink(""); setE({ name: "", address: "", directions: "", phone: "", lat: null, lng: null, hours: Object.fromEntries(DAYS.map((k) => [k, k === "sun" ? null : ["09:00", "18:00"]])) as Hours }); }} className={orange}>+ {l("Ongeza duka", "Add location")}</button>}
      {del && <Ask title={l(`Futa ${del.name}?`, `Delete ${del.name}?`)} yes={l("Ndiyo, futa", "Yes, delete")} no={l("Hapana", "No")} onNo={() => setDel(null)} onYes={async () => { await save(() => deleteRow("store", del.id), l("Imefutwa", "Deleted")); setDel(null); }} />}
    </Frame>
  );
}

function Delivery({ back }: Go) {
  const { l, d } = useDuka(); const { busy, save } = useSave(); const s = d.settings;
  const [z, setZ] = useState<Partial<Zone> | null>(null);
  const [f, setF] = useState({ free_delivery_over: s.free_delivery_over, return_days: s.return_days, guarantee: s.guarantee });
  return (
    <Frame title={l("Usafiri", "Delivery")} back={back}>
      {d.zones.map((x) => z?.id === x.id ? null : <div key={x.id} className={`${box} flex items-center gap-3`}><div className="min-w-0 flex-1"><p className="text-lg font-bold">{x.name}</p><p className="text-black/70">{x.fee ? money(x.fee) : l("Bure", "Free")}{x.eta && ` · ${x.eta}`}</p></div><button onClick={() => setZ(x)} aria-label={l("Badilisha", "Change")} className="h-12 w-12 rounded-full bg-black/5">✏️</button><button disabled={busy} onClick={() => save(() => deleteRow("zone", x.id), l("Imefutwa", "Deleted"))} aria-label={l("Futa", "Delete")} className="h-12 w-12 rounded-full bg-black/5">🗑️</button></div>)}
      {z ? <div className={`${box} space-y-4`}><Field label={l("Eneo", "Area")}><Text value={z.name ?? ""} set={(name) => setZ({ ...z, name })} max={60} ph={l("mf. Kinondoni", "e.g. Kinondoni")} /></Field><Field label={l("Gharama", "Fee")} help={l("Acha wazi kama ni bure", "Leave empty if free")}><Money value={z.fee ?? 0} set={(fee) => setZ({ ...z, fee })} ph="0" /></Field><Field label={l("Muda", "How long")}><Text value={z.eta ?? ""} set={(eta) => setZ({ ...z, eta })} max={40} ph={l("mf. Siku hiyo hiyo", "e.g. Same day")} /></Field><div className="grid grid-cols-2 gap-3"><button onClick={() => setZ(null)} className={`${big} bg-black/5`}>{l("Acha", "Cancel")}</button><button disabled={busy || !z.name?.trim()} onClick={async () => { if (await save(() => saveRow("zone", { ...z, fee: z.fee ?? 0 }))) setZ(null); }} className={orange}>{l("Hifadhi", "Save")}</button></div></div> : <button onClick={() => setZ({})} className={pale}>+ {l("Ongeza eneo", "Add area")}</button>}
      <div className={`${box} space-y-4`}><Field label={l("Usafiri bure oda ikizidi", "Free delivery when order is over")} help={l("Acha wazi kama hakuna", "Leave empty for none")}><Money value={f.free_delivery_over} set={(free_delivery_over) => setF({ ...f, free_delivery_over })} ph="" /></Field><Field label={l("Siku za kubadilisha", "Days to exchange")}><Text value={String(f.return_days || "")} set={(v) => setF({ ...f, return_days: Math.min(365, Number(v.replace(/\D/g, ""))) })} max={3} mode="numeric" ph="0" /></Field><Field label={l("Dhamana", "Guarantee")}><Text value={f.guarantee} set={(guarantee) => setF({ ...f, guarantee })} max={60} ph={l("mf. Dhamana ya soli miezi 6", "e.g. 6-month sole guarantee")} /></Field><button disabled={busy} onClick={() => save(() => saveSettings(f))} className={orange}>{l("Hifadhi", "Save")}</button></div>
    </Frame>
  );
}

function Types({ back }: Go) {
  const { l, d } = useDuka(); const { busy, save } = useSave();
  const [e, setE] = useState<{ id?: string; name: string; name_sw: string } | null>(null);
  return <Frame title={l("Aina za viatu", "Shoe types")} back={back}>
    {d.categories.map((c) => { const n = d.products.filter((p) => p.category_id === c.id).length; return <div key={c.id} className={`${box} flex items-center gap-3`}><div className="flex-1"><p className="text-lg font-bold">{c.name}{c.name_sw && c.name_sw !== c.name && ` / ${c.name_sw}`}</p><p className="text-black/65">{l(`viatu ${n}`, n === 1 ? "1 shoe" : `${n} shoes`)}</p></div><button onClick={() => setE(c)} aria-label={l("Badilisha", "Change")} className="h-12 w-12 rounded-full bg-black/5">✏️</button>{!n && <button disabled={busy} onClick={() => save(() => deleteRow("category", c.id), l("Imefutwa", "Deleted"))} aria-label={l("Futa", "Delete")} className="h-12 w-12 rounded-full bg-black/5">🗑️</button>}</div>; })}
    {e ? <div className={`${box} space-y-4`}><Field label="English"><Text value={e.name} set={(name) => setE({ ...e, name })} max={18} ph="Boots" /></Field><Field label="Kiswahili"><Text value={e.name_sw} set={(name_sw) => setE({ ...e, name_sw })} max={18} ph="Buti" /></Field><div className="grid grid-cols-2 gap-3"><button onClick={() => setE(null)} className={`${big} bg-black/5`}>{l("Acha", "Cancel")}</button><button disabled={busy || !e.name.trim()} onClick={async () => { if (await save(() => saveRow("category", e))) setE(null); }} className={orange}>{l("Hifadhi", "Save")}</button></div></div> : <button onClick={() => setE({ name: "", name_sw: "" })} className={pale}>+ {l("Ongeza aina", "Add type")}</button>}
  </Frame>;
}

function Pages({ back }: Go) {
  const { l, lang, d } = useDuka(); const { busy, save } = useSave();
  const [p, setP] = useState<Page | null>(null);
  if (p) return <Frame title={p.title} back={() => setP(null)}><p className="text-black/65">{l("Mstari mtupu = aya mpya. Anza na ## kwa kichwa, au - kwa orodha.", "Empty line = new paragraph. Start with ## for a heading, or - for a list.")}</p><Field label="Kiswahili"><Text value={p.title_sw} set={(title_sw) => setP({ ...p, title_sw })} max={40} /></Field><Text value={p.body_sw} set={(body_sw) => setP({ ...p, body_sw })} max={8000} rows={9} /><Field label="English"><Text value={p.title} set={(title) => setP({ ...p, title })} max={40} /></Field><Text value={p.body} set={(body) => setP({ ...p, body })} max={8000} rows={9} /><button disabled={busy || !p.title.trim()} onClick={async () => { if (await save(() => saveRow("page", p))) setP(null); }} className={orange}>{l("Hifadhi", "Save")}</button></Frame>;
  return <Frame title={l("Kurasa za msaada", "Help pages")} back={back}>{d.pages.map((x) => <button key={x.slug} onClick={() => setP(x)} className="flex min-h-16 w-full items-center justify-between rounded-2xl bg-white px-5 text-left text-lg font-semibold shadow-sm">{(lang === "sw" && x.title_sw) || x.title}<span>✏️</span></button>)}</Frame>;
}

function Promos({ back }: Go) {
  const { l, d } = useDuka(); const { busy, save } = useSave();
  const blank = { code: "", percent: "10", amount: 0, min_total: 0, ends_at: "", max_uses: "", once_per_phone: true, active: true };
  const [p, setP] = useState<typeof blank | null>(null);
  const toggle = (c: Promo) => save(() => saveRow("promo", { ...c, active: !c.active }));
  return <Frame title={l("Kodi za punguzo", "Promo codes")} back={back}>
    {d.promos.map((c) => <div key={c.code} className={box}><div className="flex items-center justify-between"><p className="font-display text-2xl tracking-wider">{c.code}</p><span className="font-bold">{c.percent ? `-${c.percent}%` : `-${money(c.amount!)}`}</span></div><p className="text-black/65">{l(`Imetumika mara ${c.uses}`, `Used ${c.uses} times`)}{c.max_uses && ` / ${c.max_uses}`}{d.settings.welcome_code === c.code && ` · ${l("kodi ya kukaribisha", "welcome code")}`}</p><div className="mt-3 grid grid-cols-2 gap-2"><button disabled={busy} onClick={() => toggle(c)} className={`${big} bg-black/5 !text-base`}>{c.active ? l("Simamisha", "Pause") : l("Washa", "Turn on")}</button><button disabled={busy} onClick={() => save(() => saveSettings({ welcome_code: d.settings.welcome_code === c.code ? "" : c.code }))} className={`${big} bg-black/5 !text-base`}>{d.settings.welcome_code === c.code ? l("Si ya kukaribisha", "Not welcome code") : l("Iwe ya kukaribisha", "Welcome code")}</button></div></div>)}
    {p ? <div className={`${box} space-y-4`}><Field label={l("Kodi", "Code")}><Text value={p.code} set={(v) => setP({ ...p, code: v.toUpperCase().replace(/[^A-Z0-9]/g, "") })} max={16} ph="KARIBU10" /></Field><Field label={l("Asilimia %", "Percent %")}><Text value={p.percent} set={(v) => setP({ ...p, percent: v.replace(/\D/g, ""), amount: 0 })} max={2} mode="numeric" /></Field><Field label={l("au kiasi", "or amount")}><Money value={p.amount} set={(amount) => setP({ ...p, amount, percent: amount ? "" : p.percent })} ph="" /></Field><Field label={l("Oda ianzie", "Minimum order")}><Money value={p.min_total} set={(min_total) => setP({ ...p, min_total })} ph="" /></Field><Field label={l("Mwisho", "Ends")}><input type="datetime-local" value={localTime(p.ends_at)} onChange={(x) => setP({ ...p, ends_at: fromLocal(x.target.value) })} className={input} /></Field><Field label={l("Mara ngapi kwa jumla", "Total uses")}><Text value={p.max_uses} set={(v) => setP({ ...p, max_uses: v.replace(/\D/g, "") })} max={5} mode="numeric" /></Field><label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" checked={p.once_per_phone} onChange={(x) => setP({ ...p, once_per_phone: x.target.checked })} className="h-6 w-6 accent-ink" />{l("Mara moja kwa kila simu", "Once per phone")}</label><div className="grid grid-cols-2 gap-3"><button onClick={() => setP(null)} className={`${big} bg-black/5`}>{l("Acha", "Cancel")}</button><button disabled={busy || p.code.length < 3 || (!Number(p.percent) && !p.amount) || Number(p.percent) > 90} onClick={async () => { if (await save(() => saveRow("promo", { ...p, percent: p.amount ? "" : p.percent, amount: p.amount || "" }))) setP(null); }} className={orange}>{l("Hifadhi", "Save")}</button></div></div> : <button onClick={() => setP(blank)} className={pale}>+ {l("Kodi mpya", "New code")}</button>}
  </Frame>;
}

function Drop({ back }: Go) {
  const { l, d } = useDuka(); const { busy, save } = useSave();
  const [f, setF] = useState({ drop_title: d.settings.drop_title, drop_at: d.settings.drop_at ?? "" });
  return <Frame title={l("Toleo lijalo", "Next drop")} back={back}><p className="text-black/70">{l("Saa inayohesabu kurudi nyuma kwenye ukurasa wa mbele. Inaondoka yenyewe muda ukifika.", "A countdown on your front page. It disappears by itself when the time comes.")}</p><Field label={l("Kichwa", "Title")} max={40} value={f.drop_title}><Text value={f.drop_title} set={(drop_title) => setF({ ...f, drop_title })} max={40} /></Field><Field label={l("Lini", "When")}><input type="datetime-local" value={localTime(f.drop_at)} onChange={(e) => setF({ ...f, drop_at: fromLocal(e.target.value) })} className={input} /></Field><button disabled={busy} onClick={() => save(() => saveSettings(f))} className={orange}>{l("Hifadhi", "Save")}</button>{d.settings.drop_at && <button disabled={busy} onClick={() => { setF({ drop_title: "", drop_at: "" }); save(() => saveSettings({ drop_title: "", drop_at: "" })); }} className={pale}>{l("Ondoa", "Remove")}</button>}</Frame>;
}

function Reviews({ back }: Go) {
  const { l, d } = useDuka(); const { busy, save } = useSave();
  return <Frame title={l("Maoni ya wateja", "Customer reviews")} back={back}>{!d.reviews.length && <p className={`${box} text-center`}>{l("Bado hakuna maoni. Wateja wa oda zilizofika wanaweza kutoa.", "No reviews yet. Customers with delivered orders can write one.")}</p>}{d.reviews.map((r) => <div key={r.id} className={box}><p className="font-bold">{"★".repeat(r.rating)} · {r.name}</p><p className="text-sm text-black/65">{r.product}</p><p className="mt-2 break-words text-lg">{r.body}</p><div className="mt-3 grid grid-cols-2 gap-3">{r.status !== "approved" && <button disabled={busy} onClick={() => save(() => setReview(r.id, "approved"))} className={black}>✓ {l("Onyesha", "Show")}</button>}{r.status !== "hidden" && <button disabled={busy} onClick={() => save(() => setReview(r.id, "hidden"))} className={`${big} bg-black/5`}>{l("Ficha", "Hide")}</button>}</div></div>)}</Frame>;
}

function Posts({ back }: Go) {
  const { l, d } = useDuka(); const { busy, save } = useSave();
  const [p, setP] = useState<Partial<Post> | null>(null), [del, setDel] = useState<Post | null>(null);
  const photo = async (file?: File) => { if (!file || !p) return; await save(async () => { const s = await prepare(file, "fill"); const form = new FormData(); form.set("photo", s.blob, "p.jpg"); const r = await uploadPhoto(form); if (r.ok) setP((x) => ({ ...x, image: r.data })); return r; }, l("Picha imewekwa ✓", "Photo added ✓")); };
  if (p) return <Frame title={l("Makala", "Article")} back={() => setP(null)}><Field label={l("Kichwa", "Title")} max={80} value={p.title ?? ""}><Text value={p.title ?? ""} set={(title) => setP({ ...p, title })} max={80} /></Field><Field label={l("Utangulizi mfupi", "Short intro")}><Text value={p.excerpt ?? ""} set={(excerpt) => setP({ ...p, excerpt })} max={160} rows={2} /></Field><Field label={l("Maandishi", "Text")} help={l("Mstari mtupu = aya mpya. ## kwa kichwa.", "Empty line = new paragraph. ## for a heading.")}><Text value={p.body ?? ""} set={(body) => setP({ ...p, body })} max={10000} rows={12} /></Field><div className="flex items-center gap-3">{p.image && <>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={p.image} alt="" className="h-20 w-20 rounded-xl object-cover" /></>}<label className="flex min-h-12 cursor-pointer items-center rounded-2xl bg-white px-5 font-semibold shadow-sm">{l("Chagua picha", "Choose photo")}<input type="file" accept="image/*" className="sr-only" onChange={(e) => photo(e.target.files?.[0])} /></label></div><label className="flex min-h-11 items-center gap-3 text-lg font-semibold"><input type="checkbox" checked={!!p.live} onChange={(e) => setP({ ...p, live: e.target.checked })} className="h-6 w-6 accent-ink" />{l("Ionekane dukani", "Show in the shop")}</label><button disabled={busy || !p.title?.trim()} onClick={async () => { if (await save(() => saveRow("post", p))) setP(null); }} className={orange}>{l("Hifadhi", "Save")}</button></Frame>;
  return <Frame title={l("Jarida", "Journal")} back={back}>{d.posts.map((x) => <div key={x.id} className={`${box} flex items-center gap-3`}><button onClick={() => setP(x)} className="min-h-12 flex-1 text-left text-lg font-bold">{x.title}{!x.live && <span className="ml-2 text-sm font-normal text-black/65">({l("rasimu", "draft")})</span>}</button><button onClick={() => setDel(x)} aria-label={l("Futa", "Delete")} className="h-12 w-12 rounded-full bg-black/5">🗑️</button></div>)}<button onClick={() => setP({ live: true })} className={pale}>+ {l("Makala mpya", "New article")}</button>{del && <Ask title={l("Futa makala hii?", "Delete this article?")} text={del.title} yes={l("Ndiyo, futa", "Yes, delete")} no={l("Hapana", "No")} onNo={() => setDel(null)} onYes={async () => { await save(() => deleteRow("post", del.id), l("Imefutwa", "Deleted")); setDel(null); }} />}</Frame>;
}

function SalesView({ back }: Go) {
  const { l, bad } = useDuka();
  const [s, setS] = useState<Sales | null>(null), [days, setDays] = useState(0);
  const load = async (n: number) => { setDays(n); const r = await getSales(n); if (r.ok) setS(r.data); else bad(r.error); };
  const top = Math.max(1, ...(s?.days.map((x) => x.total) ?? []));
  const tile = (k: string, v: string) => <div className={box}><p className="text-sm text-black/65">{k}</p><p className="text-xl font-bold">{v}</p></div>;
  return <Frame title={l("Mauzo", "Sales")} back={back}><div className="grid grid-cols-3 gap-2">{[7, 30, 90].map((n) => <button key={n} aria-pressed={days === n} onClick={() => load(n)} className={`min-h-12 rounded-2xl font-semibold ${days === n ? "bg-ink text-white" : "bg-white"}`}>{l(`Siku ${n}`, `${n} days`)}</button>)}</div>
    {!s ? <p className="text-center text-black/65">{l("Chagua kipindi.", "Pick a period.")}</p> : <><div className="grid grid-cols-2 gap-3">{tile(l("Mauzo", "Sales"), money(s.total))}{tile(l("Haijalipwa", "Not yet paid"), money(s.unpaid))}{tile(l("Oda", "Orders"), String(s.orders))}{tile(l("Jozi", "Pairs"), String(s.pairs))}</div>
      {s.days.length > 0 && <div className={box}><p className="mb-3 font-bold">{l("Kwa siku", "By day")}</p><ul className="space-y-1.5 text-sm">{s.days.slice(-14).map((x) => <li key={x.day} className="grid grid-cols-[3.2rem_1fr_auto] items-center gap-2"><span>{x.day.slice(8)}/{x.day.slice(5, 7)}</span><span className="h-5 rounded bg-black/5"><span className="block h-full rounded bg-accent" style={{ width: `${(x.total / top) * 100}%` }} /></span><span className="tabular-nums">{x.total.toLocaleString("en-US")}</span></li>)}</ul></div>}
      {s.top.length > 0 && <div className={box}><p className="mb-2 font-bold">{l("Vinavyouzika zaidi", "Best sellers")}</p><ol className="space-y-2">{s.top.map((x) => <li key={x.name} className="flex justify-between gap-3"><span className="min-w-0 break-words">{x.name}</span><b className="shrink-0">× {x.pairs}</b></li>)}</ol></div>}<p className="text-sm text-black/65">{l("Oda zilizothibitishwa tu.", "Confirmed orders only.")}</p></>}</Frame>;
}

function People({ back }: Go) {
  const { l, d } = useDuka();
  const kind = { restock: l("Anasubiri", "Waiting for"), drop: l("Toleo", "Drop"), news: l("Habari", "News") };
  return <Frame title={l("Wanaosubiri taarifa", "People waiting")} back={back}>{!d.subscribers.length && <p className={`${box} text-center`}>{l("Bado hakuna mtu.", "Nobody yet.")}</p>}{d.subscribers.map((s) => { const back = s.kind === "restock" && (s.stock ?? 0) > 0; return <div key={s.contact + s.kind + s.wants} className={`${box} flex items-center gap-3`}><div className="min-w-0 flex-1"><p className="break-all font-bold">{s.contact.includes("@") ? s.contact : `+${s.contact}`}</p><p className="text-black/65">{kind[s.kind]}{s.wants && `: ${s.wants}`}{back && <b className="text-[#17603c]"> · {l("imerudi!", "back in stock!")}</b>}</p></div>{!s.contact.includes("@") && <a href={waLink(s.contact, back ? `${d.settings.name}: ${s.wants} ${l("imerudi dukani!", "is back in stock!")}` : "")} target="_blank" rel="noreferrer" className="flex min-h-12 items-center rounded-full bg-[#25d366] px-4 font-semibold">WhatsApp</a>}</div>; })}</Frame>;
}

function Team({ back }: Go) {
  const { l, d, me } = useDuka(); const { busy, save } = useSave();
  const [email, setEmail] = useState(""), [pw, setPw] = useState(""), [del, setDel] = useState<string | null>(null);
  return <Frame title={l("Wasaidizi", "Helpers")} back={back}><p className="text-black/70">{l("Msaidizi anaweza kuongeza viatu na kushughulikia oda. Hawezi kubadilisha mipangilio ya duka.", "A helper can add shoes and handle orders. They can't change shop settings.")}</p>{d.staff.map((s) => <div key={s.user_id} className={`${box} flex items-center gap-3`}><div className="min-w-0 flex-1"><p className="break-all font-bold">{s.email}</p><p className="text-black/65">{s.role === "owner" ? l("Mmiliki", "Owner") : l("Msaidizi", "Helper")}</p></div>{s.user_id !== me.user_id && <button onClick={() => setDel(s.user_id)} aria-label={l("Ondoa", "Remove")} className="h-12 w-12 rounded-full bg-black/5">🗑️</button>}</div>)}<div className={`${box} space-y-4`}><Field label={l("Barua pepe ya msaidizi", "Helper's email")}><Text value={email} set={setEmail} max={80} type="email" mode="email" /></Field><Field label={l("Nenosiri la kuanzia", "Starting password")} help={l("Herufi 8 au zaidi", "8 characters or more")}><input type="text" autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} className={input} /></Field><button disabled={busy || !email || pw.length < 8} onClick={async () => { if (await save(() => addHelper(email, pw))) { setEmail(""); setPw(""); } }} className={orange}>{l("Ongeza msaidizi", "Add helper")}</button></div>{del && <Ask title={l("Mwondoe msaidizi huyu?", "Remove this helper?")} yes={l("Ndiyo", "Yes")} no={l("Hapana", "No")} onNo={() => setDel(null)} onYes={async () => { await save(() => deleteRow("staff", del), l("Ameondolewa", "Removed")); setDel(null); }} />}</Frame>;
}

function Account({ back }: Go) {
  const { l, owner, bad, d } = useDuka(); const { busy, save } = useSave();
  const [pw, setPw] = useState("");
  const down = (name: string, text: string, type: string) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const day = new Date().toISOString().slice(0, 10);
  const get = async (csv: boolean) => {
    const r = await getExport(); if (!r.ok) return bad(r.error);
    if (!csv) return down(`duka-${day}.json`, JSON.stringify(r.data, null, 1), "application/json");
    down(`oda-${day}.csv`, toCsv([["Number", "Date", "Status", "Paid", "Name", "Phone", "Where", "Items", "Total"], ...r.data.orders.map((o) => [o.number, o.created_at.slice(0, 16), o.status, o.paid ? "yes" : "no", o.name, o.phone, o.method === "pickup" ? o.store?.name ?? "" : [o.zone_name, o.address].join(" "), o.items.map((i) => `${i.name} ${i.colour} ${i.size} x${i.qty}`).join("; "), o.total])]), "text/csv");
  };
  return <Frame title={l("Nenosiri na nakala", "Password & backup")} back={back}><div className={`${box} space-y-4`}><Field label={l("Nenosiri jipya", "New password")} help={l("Herufi 8 au zaidi", "8 characters or more")}><input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className={input} /></Field><button disabled={busy || pw.length < 8} onClick={async () => { if (await save(() => changePassword(pw))) setPw(""); }} className={black}>{l("Badilisha nenosiri", "Change password")}</button></div>{owner && <div className={`${box} space-y-3`}><p className="text-lg font-bold">{l("Nakala ya duka", "Backup of your shop")}</p><p className="text-black/70">{d.settings.plan === "pro" ? l("Pakua nakala wakati wowote.", "Download a copy any time.") : l("Pakua kila wiki uitunze. Ina taarifa za wateja, usiitume kwa mtu.", "Download one every week and keep it. It holds customer details, so don't share it.")}</p><button onClick={() => get(false)} className={pale}>⬇ {l("Nakala kamili", "Full backup")}</button><button onClick={() => get(true)} className={pale}>⬇ {l("Oda (Excel)", "Orders (Excel)")}</button></div>}</Frame>;
}
