import Link from "next/link";
import Categories, { type CatTile } from "@/components/Categories";
import Countdown from "@/components/Countdown";
import Hero from "@/components/Hero";
import Photo from "@/components/Photo";
import ProductCard from "@/components/ProductCard";
import { comingSoon, cover, soldOut } from "@/lib/format";
import { siteUrl } from "@/lib/mode";
import { getBase, getLang, getProducts, getReviews } from "@/lib/shop";
import { words } from "@/lib/words";

export default async function Home() {
  const [base, all, reviews, lang] = await Promise.all([getBase(), getProducts(), getReviews(), getLang()]);
  const t = words[lang], s = base.settings;
  const products = all.filter((p) => !comingSoon(p));
  const heroOk = (p: (typeof all)[number]) => p.colours.some((c) => c.images.length);
  const hero = products.find((p) => p.id === s.hero_product_id && heroOk(p)) ?? products.find((p) => heroOk(p) && !soldOut(p)) ?? products.find(heroOk);
  const tiles: CatTile[] = base.categories.flatMap((c) => { const l = products.filter((p) => p.category === c.slug); return l.length ? [{ slug: c.slug, name: (lang === "sw" && c.name_sw) || c.name, img: cover(l[0].colours[0]), bg: l[0].colours[0]?.bg ?? "#e8e5e1", count: l.length }] : []; });
  const store = base.stores[0];
  const ld = store && { "@context": "https://schema.org", "@type": "ShoeStore", name: s.name, url: siteUrl(), telephone: store.phone ? `+${store.phone}` : undefined, address: { "@type": "PostalAddress", streetAddress: store.address, addressLocality: s.city, addressCountry: "TZ" }, geo: { "@type": "GeoCoordinates", latitude: store.lat, longitude: store.lng } };
  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}
      {hero ? <Hero p={hero} /> : <section className="on-dark grid min-h-[80svh] place-items-center bg-ink px-5 pt-16 text-center text-white"><div><h1 className="font-display uppercase leading-none" style={{ fontSize: `${Math.min(22, 120 / s.name.length)}vw` }}>{s.name}</h1><p className="mt-6 text-xl text-white/75">{s.tagline}</p><Link href="/stores" className="btn-accent mt-8">{t.stores}</Link></div></section>}
      {s.tagline && <div aria-hidden className="overflow-hidden bg-accent py-4 text-accent-ink sm:py-5"><div className="flex w-max animate-[marquee_22s_linear_infinite] font-display text-4xl uppercase sm:text-5xl">{[0, 1].map((n) => <div key={n} className="flex shrink-0 gap-10 pr-10">{Array.from({ length: 8 }, (_, i) => <span key={i} className="flex gap-10">{s.tagline}<span>●</span></span>)}</div>)}</div></div>}
      <Categories list={tiles} />
      {products.length > 0 && (
        <section className="wrap py-20 sm:py-28">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-6 sm:mb-12"><h2 className="h1">{t.newDrops}</h2><Link href="/c/all" className="btn-line">{t.seeAll} →</Link></div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">{products.slice(0, 8).map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>
        </section>
      )}
      <Countdown />
      {reviews.count > 0 && (
        <section className="py-20 sm:py-28">
          <div className="wrap"><div className="mb-10 flex flex-wrap items-end justify-between gap-6"><h2 className="h1">{Number(reviews.average).toFixed(1)}<span className="text-accent-deep">★</span></h2><p className="text-black/65">{t.reviewsFrom(reviews.count)}</p></div>
            <div className="no-bar -mx-5 flex snap-x gap-4 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-4">{reviews.latest.map((r, i) => <figure key={i} className="flex w-[82%] shrink-0 snap-center flex-col justify-between rounded-3xl bg-white p-7 transition duration-500 hover:-translate-y-2 hover:shadow-xl sm:w-auto"><p className="text-accent-deep" aria-label={`${r.rating} ${t.stars}`}>{"★".repeat(r.rating)}</p><blockquote className="mt-4 break-words text-lg leading-snug">{r.body}</blockquote><figcaption className="mt-6 text-sm"><b>{r.name}</b> <span className="text-black/65">· {r.product}</span></figcaption></figure>)}</div></div>
        </section>
      )}
      {base.posts.length > 0 && (
        <section className="wrap pb-20 sm:pb-28"><div className="mb-8 flex items-end justify-between gap-6"><h2 className="h1">{t.journal}</h2><Link href="/journal" className="btn-line">{t.seeAll}</Link></div>
          <div className="grid gap-5 md:grid-cols-3">{base.posts.slice(0, 3).map((p) => <Link key={p.id} href={`/journal/${p.slug}`} className="group"><div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-black/10">{p.image && <Photo src={p.image} alt="" fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />}</div><h3 className="mt-4 text-xl font-semibold">{p.title}</h3><p className="text-black/65">{p.excerpt}</p></Link>)}</div></section>
      )}
      {store && (
        <section className="bg-white py-16"><div className="wrap flex flex-wrap items-center justify-between gap-8"><div><h2 className="font-display text-5xl uppercase sm:text-7xl">{t.storesTitle}</h2><p className="mt-3 text-black/70">{base.stores.map((x) => x.name).join(" · ")}</p></div><div className="flex flex-wrap gap-3"><Link href="/stores" className="btn-ink">{t.directions}</Link><Link href="/help/about" className="btn-line">{t.story}</Link></div></div></section>
      )}
    </>
  );
}
