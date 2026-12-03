import type { Accent, Card, Colour, Hours, StoreLoc } from "./types";

export const money = (n: number, currency = "TZS") => `${currency} ${Math.round(n).toLocaleString("en-US")}`;
export const inStock = (c: Colour) => c.variants.some((v) => v.stock > 0);
export const soldOut = (p: Card) => !p.colours.some(inStock);
export const comingSoon = (p: Card) => !!p.drop_at && new Date(p.drop_at).getTime() > Date.now();
export const cover = (c?: Colour) => c?.images[0] ?? "/shoes/campaign.jpg";
export const off = (p: Card) => (p.was && p.was > p.price ? Math.round((1 - p.price / p.was) * 100) : 0);
export const waLink = (phone: string, text = "") => `https://wa.me/${phone.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
export const directions = (s: { lat: number; lng: number }) => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`;
export const mapPin = (lat: number, lng: number) => `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
export const isDark = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 140; };

export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
/** Open or closed right now in Tanzania (UTC+3, no daylight saving). */
export function openNow(hours: Hours, at = new Date()): { open: boolean; until?: string } {
  const t = new Date(at.getTime() + 3 * 36e5);
  const h = hours[DAYS[(t.getUTCDay() + 6) % 7]];
  if (!h) return { open: false };
  const now = t.toISOString().slice(11, 16);
  return now >= h[0] && now < h[1] ? { open: true, until: h[1] } : { open: false };
}
export const hasHours = (s: StoreLoc) => DAYS.some((d) => s.hours[d]);

/** Tested colour sets: [accent, text on accent, accent as text on cream]. The owner picks one, never a raw colour. */
export const PALETTES: Record<Accent, [string, string, string]> = {
  ember: ["#ff4d1f", "#0d0d0d", "#b83205"],
  cobalt: ["#2759fd", "#ffffff", "#1c46d6"],
  forest: ["#1f7a4d", "#ffffff", "#17603c"],
  plum: ["#a3337f", "#ffffff", "#8a2a6b"],
  ink: ["#e6ddcc", "#0d0d0d", "#5c5140"],
};
export const BACKDROPS = ["#e8e5e1", "#f3e3d7", "#dfe7dc", "#dbe4ee", "#e9dfea", "#e6ddcc", "#fe5816", "#bfeb56", "#2759fd", "#2b2b2d"];
export const SWATCHES: [string, string, string][] = [["#151515", "Black", "Nyeusi"], ["#ffffff", "White", "Nyeupe"], ["#8b8b8b", "Grey", "Kijivu"], ["#6b4423", "Brown", "Kahawia"], ["#b98b5e", "Tan", "Hudhurungi"], ["#e6ddcc", "Cream", "Krimu"], ["#1f3a8a", "Navy", "Bluu nzito"], ["#2759fd", "Blue", "Bluu"], ["#c8102e", "Red", "Nyekundu"], ["#fe5816", "Orange", "Chungwa"], ["#f5c518", "Yellow", "Njano"], ["#2f7d4f", "Green", "Kijani"], ["#e58aa8", "Pink", "Pinki"], ["#6b2c6f", "Purple", "Zambarau"], ["#c9a227", "Gold", "Dhahabu"], ["#c0c0c8", "Silver", "Fedha"]];
