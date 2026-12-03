// npm run setup:store -- --owner owner@shop.com --name "My Shop"
// Safe to run again: it sets the plan and makes sure the owner can sign in. It never deletes anything.
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { admin, env } from "./env.mjs";

const { values: a } = parseArgs({ options: { owner: { type: "string" }, name: { type: "string" }, "reset-password": { type: "boolean" } } });
const stop = (m) => { console.error(`✗ ${m}`); process.exit(1); };
const plan = env.STORE_PLAN;
if (!["duka", "pro"].includes(plan)) stop("STORE_PLAN must be duka or pro.");
if (a.name && a.name.length > 14) stop("The shop name can be at most 14 letters, so it fits the design.");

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
  const password = randomBytes(9).toString("base64url");
  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) stop(error.message);
    user = data.user;
    console.log(`✓ Owner created. First password (shown once): ${password}`);
  } else if (a["reset-password"]) {
    const { error } = await admin.auth.admin.updateUserById(user.id, { password });
    if (error) stop(error.message);
    console.log(`✓ New password (shown once): ${password}`);
  } else console.log("✓ Owner login already exists (add --reset-password for a new password)");
  const { error } = await admin.from("staff").upsert({ user_id: user.id, email, role: "owner" });
  if (error) stop(error.message);
  console.log("✓ Owner can manage the shop. Ask them to change the password in Duka > Password & backup.");
} else console.log("· No --owner given, so no login was created.");
