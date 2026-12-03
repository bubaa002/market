import { W } from "@/components/W";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import ProductView from "@/components/ProductView";
import { comingSoon, cover, soldOut } from "@/lib/format";
import { siteUrl } from "@/lib/mode";
import { getBase, getLang, getProduct, getProducts, getWords } from "@/lib/shop";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<{ c?: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  const img = cover(p.colours[0]);
  return { title: p.name, description: p.description.slice(0, 155), alternates: { canonical: `/p/${p.slug}` }, openGraph: { title: p.name, images: [img] } };
}
export default async function Page({ params, searchParams }: P) {
  const [p, base, all, lang, sp] = await Promise.all([getProduct((await params).slug), getBase(), getProducts(), getLang(), searchParams]);
  if (!p || !p.colours.length) notFound();
  const t = (await getWords()), cat = base.categories.find((c) => c.slug === p.category);
  const crumb = [{ href: "/c/all", label: t.all }, ...(cat ? [{ href: `/c/${cat.slug}`, label: (lang === "sw" && cat.name_sw) || cat.name }] : [])];
  const related = all.filter((x) => x.id !== p.id && !comingSoon(x)).sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category)).slice(0, 4);
  const abs = (u: string) => (u.startsWith("/") ? siteUrl() + u : u);
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, image: p.colours.flatMap((c) => c.images).slice(0, 6).map(abs), brand: { "@type": "Brand", name: base.settings.name },
    offers: { "@type": "Offer", url: `${siteUrl()}/p/${p.slug}`, price: p.price, priceCurrency: base.settings.currency, availability: `https://schema.org/${comingSoon(p) ? "PreOrder" : soldOut(p) ? "OutOfStock" : "InStock"}` },
    ...(p.reviews.length ? { aggregateRating: { "@type": "AggregateRating", ratingValue: (p.reviews.reduce((a, r) => a + r.rating, 0) / p.reviews.length).toFixed(1), reviewCount: p.reviews.length } } : {}),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <ProductView p={p} start={Number(sp.c) || 0} crumb={crumb} />
      {related.length > 0 && <section className="wrap pb-28 pt-10"><h2 className="mb-8 font-display text-4xl uppercase sm:text-6xl"><W k="related" /></h2><div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">{related.map((x, i) => <ProductCard key={x.id} p={x} i={i} />)}</div></section>}
    </>
  );
}
