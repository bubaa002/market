import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/mode";
import { getBase, getProducts } from "@/lib/shop";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [base, products] = await Promise.all([getBase(), getProducts()]);
  const u = siteUrl();
  return ["", "/c/all", "/c/new", "/stores", ...["women", "men", "kids"].filter((a) => products.some((p) => p.audience.includes(a))).map((a) => `/c/${a}`), ...base.categories.filter((c) => products.some((p) => p.category === c.slug)).map((c) => `/c/${c.slug}`), ...products.map((p) => `/p/${p.slug}`), ...base.pages.map((p) => `/help/${p.slug}`), ...base.posts.map((p) => `/journal/${p.slug}`)].map((p) => ({ url: u + p }));
}
