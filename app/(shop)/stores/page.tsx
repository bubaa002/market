import type { Metadata } from "next";
import Stores from "@/components/Stores";
import { getBase, getLang } from "@/lib/shop";
import { words } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> { return { title: words[await getLang()].stores }; }
export default async function Page() {
  const [base, lang] = await Promise.all([getBase(), getLang()]);
  return <div className="wrap pb-24 pt-10"><h1 className="h1 mb-8">{words[lang].storesTitle}</h1><Stores stores={base.stores} /></div>;
}
