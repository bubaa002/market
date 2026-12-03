import type { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { call, DEMO_OWNER, openDb } from "../lib/pg";

/* eslint-disable @typescript-eslint/no-explicit-any */
let db: PGlite;
const svc = (fn: string, args = {}) => call(db, "service_role", null, fn, args) as Promise<any>;
const anon = (fn: string, args = {}) => call(db, "anon", null, fn, args) as Promise<any>;
const owner = (fn: string, args = {}) => call(db, "authenticated", DEMO_OWNER, fn, args) as Promise<any>;
const HELPER = "00000000-0000-4000-8000-000000000002";
const STRANGER = "00000000-0000-4000-8000-000000000009";
const as = (uid: string) => (fn: string, args = {}) => call(db, "authenticated", uid, fn, args) as Promise<any>;
const asRole = (role: string, uid: string, q: string) => db.transaction(async (tx) => { await tx.query("select set_config('request.uid',$1,true)", [uid]); await tx.exec(`set local role ${role}`); return tx.query<any>(q); });

async function variant(stock: number) {
  const { rows } = await db.query<any>("select v.id, p.price, p.id pid from variants v join product_colours c on c.id=v.colour_id join products p on p.id=c.product_id where p.slug='court-hi' and v.size=41");
  await db.query("update variants set stock=$1 where id=$2", [stock, rows[0].id]);
  return rows[0];
}
const stockOf = async (id: string) => (await db.query<any>("select stock from variants where id=$1", [id])).rows[0].stock;
async function order(lines: any[], extra = {}) {
  const zone = (await db.query<any>("select id from delivery_zones order by fee limit 1")).rows[0].id;
  return svc("place_order", { p: { lines, name: "Asha Test", phone: "0712 345 678", method: "delivery", zone, address: "Sinza", ...extra }, p_ip: "t" });
}

beforeEach(async () => { db = await openDb(); }, 60000);

describe("what shoppers can see", () => {
  it("shows live shoes only", async () => {
    await db.query("update products set status='draft' where slug='court-hi'");
    await db.query("update products set deleted_at=now() where slug='pace-one'");
    const list = await anon("shop_products");
    expect(list.map((p: any) => p.slug)).not.toContain("court-hi");
    expect(list.map((p: any) => p.slug)).not.toContain("pace-one");
    expect(await anon("shop_product", { p_slug: "court-hi" })).toBeNull();
    const rows = await asRole("anon", "", "select v.id from variants v join product_colours c on c.id=v.colour_id join products p on p.id=c.product_id where p.slug='court-hi'");
    expect(rows.rows).toHaveLength(0);
  });
  it("never shows orders, subscribers, staff or promo codes", async () => {
    for (const t of ["orders", "order_items", "subscribers", "staff", "promo_codes", "rate_hits"]) await expect(asRole("anon", "", `select * from ${t}`)).rejects.toThrow(/permission denied/);
    expect((await anon("shop_base")).settings.welcome_code).toBeUndefined();
  });
  it("cannot write anything or call server-only functions", async () => {
    for (const q of ["update products set price=1", "insert into categories(slug,name) values('x','x')", "update variants set stock=99", "update settings set name='x'", "delete from stores"]) await expect(asRole("anon", "", q)).rejects.toThrow(/permission denied/);
    for (const f of ["duka_data", "duka_export"]) await expect(anon(f)).rejects.toThrow(/permission denied/);
    await expect(anon("place_order", { p: {}, p_ip: "x" })).rejects.toThrow(/permission denied/);
    await expect(owner("place_order", { p: {}, p_ip: "x" })).rejects.toThrow(/permission denied/);
    await expect(anon("track_order", { p_number: "A", p_phone: "1", p_ip: "x" })).rejects.toThrow(/permission denied/);
  });
  it("a signed-in stranger is not staff", async () => {
    const s = as(STRANGER);
    await expect(s("duka_data")).rejects.toThrow(/not_allowed/);
    await expect(s("duka_order_status", { p_id: STRANGER, p_status: "confirmed" })).rejects.toThrow(/not_allowed/);
    expect((await asRole("authenticated", STRANGER, "select * from orders")).rows).toHaveLength(0);
    expect((await asRole("authenticated", STRANGER, "update products set price=1 returning id")).rows).toHaveLength(0);
    await expect(asRole("authenticated", STRANGER, `insert into staff values('${STRANGER}','x','owner')`)).rejects.toThrow(/permission denied/);
  });
});

describe("orders", () => {
  it("ignores prices sent by the browser", async () => {
    const v = await variant(5);
    const o = await order([{ id: v.id, qty: 1, price: 1 }], { total: 1, subtotal: 1, fee: 0, discount: 99999 });
    expect(o.subtotal).toBe(v.price);
    expect(o.fee).toBe(5000);
    expect(o.total).toBe(v.price + 5000);
    expect(o.phone).toBe("255712345678");
  });
  it("applies free delivery, checks stock, and adds split lines together", async () => {
    const v = await variant(2);
    expect((await order([{ id: v.id, qty: 2 }])).fee).toBe(0);
    await expect(order([{ id: v.id, qty: 1 }, { id: v.id, qty: 2 }])).rejects.toThrow(/stock:/);
    await expect(order([{ id: v.id, qty: -1 }])).rejects.toThrow(/bad_qty/);
    await expect(order([])).rejects.toThrow(/empty_bag/);
    await expect(order([{ id: v.id, qty: 1 }], { phone: "12" })).rejects.toThrow(/bad_phone/);
    await expect(order([{ id: v.id, qty: 1 }], { address: "" })).rejects.toThrow(/need_address/);
    await expect(order([{ id: v.id, qty: 1 }], { zone: "" })).rejects.toThrow(/need_zone/);
    await expect(order([{ id: v.id, qty: 1 }], { lat: "-6.8" })).rejects.toThrow(/need_address/);
  });
  it("will not sell shoes that are hidden or not dropped yet", async () => {
    const v = await variant(5);
    await db.query("update products set drop_at=now()+interval '1 day' where id=$1", [v.pid]);
    await expect(order([{ id: v.id, qty: 1 }])).rejects.toThrow(/gone:/);
  });
  it("the last pair sells once; cancelling puts it back", async () => {
    const v = await variant(1);
    const a = await order([{ id: v.id, qty: 1 }]), b = await order([{ id: v.id, qty: 1 }]);
    const r = await Promise.allSettled([a, b].map((o) => owner("duka_order_status", { p_id: o.id, p_status: "confirmed" })));
    expect(r.map((x) => x.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await stockOf(v.id)).toBe(0);
    await owner("duka_order_status", { p_id: a.id, p_status: "sent" });
    expect(await stockOf(v.id)).toBe(0);
    await owner("duka_order_status", { p_id: a.id, p_status: "cancelled" });
    await owner("duka_order_status", { p_id: a.id, p_status: "cancelled" });
    expect(await stockOf(v.id)).toBe(1);
  });
  it("tracking needs both the number and the phone", async () => {
    const v = await variant(5); const o = await order([{ id: v.id, qty: 1 }]);
    expect((await svc("track_order", { p_number: o.number.toLowerCase(), p_phone: "+255712345678", p_ip: "a" })).id).toBe(o.id);
    expect(await svc("track_order", { p_number: o.number, p_phone: "0712345679", p_ip: "a" })).toBeNull();
    expect(await svc("track_order", { p_number: o.number, p_phone: "nonsense", p_ip: "a" })).toBeNull();
  });
  it("limits how often one visitor can order or guess", async () => {
    const v = await variant(50);
    for (let i = 0; i < 8; i++) await order([{ id: v.id, qty: 1 }]);
    await expect(order([{ id: v.id, qty: 1 }])).rejects.toThrow(/too_many/);
    for (let i = 0; i < 20; i++) await svc("track_order", { p_number: "AAAAAA", p_phone: "0712345678", p_ip: "g" });
    await expect(svc("track_order", { p_number: "AAAAAA", p_phone: "0712345678", p_ip: "g" })).rejects.toThrow(/too_many/);
  });
  it("promo codes: once per phone, minimum total", async () => {
    const v = await variant(9);
    const o = await order([{ id: v.id, qty: 1 }], { promo: "karibu10" });
    expect(o.discount).toBe(Math.round(v.price * 0.1));
    await expect(order([{ id: v.id, qty: 1 }], { promo: "KARIBU10" })).rejects.toThrow(/promo_used/);
    await expect(order([{ id: v.id, qty: 1 }], { promo: "NOPE99" })).rejects.toThrow(/promo_bad/);
  });
  it("only buyers of delivered orders can review, and reviews wait for approval", async () => {
    const v = await variant(9); const o = await order([{ id: v.id, qty: 1 }]);
    const p = { number: o.number, phone: "0712345678", product: v.pid, rating: 5, body: "Great pair" };
    await expect(svc("add_review", { p, p_ip: "a" })).rejects.toThrow(/not_bought/);
    await owner("duka_order_status", { p_id: o.id, p_status: "delivered" });
    await svc("add_review", { p, p_ip: "a" });
    expect((await anon("shop_reviews")).count).toBe(0);
    const id = (await db.query<any>("select id from reviews")).rows[0].id;
    await owner("duka_review", { p_id: id, p_status: "approved" });
    expect((await anon("shop_reviews")).average).toBe(5);
  });
});

describe("owner", () => {
  const shoe = (extra = {}) => ({ name: "New Shoe", price: 90000, status: "live", audience: ["men"], new_category: "Loafers", is_new: true, colours: [{ name: "Black", hex: "#111111", bg: "#eeeeee", images: ["/shoes/oxford.jpg"], variants: [{ size: 41, stock: 3 }] }], ...extra });
  it("adds a shoe that appears in the shop, and edits it without losing ids", async () => {
    const p = await owner("duka_save_product", { p: shoe() });
    expect((await anon("shop_product", { p_slug: "new-shoe" })).category).toBe("loafers");
    const vid = p.colours[0].variants[0].id;
    await db.query("update variants set stock=1 where id=$1", [vid]); // two sold while the owner was editing
    p.colours[0].variants[0].was = 3; p.colours[0].variants[0].stock = 5; // owner added two
    const after = await owner("duka_save_product", { p: { ...p, name: "Renamed" } });
    expect(after.colours[0].variants[0]).toMatchObject({ id: vid, stock: 3 });
    expect(after.slug).toBe("new-shoe");
    expect((await owner("duka_save_product", { p: shoe() })).slug).toBe("new-shoe-2");
  });
  it("won't publish a shoe without photo, price, size or name, but saves drafts", async () => {
    await expect(owner("duka_save_product", { p: shoe({ name: "" }) })).rejects.toThrow(/need_name/);
    await expect(owner("duka_save_product", { p: shoe({ price: 0 }) })).rejects.toThrow(/need_price/);
    await expect(owner("duka_save_product", { p: shoe({ colours: [] }) })).rejects.toThrow(/need_photo/);
    await expect(owner("duka_save_product", { p: shoe({ colours: [{ images: ["/a.jpg"], variants: [] }] }) })).rejects.toThrow(/need_size/);
    expect((await owner("duka_save_product", { p: { status: "draft" } })).status).toBe("draft");
  });
  it("cannot steal another shoe's colour, or use a javascript: photo", async () => {
    const other = (await anon("shop_product", { p_slug: "court-hi" })).colours[0].id;
    await expect(owner("duka_save_product", { p: shoe({ colours: [{ id: other, images: ["/a.jpg"], variants: [{ size: 40, stock: 1 }] }] }) })).rejects.toThrow(/not_allowed/);
    await expect(owner("duka_save_product", { p: shoe({ colours: [{ images: ["javascript:alert(1)"], variants: [{ size: 40, stock: 1 }] }] }) })).rejects.toThrow();
  });
  it("delete can be undone", async () => {
    const id = (await anon("shop_product", { p_slug: "court-hi" })).id;
    await owner("duka_set_product", { p_id: id, p_action: "delete" });
    expect(await anon("shop_product", { p_slug: "court-hi" })).toBeNull();
    await owner("duka_set_product", { p_id: id, p_action: "restore" });
    expect(await anon("shop_product", { p_slug: "court-hi" })).not.toBeNull();
  });
  it("cannot change the plan or an order's total", async () => {
    await expect(asRole("authenticated", DEMO_OWNER, "update settings set plan='pro'")).rejects.toThrow(/permission denied/);
    await expect(asRole("authenticated", DEMO_OWNER, "update orders set total=1")).rejects.toThrow(/permission denied/);
    await owner("duka_save_settings", { p: { texts: { bag: { en: "Basket" }, sale: { en: "Offers" } }, strip: ["One", " ", "Two"], hidden: ["strip"], hero_word: " Karibu " } });
    await owner("duka_save_settings", { p: { texts: { bag: null, new: { sw: "Mpya kabisa" } } } });
    expect((await anon("shop_base")).settings).toMatchObject({ texts: { sale: { en: "Offers" }, new: { sw: "Mpya kabisa" } }, strip: ["One", "Two"], hidden: ["strip"], hero_word: "Karibu" });
    expect((await anon("shop_base")).settings.texts.bag).toBeUndefined();
    for (const p of [{ texts: "x" }, { texts: { a: "x".repeat(41000) } }, { hidden: ["checkout"] }, { name: "x".repeat(25) }]) await expect(owner("duka_save_settings", { p })).rejects.toThrow();
    await owner("duka_save_settings", { p: { name: "Viatu", plan: "duka", whatsapp: "0712 345 678" } });
    const s = (await anon("shop_base")).settings;
    expect(s).toMatchObject({ name: "Viatu", plan: "pro", whatsapp: "255712345678" });
  });
  it("helpers do products and orders, not settings", async () => {
    await db.query("insert into auth.users values ($1,'h')", [HELPER]);
    await db.query("insert into staff values ($1,'h','helper')", [HELPER]);
    const h = as(HELPER);
    await h("duka_save_product", { p: shoe() });
    await h("duka_data");
    for (const [f, a] of [["duka_save_settings", { p: { name: "x" } }], ["duka_save_row", { p_kind: "zone", p: { name: "x", fee: 1 } }], ["duka_sales", { p_days: 7 }], ["duka_export", {}]] as const) await expect(h(f, a)).rejects.toThrow(/not_allowed/);
  });
  it("sales and export work", async () => {
    const v = await variant(5); const o = await order([{ id: v.id, qty: 2 }]);
    await owner("duka_order_status", { p_id: o.id, p_status: "confirmed" });
    expect(await owner("duka_sales", { p_days: 30 })).toMatchObject({ orders: 1, pairs: 2 });
    expect((await owner("duka_export")).orders).toHaveLength(1);
    expect((await owner("duka_data")).orders[0].items).toHaveLength(1);
  });
});

describe("the smaller plan", () => {
  beforeEach(async () => { await db.exec("delete from stores; delete from posts; update settings set plan='duka'"); });
  it("stops at 60 shoes, also when restoring", async () => {
    await db.exec("insert into products(slug) select 'x'||g from generate_series(1,53) g");
    await expect(db.exec("insert into products(slug) values('y')")).rejects.toThrow(/limit_products/);
    await db.exec("update products set deleted_at=now() where slug='x1'; insert into products(slug) values('y')");
    await expect(db.exec("update products set deleted_at=null where slug='x1'")).rejects.toThrow(/limit_products/);
  });
  it("one shop, one login, no promo codes, posts or sales report", async () => {
    const store = { name: "A", lat: -6.8, lng: 39.2 };
    await owner("duka_save_row", { p_kind: "store", p: store });
    await expect(owner("duka_save_row", { p_kind: "store", p: store })).rejects.toThrow(/limit_stores/);
    await db.query("insert into auth.users values ($1,'h')", [HELPER]);
    await expect(db.query("insert into staff values ($1,'h','helper')", [HELPER])).rejects.toThrow(/limit_logins/);
    await expect(owner("duka_save_row", { p_kind: "promo", p: { code: "ABC", percent: 5 } })).rejects.toThrow(/pro_only/);
    await expect(owner("duka_save_row", { p_kind: "post", p: { title: "A" } })).rejects.toThrow(/pro_only/);
    await expect(owner("duka_sales", { p_days: 7 })).rejects.toThrow(/pro_only/);
    const v = await variant(5);
    await expect(order([{ id: v.id, qty: 1 }], { promo: "KARIBU10" })).rejects.toThrow(/promo_bad/);
  });
});

it("every table has row level security", async () => {
  const { rows } = await db.query<any>("select relname from pg_class where relnamespace='public'::regnamespace and relkind='r' and not relrowsecurity");
  expect(rows).toEqual([]);
});
