"use client";
export type Shot = { blob: Blob; bg: string; fit: "fill" | "whole"; warn: "small" | "blurry" | null };
const SIDE = 1200;

/** Turns any phone photo into a square, light file that suits the shop: upright, trimmed, with a matching backdrop. */
export async function prepare(file: Blob, fit?: "fill" | "whole"): Promise<Shot> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const { width: w, height: h } = bmp;
  const probe = document.createElement("canvas");
  probe.width = 160; probe.height = Math.max(1, Math.round((160 * h) / w));
  const pc = probe.getContext("2d", { willReadFrequently: true })!;
  pc.drawImage(bmp, 0, 0, probe.width, probe.height);
  const px = pc.getImageData(0, 0, probe.width, probe.height).data;
  const at = (x: number, y: number) => { const i = (y * probe.width + x) * 4; return [px[i], px[i + 1], px[i + 2]]; };
  const edge: number[][] = [];
  for (let x = 0; x < probe.width; x += 2) edge.push(at(x, 1), at(x, probe.height - 2));
  for (let y = 1; y < probe.height - 1; y += 2) edge.push(at(1, y), at(probe.width - 2, y));
  const mean = [0, 1, 2].map((c) => edge.reduce((a, p) => a + p[c], 0) / edge.length);
  const spread = Math.sqrt(edge.reduce((a, p) => a + p.reduce((b, v, c) => b + (v - mean[c]) ** 2, 0), 0) / edge.length / 3);
  const bg = "#" + mean.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  // sharpness: how strongly neighbouring pixels differ
  let sum = 0, sq = 0, n = 0;
  const g = (x: number, y: number) => { const [r, gg, b] = at(x, y); return 0.3 * r + 0.59 * gg + 0.11 * b; };
  for (let y = 1; y < probe.height - 1; y++) for (let x = 1; x < probe.width - 1; x++) { const v = 4 * g(x, y) - g(x - 1, y) - g(x + 1, y) - g(x, y - 1) - g(x, y + 1); sum += v; sq += v * v; n++; }
  const sharp = sq / n - (sum / n) ** 2;
  const ratio = Math.max(w, h) / Math.min(w, h);
  const mode = fit ?? (ratio > 1.12 && spread < 26 ? "whole" : "fill");
  const side = Math.min(SIDE, Math.max(w, h));
  const c = document.createElement("canvas"); c.width = c.height = side;
  const x = c.getContext("2d")!;
  x.fillStyle = bg; x.fillRect(0, 0, side, side);
  const k = mode === "fill" ? side / Math.min(w, h) : side / Math.max(w, h);
  x.drawImage(bmp, (side - w * k) / 2, (side - h * k) / 2, w * k, h * k);
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("photo"))), "image/jpeg", 0.86));
  bmp.close();
  return { blob, bg, fit: mode, warn: Math.min(w, h) < 600 ? "small" : sharp < 14 ? "blurry" : null };
}
