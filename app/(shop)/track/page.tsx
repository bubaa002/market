import { W } from "@/components/W";
import type { Metadata } from "next";
import Track from "@/components/Track";
import { getWords } from "@/lib/shop";

export async function generateMetadata(): Promise<Metadata> { return { title: (await getWords()).track, robots: { index: false } }; }
export default async function Page({ searchParams }: { searchParams: Promise<{ n?: string | string[] }> }) {
  const sp = await searchParams;
  return <div className="wrap min-h-[70vh] pb-24 pt-10"><h1 className="h1"><W k="trackTitle" /></h1><p className="mb-8 mt-4 text-lg text-black/70"><W k="trackHelp" /></p><Track number={typeof sp.n === "string" ? sp.n.slice(0, 10) : ""} /></div>;
}
