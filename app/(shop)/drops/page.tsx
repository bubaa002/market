import { W } from "@/components/W";
import type { Metadata } from "next";
import ProductCard from "@/components/ProductCard";
import Subscribe from "@/components/Subscribe";
import { comingSoon } from "@/lib/format";
import { getProducts, getWords } from "@/lib/shop";

export async function generateMetadata(): Promise<Metadata> { return { title: (await getWords()).drops }; }
export default async function Page() {
  const all = await getProducts();
  const list = all.filter(comingSoon).sort((a, b) => a.drop_at!.localeCompare(b.drop_at!));
  return <div className="wrap min-h-[60vh] pb-24 pt-10"><h1 className="h1 mb-10"><W k="drops" /></h1>{list.length ? <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">{list.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div> : <><p className="font-display text-4xl uppercase text-black/40"><W k="dropsEmpty" /></p><p className="mb-6 mt-2 text-black/65"><W k="dropsHelp" /></p></>}<div className="mt-12 max-w-md"><Subscribe kind="drop" /></div></div>;
}
