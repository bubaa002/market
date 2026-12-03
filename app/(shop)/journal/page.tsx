import type { Metadata } from "next";
import Link from "next/link";
import Photo from "@/components/Photo";
import { getBase, getLang } from "@/lib/shop";
import { words } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> { return { title: words[await getLang()].journal }; }
export default async function Page() {
  const [{ posts }, lang] = await Promise.all([getBase(), getLang()]);
  return <div className="wrap min-h-[60vh] pb-24 pt-10"><h1 className="h1 mb-10">{words[lang].journal}</h1><div className="grid gap-x-5 gap-y-12 md:grid-cols-2">{posts.map((p) => <Link key={p.id} href={`/journal/${p.slug}`} className="group"><div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-black/10">{p.image && <Photo src={p.image} alt="" fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />}</div><h2 className="mt-4 text-2xl font-semibold">{p.title}</h2><p className="text-black/65">{p.excerpt}</p></Link>)}</div></div>;
}
