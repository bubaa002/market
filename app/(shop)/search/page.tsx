import type { Metadata } from "next";
import Search from "@/components/Search";
import { comingSoon } from "@/lib/format";
import { getBase, getLang, getProducts } from "@/lib/shop";
import { words } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> { return { title: words[await getLang()].search, robots: { index: false } }; }
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [base, all, sp] = await Promise.all([getBase(), getProducts(), searchParams]);
  return <div className="wrap min-h-[70vh] pb-24 pt-10"><Search products={all.filter((p) => !comingSoon(p))} categories={base.categories} start={typeof sp.q === "string" ? sp.q.slice(0, 60) : ""} /></div>;
}
