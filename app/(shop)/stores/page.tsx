import { W } from "@/components/W";
import type { Metadata } from "next";
import Stores from "@/components/Stores";
import { getBase, getWords } from "@/lib/shop";

export async function generateMetadata(): Promise<Metadata> { return { title: (await getWords()).stores }; }
export default async function Page() {
  const base = await getBase();
  return <div className="wrap pb-24 pt-10"><h1 className="h1 mb-8"><W k="storesTitle" /></h1><Stores stores={base.stores} /></div>;
}
