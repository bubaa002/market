// Runs before every production build on Vercel. Does nothing anywhere else, so previews can't change the real shop.
import pg from "pg";
import { migrate } from "./migrate-lib.mjs";

const raw = process.env.POSTGRES_URL_NON_POOLING;
if (process.env.VERCEL_ENV !== "production" || !raw) { console.log("· Database setup skipped"); process.exit(0); }
const url = new URL(raw);
url.searchParams.delete("sslmode"); // set below; Supabase signs its own certificate
const client = new pg.Client({ connectionString: url.toString(), ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 20000 });
try {
  await client.connect();
  const db = { exec: (s) => client.query(s), query: async (s, p) => (await client.query(s, p)).rows };
  const plan = process.env.STORE_PLAN;
  if (plan && !["duka", "pro"].includes(plan)) throw new Error("STORE_PLAN must be duka or pro");
  const log = await migrate(db, { plan, owner: process.env.OWNER_EMAIL?.trim(), sample: process.env.SAMPLE_SHOP === "1" });
  console.log(log.length ? log.map((x) => `✓ ${x}`).join("\n") : "✓ Database is up to date");
} catch (e) { console.error(`✗ Database setup failed: ${e.message}`); process.exitCode = 1; }
finally { await client.end().catch(() => {}); }
