"use client";
import Icon from "./Icon";
import { useState } from "react";
import { uploadPhoto } from "@/lib/duka-actions";
import { cover, PALETTES } from "@/lib/format";
import type { Accent, Settings } from "@/lib/types";
import { originalWord, WORD_GROUPS } from "@/lib/words";
import Photo from "../Photo";
import { fromLocal, localTime } from "./Editor";
import { Field, input, Text, useDuka } from "./ui";

export type Draft = Partial<Settings>;
type Props = { id: string; s: Settings; set: (x: Draft) => void; open: (k: string | null) => void; go: (v: string) => void };

/** What opens when the owner taps something in their shop. */
export default function Panel({ id, s, set, open, go }: Props) {
  const { l } = useDuka();
  if (id.startsWith("go:")) {
    const to = id.slice(3), names: Record<string, string> = { "shop/types": l("Aina za viatu", "Shoe types"), "shop/pages": l("Kurasa za msaada", "Help pages"), "shop/stores": l("Duka liko wapi", "Shop location") };
    return <><p className="text-lg">{l("Hili linatoka kwenye:", "This comes from:")} <b>{names[to] ?? l("kiatu hiki", "this shoe")}</b></p><button type="button" onClick={() => go(to)} className="min-h-[56px] w-full rounded-2xl bg-ink font-bold text-white">{l("Fungua nibadilishe", "Open and change it")} →</button></>;
  }
  if (["name", "hero_word", "city", "tagline"].includes(id)) return <Name s={s} set={set} />;
  if (id === "announcements") return <><p className="text-black/65">{l("Maneno madogo yanayopita juu kabisa. Andika chochote unachotaka.", "The small words that slide across the very top. Write whatever you want.")}</p><Lines value={s.announcements} set={(announcements) => set({ announcements })} max={60} ideas={[l("Usafiri bure mjini", "Free delivery in town"), l("Agiza kwa WhatsApp", "Order on WhatsApp"), l("Viatu vipya kila Ijumaa", "New shoes every Friday")]} /></>;
  if (id === "strip") return <><p className="text-black/65">{l("Maneno makubwa yenye rangi chini ya kiatu cha mbele. Yakiwa hayapo, kauli mbiu inatumika.", "The big coloured words under the front shoe. If there are none, your slogan is used.")}</p><Lines value={s.strip} set={(strip) => set({ strip })} max={40} ideas={[s.tagline, l("Vaa vizuri", "Step out"), l("Ubora halisi", "Real quality")].filter(Boolean)} /></>;
  if (id === "colour") return <div className="grid grid-cols-5 gap-3">{(Object.keys(PALETTES) as Accent[]).map((a) => <button key={a} type="button" aria-label={a} aria-pressed={s.accent === a} onClick={() => set({ accent: a })} className={`grid aspect-square place-items-center rounded-2xl text-2xl transition active:scale-90 ${s.accent === a ? "ring-4 ring-ink ring-offset-2 ring-offset-cream" : ""}`} style={{ background: PALETTES[a][0], color: PALETTES[a][1] }}>{s.accent === a ? "✓" : ""}</button>)}</div>;
  if (id === "hero") return <HeroPick s={s} set={set} />;
  if (id === "parts") {
    const parts: [string, string][] = [["announce", l("Maneno yanayopita juu", "Moving words at the top")], ["strip", l("Maneno makubwa yanayopita", "Big moving words")], ["categories", l("Chagua aina", "Shop by type")], ["new", l("Viatu vipya", "New shoes")], ["journal", l("Jarida", "Journal")], ["visit", l("Tupo hapa", "Find us")], ["join", l("Jiunge (chini)", "Join the list (bottom)")]];
    return <ul className="space-y-2">{parts.map(([k, t]) => { const on = !s.hidden.includes(k); return <li key={k}><button type="button" role="switch" aria-checked={on} onClick={() => set({ hidden: on ? [...s.hidden, k] : s.hidden.filter((x) => x !== k) })} className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl bg-white px-4 text-left font-semibold shadow-sm">{t}<span aria-hidden className={`h-8 w-14 shrink-0 rounded-full p-1 transition ${on ? "bg-[#17603c]" : "bg-black/20"}`}><span className={`block h-6 w-6 rounded-full bg-white transition ${on ? "translate-x-6" : ""}`} /></span></button></li>; })}</ul>;
  }
  if (id === "drop_title") return <><Field label={l("Kichwa cha toleo lijalo", "Next drop title")} max={40} value={s.drop_title}><Text value={s.drop_title} set={(drop_title) => set({ drop_title })} max={40} /></Field><Field label={l("Lini", "When")}><input type="datetime-local" value={localTime(s.drop_at ?? "")} onChange={(e) => set({ drop_at: fromLocal(e.target.value) })} className={input} /></Field><button type="button" onClick={() => set({ drop_title: "", drop_at: "" })} className="min-h-11 font-semibold text-danger underline">{l("Ondoa sehemu hii", "Remove this section")}</button></>;
  if (id === "words") return <AllWords s={s} open={open} />;
  return <OneWord k={id} s={s} set={set} open={open} />;
}

function Name({ s, set }: Pick<Props, "s" | "set">) {
  const { l, bad, say } = useDuka();
  const [sending, setSending] = useState(false);
  const logo = async (file?: File) => {
    if (!file) return;
    setSending(true);
    try {
      const bmp = await createImageBitmap(file), k = Math.min(1, 600 / bmp.width), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      const b = await new Promise<Blob>((y, n) => c.toBlob((x) => (x ? y(x) : n()), "image/png"));
      const form = new FormData(); form.set("photo", b, "logo.png");
      const r = await uploadPhoto(form);
      if (r.ok) { set({ logo_url: r.data }); say(l("Nembo imewekwa. Bonyeza Hifadhi.", "Logo added. Press Save.")); } else bad(r.error);
    } catch { bad("bad_photo"); }
    setSending(false);
  };
  return <>
    <Field label={l("Jina la duka", "Shop name")} max={24} value={s.name} help={l("Linaonekana juu, chini, kwenye Google na kwenye ujumbe wa oda.", "Shows at the top, the bottom, on Google and in order messages.")}><Text value={s.name} set={(name) => set({ name })} max={24} /></Field>
    <Field label={l("Neno kubwa nyuma ya kiatu", "Big word behind the shoe")} max={24} value={s.hero_word} help={l("Acha wazi litumike jina la duka.", "Leave empty to use your shop name.")}><Text value={s.hero_word} set={(hero_word) => set({ hero_word })} max={24} ph={s.name} /></Field>
    <Field label={l("Kauli mbiu", "Slogan")} max={40} value={s.tagline}><Text value={s.tagline} set={(tagline) => set({ tagline })} max={40} ph={l("mf. Tembea tofauti", "e.g. Walk different")} /></Field>
    <Field label={l("Mji", "City")}><Text value={s.city} set={(city) => set({ city })} max={40} /></Field>
    <div>
      <p className="text-lg font-bold">{l("Nembo (si lazima)", "Logo (optional)")}</p>
      <p className="mb-2 text-black/65">{l("Nyeupe yenye uwazi nyuma inapendeza zaidi. Ikikosekana, jina linaonekana.", "White with a clear background looks best. Without one, your name shows.")}</p>
      <div className="flex flex-wrap items-center gap-3">
        {s.logo_url && <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.logo_url} alt="" className="h-16 rounded-xl bg-ink p-2" />
          <button type="button" onClick={() => set({ logo_url: "" })} className="min-h-11 font-semibold text-danger underline">{l("Ondoa", "Remove")}</button>
        </>}
        <label className="flex min-h-12 cursor-pointer items-center rounded-2xl bg-white px-5 font-semibold shadow-sm">{sending ? "…" : l("Chagua nembo", "Choose logo")}<input type="file" accept="image/*" disabled={sending} className="sr-only" onChange={(e) => logo(e.target.files?.[0])} /></label>
      </div>
    </div>
  </>;
}

function HeroPick({ s, set }: Pick<Props, "s" | "set">) {
  const { l, d } = useDuka();
  const list = d.products.filter((p) => p.status === "live" && p.colours.some((c) => c.images.length));
  return <><p className="text-black/65">{l("Utaona mabadiliko ukishahifadhi.", "You'll see the change once you save.")}</p>
    <div className="grid grid-cols-3 gap-3">
      <button type="button" aria-pressed={!s.hero_product_id} onClick={() => set({ hero_product_id: null })} className={`grid place-items-center rounded-2xl bg-white p-2 text-center text-sm font-semibold ${!s.hero_product_id ? "ring-4 ring-ink" : ""}`}>{l("Kipya zaidi, yenyewe", "Newest, automatic")}</button>
      {list.map((p) => { const c = p.colours.find((x) => x.images.length)!; return <button key={p.id} type="button" aria-pressed={s.hero_product_id === p.id} onClick={() => set({ hero_product_id: p.id })} className={`overflow-hidden rounded-2xl bg-white text-left ${s.hero_product_id === p.id ? "ring-4 ring-ink" : ""}`}><span className="relative block aspect-square" style={{ background: c.bg }}><Photo src={cover(c)} alt="" fill sizes="130px" className="object-cover" /></span><span className="block truncate p-2 text-xs font-semibold">{p.name}</span></button>; })}
    </div></>;
}

function AllWords({ s, open }: Pick<Props, "s" | "open">) {
  const { l, lang } = useDuka();
  const [q, setQ] = useState(""), [group, setGroup] = useState("");
  const find = q.trim().toLowerCase();
  const list = WORD_GROUPS.filter((g) => find || g.id === group).flatMap((g) => g.keys).filter((k) => !find || [originalWord("sw", k), originalWord("en", k), s.texts[k]?.sw, s.texts[k]?.en].some((x) => x?.toLowerCase().includes(find)));
  const rows = <ul className="mt-2 divide-y divide-black/5 overflow-hidden rounded-2xl bg-white">{list.map((k) => <li key={k}><button type="button" onClick={() => open(k)} className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left"><span className="min-w-0 flex-1 break-words">{s.texts[k]?.[lang] || originalWord(lang, k)}</span>{s.texts[k] && <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-ink">{l("yako", "yours")}</span>}<Icon n="edit" size={18} className="text-black/50" /></button></li>)}</ul>;
  return <>
    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={l("Tafuta neno, mf. Nunua", "Find a word, e.g. Buy")} aria-label={l("Tafuta neno", "Find a word")} className={input} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} />
    {!find && WORD_GROUPS.map((g) => <div key={g.id}><button type="button" aria-expanded={group === g.id} onClick={() => setGroup(group === g.id ? "" : g.id)} className="flex min-h-14 w-full items-center justify-between rounded-2xl bg-white px-4 text-left font-bold shadow-sm">{l(g.sw, g.en)}<span aria-hidden>{group === g.id ? "−" : "+"}</span></button>{group === g.id && rows}</div>)}
    {find && (list.length ? rows : <p className="text-center text-black/65">{l("Hakuna neno hilo.", "No such word.")}</p>)}
  </>;
}

function OneWord({ k, s, set, open }: { k: string } & Pick<Props, "s" | "set" | "open">) {
  const { l, lang } = useDuka();
  const mine = s.texts[k] ?? {}, number = originalWord("en", k).includes("{}");
  const max = Math.max(40, originalWord("en", k).length * 2);
  const without = () => { const t = { ...s.texts }; delete t[k]; return t; };
  const put = (x: "sw" | "en", v: string) => {
    const next = { ...mine }; if (v) next[x] = v; else delete next[x];
    set({ texts: next.en || next.sw ? { ...s.texts, [k]: next } : without() });
  };
  return <>
    {(lang === "sw" ? (["sw", "en"] as const) : (["en", "sw"] as const)).map((x) => <div key={x}>
      <Field label={x === "sw" ? "Kiswahili" : "English"} max={max} value={mine[x] ?? ""}><Text value={mine[x] ?? ""} set={(v) => put(x, v)} max={max} ph={originalWord(x, k)} rows={max > 80 ? 2 : undefined} /></Field>
      {number && mine[x] && !mine[x].includes("{}") && <p role="alert" className="mt-1 text-sm font-semibold text-danger">{l("Weka {} mahali pa namba, la sivyo maneno ya mwanzo yatatumika.", "Put {} where the number goes, or the original is used.")}</p>}
    </div>)}
    <p className="text-sm text-black/65">{l("Ukiacha wazi, maneno ya mwanzo yanatumika.", "Leave empty to use the original words.")}</p>
    <div className="flex flex-wrap gap-5">
      {s.texts[k] && <button type="button" onClick={() => set({ texts: without() })} className="min-h-11 font-semibold underline">↺ {l("Rudisha ya mwanzo", "Put the original back")}</button>}
      <button type="button" onClick={() => open("words")} className="min-h-11 font-semibold underline">{l("Maneno mengine", "Other words")}</button>
    </div>
  </>;
}

/** A short list the owner writes: add, remove, reorder. */
function Lines({ value, set, max, ideas }: { value: string[]; set: (v: string[]) => void; max: number; ideas: string[] }) {
  const { l } = useDuka();
  const move = (i: number, by: number) => { const v = [...value]; [v[i], v[i + by]] = [v[i + by], v[i]]; set(v); };
  const left = ideas.filter((x) => !value.includes(x));
  return <>
    <ul className="space-y-2">{value.map((v, i) => <li key={i} className="flex items-center gap-1 rounded-2xl bg-white p-1.5 shadow-sm"><input value={v} autoFocus={!v} maxLength={max} aria-label={l(`Maneno ${i + 1}`, `Words ${i + 1}`)} onChange={(e) => set(value.map((x, n) => (n === i ? e.target.value : x)))} className="min-h-12 min-w-0 flex-1 rounded-xl bg-transparent px-3 outline-none focus:bg-cream" placeholder={l("Andika hapa", "Write here")} /><span className="flex shrink-0 flex-col"><button type="button" disabled={!i} aria-label={l("Pandisha", "Move up")} onClick={() => move(i, -1)} className="h-8 w-9 disabled:opacity-20">↑</button><button type="button" disabled={i === value.length - 1} aria-label={l("Shusha", "Move down")} onClick={() => move(i, 1)} className="h-8 w-9 disabled:opacity-20">↓</button></span><button type="button" aria-label={l("Futa", "Delete")} onClick={() => set(value.filter((_, n) => n !== i))} className="grid h-11 w-11 shrink-0 place-items-center text-danger"><Icon n="trash" size={20} /></button></li>)}</ul>
    {value.length < 8 && <button type="button" onClick={() => set([...value, ""])} className="min-h-[56px] w-full rounded-2xl border-2 border-dashed border-black/25 font-bold">+ {l("Ongeza maneno", "Add words")}</button>}
    {left.length > 0 && value.length < 8 && <div><p className="mb-2 text-sm text-black/65">{l("Mawazo", "Ideas")}</p><div className="flex flex-wrap gap-2">{left.map((x) => <button key={x} type="button" onClick={() => set([...value.filter(Boolean), x])} className="min-h-10 rounded-full bg-black/5 px-4 text-sm font-semibold">+ {x}</button>)}</div></div>}
  </>;
}
