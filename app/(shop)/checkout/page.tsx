import type { Metadata } from "next";
import Checkout from "@/components/Checkout";
import { getBase, getLang } from "@/lib/shop";
import { words } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> { return { title: words[await getLang()].orderTitle, robots: { index: false } }; }
export default async function Page() {
  const base = await getBase();
  return <div className="wrap min-h-[70vh] pb-24 pt-10"><Checkout zones={base.zones} stores={base.stores} /></div>;
}
