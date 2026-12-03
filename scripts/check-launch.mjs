// npm run check:launch    Says what still has to be done before the shop opens. Changes nothing.
import { admin, env, PUB, URL_, visitor } from "./env.mjs";

let bad = 0;
const ok = (good, yes, no) => { console.log(good ? `✓ ${yes}` : `✗ ${no}`); if (!good) bad++; };
const warn = (m) => console.log(`! ${m}`);

// 1. Privacy: a visitor must not be able to read private tables or run owner functions.
for (const t of ["orders", "order_items", "subscribers", "staff", "promo_codes", "rate_hits"]) {
  const { data, error } = await visitor.from(t).select("*").limit(1);
  ok(error || !data?.length, `Visitors can't read ${t}`, `DANGER: visitors can read ${t}`);
}
for (const fn of ["duka_data", "duka_export", "place_order", "track_order"]) {
  const { error } = await visitor.rpc(fn, fn === "place_order" ? { p: {}, p_ip: "x" } : fn === "track_order" ? { p_number: "x", p_phone: "x", p_ip: "x" } : {});
  ok(error?.code === "42501", `Visitors can't call ${fn}`, `Visitors may be able to call ${fn} (${error?.code ?? "no error"})`);
}
// price -1 can never be saved, so this test leaves nothing behind
const change = await visitor.from("products").insert({ name: "x", slug: "x", price: -1 });
ok(change.error?.code === "42501", "Visitors can't add products", "DANGER: visitors can add products");
const auth = await fetch(`${URL_}/auth/v1/settings`, { headers: { apikey: PUB } }).then((r) => r.json()).catch(() => null);
ok(auth?.disable_signup === true, "Public sign-up is off", "Turn off sign-ups: Supabase > Authentication > Sign In / Providers > Allow new users to sign up");

// 2. The owner's details
const { data: s, error } = await admin.from("settings").select("*").single();
if (error) { console.error(`✗ Can't read settings: ${error.message}`); process.exit(1); }
ok(s.plan === env.STORE_PLAN, `Plan: ${s.plan}`, `Plan is ${s.plan} but STORE_PLAN is ${env.STORE_PLAN}. Run setup:store`);
ok(/^255[67]\d{8}$/.test(s.whatsapp) && !/^255700000000$/.test(s.whatsapp), "WhatsApp number", `WhatsApp number is missing or not real (${s.whatsapp || "empty"})`);
ok(!["My Shop", "STRYDE"].includes(s.name), `Shop name: ${s.name}`, `The shop name is still ${s.name}`);
const { data: staff } = await admin.from("staff").select("role");
ok(staff?.some((x) => x.role === "owner"), "Owner login", "No owner login. Run setup:store -- --owner email");
const { data: stores } = await admin.from("stores").select("name, lat, lng");
ok(stores?.length, "Shop on the map", "No shop location added");
ok(!stores?.some((x) => /sample/i.test(x.name)), "No sample shops", "A sample shop location is still there");
const { data: zones } = await admin.from("delivery_zones").select("id");
if (!zones?.length) warn("No delivery areas: shoppers won't see a delivery fee.");

// 3. The shoes
const { data: p } = await admin.from("products").select("name, status, product_colours(id, product_images(url))").is("deleted_at", null);
const live = p?.filter((x) => x.status === "live") ?? [];
ok(live.length, `${live.length} shoes for sale`, "No shoes for sale");
ok(!live.some((x) => x.product_colours.some((c) => c.product_images.some((i) => i.url.startsWith("/shoes/")))), "No sample shoes", "Sample shoes are still for sale");
const { data: promos } = await admin.from("promo_codes").select("code");
if (s.welcome_code && !promos?.some((x) => x.code === s.welcome_code)) warn("The welcome code doesn't exist any more.");

// 4. The website itself
const { data: pages } = await admin.from("pages").select("slug, body, body_sw");
for (const slug of ["privacy", "terms", "returns", "delivery"]) ok((pages?.find((x) => x.slug === slug)?.body_sw ?? "").length > 60, `Page: ${slug}`, `The ${slug} page is missing or too short`);
ok(/^https:\/\/(?!localhost)/.test(env.NEXT_PUBLIC_SITE_URL ?? ""), `Address: ${env.NEXT_PUBLIC_SITE_URL}`, "NEXT_PUBLIC_SITE_URL must be the real https:// address");
ok((env.CRON_SECRET ?? "").length >= 16, "CRON_SECRET", "CRON_SECRET is missing or too short (16+ characters)");
ok(!env.DEMO_MODE, "Demo mode is off", "Remove DEMO_MODE");
if (/^https:/.test(env.NEXT_PUBLIC_SITE_URL ?? "")) {
  const base = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const home = await fetch(base).catch(() => null);
  ok(home?.ok, "The site opens", `The site doesn't open (${home?.status ?? "no answer"})`);
  ok(!!home?.headers.get("content-security-policy"), "Security headers", "Security headers are missing");
  const h = await fetch(`${base}/api/health`, { headers: { authorization: `Bearer ${env.CRON_SECRET}` } }).catch(() => null);
  ok(h?.ok, "Daily health check works", `Health check failed (${h?.status ?? "no answer"}). Is the same CRON_SECRET set in Vercel?`);
}
console.log(bad ? `\n${bad} thing${bad > 1 ? "s" : ""} to fix before opening.` : "\nReady to open.");
process.exit(bad ? 1 : 0);
