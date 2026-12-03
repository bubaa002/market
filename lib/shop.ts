import "server-only";
import { unstable_cache } from "next/cache";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { asVisitor } from "./db";
import { demoMode } from "./mode";
import type { Base, Card, Lang, Post, Product } from "./types";
import { wordsFor } from "./words";

export const TAG = "shop";
/** Remembered for a minute, and refreshed the moment the owner saves something. */
function kept<A extends unknown[], T>(name: string, fn: (...a: A) => Promise<T>) {
  return cache(demoMode ? fn : unstable_cache(fn, [name], { tags: [TAG], revalidate: 60 }));
}
export const getBase = kept("base", () => asVisitor<Base>("shop_base"));
export const getProducts = kept("products", () => asVisitor<Card[]>("shop_products"));
export const getProduct = kept("product", (slug: string) => asVisitor<Product | null>("shop_product", { p_slug: slug }));
export const getPost = kept("post", (slug: string) => asVisitor<Post | null>("shop_post", { p_slug: slug }));
export const getReviews = kept("reviews", () => asVisitor<{ count: number; average: number | null; latest: { name: string; rating: number; body: string; product: string }[] }>("shop_reviews"));

export const getLang = cache(async (): Promise<Lang> => {
  const c = (await cookies()).get("lang")?.value;
  if (c === "en" || c === "sw") return c;
  return /^sw\b/i.test((await headers()).get("accept-language") ?? "") ? "sw" : "en";
});
/** This shop's own words, in the visitor's language. */
export const getWords = cache(async () => wordsFor(await getLang(), (await getBase()).settings.texts));
