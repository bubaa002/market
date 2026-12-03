import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
export const env = process.env;
export const URL_ = env.NEXT_PUBLIC_SUPABASE_URL, PUB = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SECRET = env.SUPABASE_SECRET_KEY;
const missing = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"].filter((k) => !env[k]);
if (missing.length) { console.error(`✗ Missing in .env.local: ${missing.join(", ")}`); process.exit(1); }
if (PUB === SECRET) { console.error("✗ The publishable key and the secret key are the same. The secret key must never be public."); process.exit(1); }
const opt = { auth: { persistSession: false, autoRefreshToken: false } };
export const admin = createClient(URL_, SECRET, opt);
export const visitor = createClient(URL_, PUB, opt);
