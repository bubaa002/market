import { W } from "@/components/W";
import type { Metadata } from "next";
import Wishlist from "@/components/Wishlist";
import { getProducts, getWords } from "@/lib/shop";

export async function generateMetadata(): Promise<Metadata> { return { title: (await getWords()).wishlist, robots: { index: false } }; }
export default async function Page() {
  const products = await getProducts();
  return <div className="wrap min-h-[60vh] pb-24 pt-10"><h1 className="h1 mb-10"><W k="wishlist" /></h1><Wishlist products={products} /></div>;
}
