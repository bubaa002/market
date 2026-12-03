import type { MetadataRoute } from "next";
import { getBase } from "@/lib/shop";

export const dynamic = "force-dynamic";
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { settings: s } = await getBase();
  return { name: s.name, short_name: s.name, start_url: "/", display: "standalone", background_color: "#f4f1ec", theme_color: "#0d0d0d", icons: [{ src: "/icon", sizes: "256x256", type: "image/png" }] };
}
