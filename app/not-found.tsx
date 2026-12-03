import Link from "next/link";
import { getWords } from "@/lib/shop";


export default async function NotFound() {
  const t = await getWords();
  return <main className="grid min-h-dvh place-items-center px-5 text-center"><div><p className="font-display text-[30vw] leading-none text-accent-deep sm:text-[14rem]">404</p><h1 className="font-display text-4xl uppercase">{t.notFoundTitle}</h1><Link href="/" className="btn-ink mt-8">{t.goHome}</Link></div></main>;
}
