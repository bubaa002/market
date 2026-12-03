import type { Metadata } from "next";
import Wishlist from "@/components/Wishlist";
import { getLang, getProducts } from "@/lib/shop";
import { words } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> { return { title: words[await getLang()].wishlist, robots: { index: false } }; }
export default async function Page() {
  const [products, lang] = await Promise.all([getProducts(), getLang()]);
  return <div className="wrap min-h-[60vh] pb-24 pt-10"><h1 className="h1 mb-10">{words[lang].wishlist}</h1><Wishlist products={products} /></div>;
}
