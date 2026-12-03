import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Listing from "@/components/Listing";
import { comingSoon, off } from "@/lib/format";
import { getBase, getLang, getProducts } from "@/lib/shop";
import { words } from "@/lib/words";

type P = { params: Promise<{ slug: string }> };
async function load(slug: string) {
  const [base, all, lang] = await Promise.all([getBase(), getProducts(), getLang()]);
  const t = words[lang], products = all.filter((p) => !comingSoon(p));
  if (slug === "all") return { title: t.all, list: products, base, cat: false };
  if (slug === "new") { const n = products.filter((p) => p.is_new); return { title: t.newDrops, list: n.length ? n : products.slice(0, 24), base, cat: false }; }
  if (slug === "sale") return { title: t.sale, list: products.filter((p) => off(p) > 0), base, cat: false };
  if (slug === "women" || slug === "men" || slug === "kids") return { title: t[slug], list: products.filter((p) => p.audience.includes(slug)), base, cat: false };
  const c = base.categories.find((x) => x.slug === slug);
  return c ? { title: (lang === "sw" && c.name_sw) || c.name, list: products.filter((p) => p.category === slug), base, cat: true } : null;
}
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const d = await load(slug);
  return d ? { title: d.title, alternates: { canonical: `/c/${slug}` } } : {};
}
export default async function Page({ params }: P) {
  const d = await load((await params).slug);
  if (!d) notFound();
  return <div className="wrap pb-24 pt-10"><h1 className="h1 mb-6 break-words">{d.title}</h1><Suspense><Listing products={d.list} categories={d.base.categories} fixedType={d.cat} /></Suspense></div>;
}
