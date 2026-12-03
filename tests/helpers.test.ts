import { describe, expect, it } from "vitest";
import { readProducts, toCsv } from "../lib/csv";
import { isDark, km, openNow, PALETTES, waLink } from "../lib/format";
import { orderText } from "../lib/order-text";
import type { Order, Settings } from "../lib/types";
import { originalWord, WORD_KEYS, words, wordsFor } from "../lib/words";

describe("the owner's words", () => {
  it("replaces only what was written, per language", () => {
    const w = wordsFor("en", { bag: { en: "Basket" }, sale: { sw: "Ofa" }, hack: { en: "x" }, constructor: { en: "x" }, err: { en: "x" } });
    expect(w.bag).toBe("Basket"); expect(w.sale).toBe("Sale"); expect(w.err).toBe(words.en.err); expect("hack" in w).toBe(false);
    expect(wordsFor("sw", { sale: { sw: "Ofa" } }).sale).toBe("Ofa");
  });
  it("keeps the number in number sentences", () => {
    expect(wordsFor("en", { lastFew: { en: "Hurry, {} left" } }).lastFew(3)).toBe("Hurry, 3 left");
    expect(wordsFor("en", { lastFew: { en: "Hurry" } }).lastFew(3)).toBe("Only 3 left");
  });
  it("lists only real words", () => { for (const k of WORD_KEYS) { expect(originalWord("en", k), k).not.toMatch(/^$|object/); expect(originalWord("sw", k), k).not.toMatch(/^$|object/); } });
});

describe("spreadsheet", () => {
  it("reads Swahili headings, ranges, commas in prices, and skips bad rows", () => {
    expect(readProducts('﻿Jina,Bei,Bei ya zamani,Saizi,Aina\r\n"Kiatu, cheusi","185,000",205000,39-41,Buti\n,100,,,\nHakuna bei,,,,')).toEqual([{ name: "Kiatu, cheusi", category: "Buti", price: 185000, was: 205000, sizes: [39, 40, 41], stock: 1 }]);
  });
  it("cannot run formulas in Excel", () => { expect(toCsv([["=1+1", 5, 'a"b']])).toBe(`﻿"'=1+1","5","a""b"`); });
});

const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
it("every colour set the owner can pick is readable", () => {
  for (const [accent, ink, deep] of Object.values(PALETTES)) { expect(contrast(accent, ink)).toBeGreaterThan(4.5); expect(contrast(deep, "#f4f1ec")).toBeGreaterThan(4.5); expect(contrast(accent, "#0d0d0d")).toBeGreaterThan(3); }
});

it("opening hours use Tanzania time", () => {
  const h = { mon: ["09:00", "19:00"] as [string, string], sun: null };
  expect(openNow(h, new Date("2026-12-07T06:30:00Z"))).toEqual({ open: true, until: "19:00" }); // Monday 09:30 in Dar
  expect(openNow(h, new Date("2026-12-07T05:30:00Z")).open).toBe(false);
  expect(openNow(h, new Date("2026-12-06T22:30:00Z")).open).toBe(false); // already Monday 01:30 in Dar
});
it("small helpers", () => {
  expect(Math.round(km({ lat: -6.819, lng: 39.274 }, { lat: -6.766, lng: 39.245 }))).toBe(7);
  expect(isDark("#2759fd")).toBe(true); expect(isDark("#bfeb56")).toBe(false);
  expect(waLink("+255 712", "a b&c")).toBe("https://wa.me/255712?text=a%20b%26c");
});
it("both languages have every message", () => { expect(Object.keys(words.sw.err).sort()).toEqual(Object.keys(words.en.err).sort()); });
it("the WhatsApp order has number, items, total and map pin", () => {
  const o = { number: "AB12CD", name: "Asha", phone: "255712345678", method: "delivery", zone_name: "City", address: "Sinza", lat: -6.8, lng: 39.2, note: "", subtotal: 100, discount: 10, fee: 5, total: 95, promo_code: "X", lang: "sw", items: [{ name: "Court Hi", colour: "Black", size: 41, qty: 2, price: 50 }], store: null } as unknown as Order;
  const t = orderText(o, { name: "STRYDE", currency: "TZS" } as Settings);
  for (const s of ["AB12CD", "Court Hi, Black, Saizi 41 × 2 = TZS 100", "-TZS 10", "TZS 95", "q=-6.800000,39.200000"]) expect(t).toContain(s);
});
