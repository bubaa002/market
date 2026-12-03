import { W } from "@/components/W";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SizeTable } from "@/components/ProductView";
import Rich from "@/components/Rich";
import { waLink } from "@/lib/format";
import { getBase, getLang, getWords } from "@/lib/shop";

type P = { params: Promise<{ slug: string }> };
async function load({ params }: P) {
  const [{ slug }, base, lang] = await Promise.all([params, getBase(), getLang()]);
  const p = base.pages.find((x) => x.slug === slug);
  return p && { slug, base, lang, title: (lang === "sw" && p.title_sw) || p.title, body: (lang === "sw" && p.body_sw) || p.body };
}
export async function generateMetadata(props: P): Promise<Metadata> { const d = await load(props); return d ? { title: d.title } : {}; }
export default async function Page(props: P) {
  const d = await load(props);
  if (!d) notFound();
  const t = (await getWords()), s = d.base.settings;
  return (
    <div className="wrap grid gap-10 pb-24 pt-10 lg:grid-cols-[240px_1fr]">
      <nav aria-label={t.help} className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:px-0">{d.base.pages.map((p) => <Link key={p.slug} href={`/help/${p.slug}`} aria-current={p.slug === d.slug ? "page" : undefined} className={`flex min-h-11 shrink-0 items-center rounded-full px-5 text-sm font-semibold ${p.slug === d.slug ? "bg-ink text-white" : "bg-black/5"}`}>{(d.lang === "sw" && p.title_sw) || p.title}</Link>)}</nav>
      <article className="max-w-2xl"><h1 data-go="shop/pages" className="h1 mb-8 break-words">{d.title}</h1><div data-go="shop/pages"><Rich text={d.body} /></div>{d.slug === "size-guide" && <div className="mt-8"><SizeTable /></div>}{s.whatsapp && <a href={waLink(s.whatsapp)} target="_blank" rel="noreferrer" className="btn-wa mt-10"><W k="askWa" /></a>}</article>
    </div>
  );
}
