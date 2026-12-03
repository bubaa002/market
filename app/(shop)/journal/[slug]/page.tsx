import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Photo from "@/components/Photo";
import Rich from "@/components/Rich";
import { getLang, getPost } from "@/lib/shop";
import { words } from "@/lib/words";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = await getPost((await params).slug); return p ? { title: p.title, description: p.excerpt, openGraph: { images: p.image ? [p.image] : [] } } : {}; }
export default async function Page({ params }: P) {
  const [p, lang] = await Promise.all([getPost((await params).slug), getLang()]);
  if (!p) notFound();
  return <article className="wrap max-w-3xl pb-24 pt-10"><Link href="/journal" className="font-semibold underline underline-offset-4">← {words[lang].journal}</Link><h1 className="h1 my-6 break-words">{p.title}</h1>{p.image && <div className="relative mb-10 aspect-[16/10] overflow-hidden rounded-3xl bg-black/10"><Photo src={p.image} alt="" fill priority sizes="768px" className="object-cover" /></div>}<Rich text={p.body} /></article>;
}
