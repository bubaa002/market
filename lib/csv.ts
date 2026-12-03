// Reads the owner's spreadsheet (CSV). Column names may be English or Swahili, in any order.
export type Row = { name: string; category: string; price: number; was: number | null; sizes: number[]; stock: number };

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim()));
}

const COLUMNS: Record<string, string> = { name: "name", product: "name", jina: "name", category: "category", type: "category", aina: "category", price: "price", bei: "price", oldprice: "was", was: "was", beiyazamani: "was", sizes: "sizes", size: "sizes", saizi: "sizes", stock: "stock", amount: "stock", idadi: "stock" };
const num = (v = "") => { const n = Number(v.replace(/[^\d.]/g, "")); return Number.isFinite(n) ? Math.round(n) : 0; };

export function parseSizes(v = ""): number[] {
  const out = new Set<number>();
  for (const part of v.split(/[,;/\s]+/).filter(Boolean)) {
    const r = part.match(/^(\d+(?:\.\d+)?)[-–](\d+(?:\.\d+)?)$/);
    if (r) for (let s = Number(r[1]); s <= Number(r[2]) && out.size < 40; s++) out.add(s);
    else if (!Number.isNaN(Number(part))) out.add(Number(part));
  }
  return [...out].filter((s) => s >= 15 && s <= 55).sort((a, b) => a - b);
}

export function readProducts(text: string): Row[] {
  const rows = parseCsv(text.replace(/^﻿/, ""));
  if (rows.length < 2) return [];
  const keys = rows[0].map((h) => COLUMNS[h.toLowerCase().replace(/[^a-z]/g, "")]);
  return rows.slice(1).flatMap((cells) => {
    const r: Record<string, string> = {};
    keys.forEach((k, i) => { if (k && !r[k]) r[k] = (cells[i] ?? "").trim(); });
    const price = num(r.price), was = num(r.was), sizes = parseSizes(r.sizes);
    if (!r.name || !price) return [];
    return [{ name: r.name.slice(0, 40), category: (r.category ?? "").slice(0, 18), price, was: was > price ? was : null, sizes: sizes.length ? sizes : [39, 40, 41, 42, 43, 44], stock: r.stock ? Math.min(9999, num(r.stock)) : 1 }];
  });
}

/** For Excel: quotes everything and stops a cell from being run as a formula. */
export const toCsv = (rows: (string | number | null)[][]) => "﻿" + rows.map((r) => r.map((v) => { let s = String(v ?? ""); if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }).join(",")).join("\r\n");
