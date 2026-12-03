import type { Metadata, Viewport } from "next";
import { Anton, Inter_Tight } from "next/font/google";
import { PALETTES } from "@/lib/format";
import { siteUrl } from "@/lib/mode";
import { getBase, getLang } from "@/lib/shop";
import "./globals.css";

const display = Anton({ subsets: ["latin"], weight: "400", variable: "--font-display", display: "swap" });
const body = Inter_Tight({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const { settings: s } = await getBase();
  const description = [s.tagline, s.city].filter(Boolean).join(" ");
  return { metadataBase: new URL(siteUrl()), title: { default: s.tagline ? `${s.name}: ${s.tagline}` : s.name, template: `%s | ${s.name}` }, description, openGraph: { type: "website", siteName: s.name, title: s.name, description } };
}
export const viewport: Viewport = { themeColor: "#0d0d0d", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const [{ settings }, lang] = await Promise.all([getBase(), getLang()]);
  const [a, i, d] = PALETTES[settings.accent];
  return (
    <html lang={lang} className={`${display.variable} ${body.variable}`} style={{ "--accent": a, "--accent-ink": i, "--accent-deep": d } as React.CSSProperties}>
      <body>{children}</body>
    </html>
  );
}
