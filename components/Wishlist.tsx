"use client";
import Link from "next/link";
import type { Card } from "@/lib/types";
import ProductCard from "./ProductCard";
import { useShop } from "./Shop";

export default function Wishlist({ products }: { products: Card[] }) {
  const { wish, t, ready } = useShop();
  if (!ready) return <div className="h-96" />;
  const list = products.filter((p) => wish.includes(p.id));
  return list.length ? <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">{list.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>
    : <div className="py-20 text-center"><p className="font-display text-5xl uppercase text-black/35">{t.wishEmpty}</p><p className="mt-3 text-black/65">{t.wishHelp}</p><Link href="/c/all" className="btn-ink mt-8">{t.shopNow}</Link></div>;
}
