"use server";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { asServer, StoreError } from "./db";
import type { Order, Quote } from "./types";

export type Result<T> = { ok: true; data: T } | { ok: false; error: string; detail?: string };
async function run<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try { return { ok: true, data: await fn() }; } catch (e) {
    if (e instanceof StoreError) return { ok: false, error: e.code, detail: e.detail };
    console.error("[shop]", e);
    return { ok: false, error: "failed" };
  }
}
/** A one-way stand-in for the visitor's address, only used to slow down abuse. */
async function visitor() {
  const ip = ((await headers()).get("x-forwarded-for") ?? "local").split(",")[0].trim();
  return createHash("sha256").update(`${process.env.SUPABASE_SECRET_KEY ?? "demo"}:${ip}`).digest("hex").slice(0, 24);
}
const str = (v: unknown, max: number) => String(v ?? "").slice(0, max);
const uuid = (v: unknown) => (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(v)) ? String(v) : "");

export type Draft = { lines: { id: string; qty: number }[]; name?: string; phone?: string; method?: string; zone?: string; store?: string; address?: string; lat?: number | null; lng?: number | null; note?: string; promo?: string; lang?: string };
function clean(d: Draft) {
  return {
    lines: (Array.isArray(d?.lines) ? d.lines : []).slice(0, 30).map((l) => ({ id: uuid(l?.id), qty: Math.trunc(Number(l?.qty)) || 0 })).filter((l) => l.id),
    name: str(d.name, 60), phone: str(d.phone, 30), method: str(d.method, 10), zone: uuid(d.zone), store: uuid(d.store), address: str(d.address, 300),
    lat: typeof d.lat === "number" && Number.isFinite(d.lat) ? d.lat : null, lng: typeof d.lng === "number" && Number.isFinite(d.lng) ? d.lng : null,
    note: str(d.note, 300), promo: str(d.promo, 20), lang: str(d.lang, 2),
  };
}

export async function quote(d: Draft) { return run(async () => asServer<Quote>("quote_order", { p: clean(d) })); }
export async function placeOrder(d: Draft) { return run(async () => asServer<Order>("place_order", { p: clean(d), p_ip: await visitor() })); }
export async function trackOrder(number: string, phone: string) { return run(async () => asServer<Order | null>("track_order", { p_number: str(number, 20), p_phone: str(phone, 30), p_ip: await visitor() })); }
export async function subscribe(contact: string, kind: "news" | "drop" | "restock", variant?: string) {
  return run(async () => asServer<{ code: string | null }>("subscribe", { p_contact: str(contact, 120), p_kind: ["news", "drop", "restock"].includes(kind) ? kind : "news", p_variant: uuid(variant) || null, p_ip: await visitor() }));
}
export async function addReview(p: { number: string; phone: string; product: string; rating: number; body: string }) {
  return run(async () => asServer<null>("add_review", { p: { number: str(p.number, 20), phone: str(p.phone, 30), product: uuid(p.product), rating: Math.min(5, Math.max(1, Math.trunc(Number(p.rating)) || 5)), body: str(p.body, 500) }, p_ip: await visitor() }));
}
export async function setLang(lang: string) {
  (await cookies()).set("lang", lang === "sw" ? "sw" : "en", { maxAge: 31536000, sameSite: "lax", path: "/" });
}
