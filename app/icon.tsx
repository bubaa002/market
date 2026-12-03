import { ImageResponse } from "next/og";
import { PALETTES } from "@/lib/format";
import { getBase } from "@/lib/shop";

export const dynamic = "force-dynamic";
export const size = { width: 256, height: 256 };
export const contentType = "image/png";
export default async function Icon() {
  const { settings: s } = await getBase();
  const [a, i] = PALETTES[s.accent];
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: a, color: i, fontSize: 180, fontWeight: 900, borderRadius: 56 }}>{s.name.slice(0, 1).toUpperCase()}</div>, size);
}
