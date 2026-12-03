import type { Metadata } from "next";
import { cookies } from "next/headers";
import Duka from "@/components/duka/Duka";
import Login from "@/components/duka/Login";
import { getData } from "@/lib/duka-actions";
import { demoMode } from "@/lib/mode";
import { getBase } from "@/lib/shop";

export const metadata: Metadata = { title: "Duka langu", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function Page() {
  const lang = (await cookies()).get("lang")?.value === "en" ? "en" : "sw";
  const r = await getData();
  if (r.ok && r.data.me) return <Duka start={r.data.data} me={r.data.me} lang0={lang} demo={demoMode} />;
  if (!r.ok && r.error !== "not_allowed") throw new Error("duka could not load");
  return <Login name={(await getBase()).settings.name} lang0={lang} demo={demoMode} />;
}
