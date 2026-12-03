// npm run setup:store -- --owner owner@shop.com --name "My Shop"
// Safe to run again: it sets the plan and makes sure the owner can sign in. It never deletes anything.
import { parseArgs } from "node:util";
import { admin, env } from "./env.mjs";

const { values: a } = parseArgs({ options: { owner: { type: "string" }, name: { type: "string" }, link: { type: "boolean" } } });
const stop = (m) => { console.error(`✗ ${m}`); process.exit(1); };
const plan = env.STORE_PLAN;
if (!["duka", "pro"].includes(plan)) stop("STORE_PLAN must be duka or pro.");
if (a.name && a.name.length > 24) stop("The shop name can be at most 24 letters, so it fits the design.");

const set = await admin.from("settings").update({ plan, ...(a.name ? { name: a.name } : {}) }).eq("id", 1).select("name, plan");
if (set.error) stop(`Database not ready (${set.error.message}). Run the migrations first: npx supabase db push`);
if (!set.data.length) stop("The settings row is missing. Run the migrations again.");
console.log(`✓ ${set.data[0].name}: plan ${plan}`);

const bucket = await admin.storage.getBucket("photos");
if (bucket.error) stop("The photos bucket is missing. Run migration 0002.");
console.log("✓ Photo storage");

if (a.owner) {
  const email = a.owner.trim().toLowerCase();
  let user;
  for (let page = 1; !user; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) stop(error.message);
    user = data.users.find((u) => u.email === email);
    if (data.users.length < 200) break;
  }
  const site = (env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  if (!/^https:\/\/(?!localhost)/.test(site)) stop("Set NEXT_PUBLIC_SITE_URL to the shop's real https:// address first, so the link opens on the owner's phone.");
  let link = "";
  if (!user || a.link) {
    const type = user ? "recovery" : "invite";
    const { data, error } = await admin.auth.admin.generateLink({ type, email });
    if (error) stop(error.message);
    user = data.user;
    link = `${site}/duka#${type === "invite" ? "invite" : "reset"}=${data.properties.hashed_token}`;
  } else console.log("✓ Owner login already exists (add --link for a new password link)");
  const { error } = await admin.from("staff").upsert({ user_id: user.id, email, role: "owner" });
  if (error) stop(error.message);
  console.log("✓ Owner can manage the shop.");
  if (link) console.log(`\nSend this to the owner on WhatsApp. They choose their own password. It works once and expires soon:\n${link}`);
} else console.log("· No --owner given, so no login was created.");
