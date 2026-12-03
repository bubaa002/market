import Bag from "@/components/Bag";
import { Announce, Footer, Nav, type Menu } from "@/components/Chrome";
import { ShopProvider } from "@/components/Shop";
import { comingSoon, off } from "@/lib/format";
import { getBase, getLang, getProducts } from "@/lib/shop";
import { words } from "@/lib/words";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const [base, products, lang] = await Promise.all([getBase(), getProducts(), getLang()]);
  const ready = products.filter((p) => !comingSoon(p));
  const cats = (a: string) => base.categories.filter((c) => ready.some((p) => p.category === c.slug && p.audience.includes(a)));
  const menu: Menu = { women: cats("women"), men: cats("men"), kids: cats("kids"), sale: ready.some((p) => off(p) > 0), drops: products.some(comingSoon), journal: base.posts.length > 0 };
  return (
    <ShopProvider lang={lang} settings={base.settings}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-5 focus:py-3 focus:font-semibold">{words[lang].skip}</a>
      <Announce />
      <Nav menu={menu} />
      <main id="main">{children}</main>
      <Footer base={base} menu={menu} />
      <Bag />
    </ShopProvider>
  );
}
