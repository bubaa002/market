import type { Metadata } from "next";
import Track from "@/components/Track";
import { getLang } from "@/lib/shop";
import { words } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> { return { title: words[await getLang()].track, robots: { index: false } }; }
export default async function Page({ searchParams }: { searchParams: Promise<{ n?: string | string[] }> }) {
  const [sp, lang] = await Promise.all([searchParams, getLang()]);
  const t = words[lang];
  return <div className="wrap min-h-[70vh] pb-24 pt-10"><h1 className="h1">{t.trackTitle}</h1><p className="mb-8 mt-4 text-lg text-black/70">{t.trackHelp}</p><Track number={typeof sp.n === "string" ? sp.n.slice(0, 10) : ""} /></div>;
}
