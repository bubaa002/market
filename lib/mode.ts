import "server-only";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const SUPABASE_SECRET = process.env.SUPABASE_SECRET_KEY ?? "";
const connected = !!(SUPABASE_URL && SUPABASE_KEY && SUPABASE_SECRET);
const anyKey = !!(SUPABASE_URL || SUPABASE_KEY || SUPABASE_SECRET);

/** Sample data in memory. Never used when any Supabase key is set, so a real shop can't fall back to sample shoes. */
export const demoMode = !anyKey && (process.env.NODE_ENV !== "production" || process.env.DEMO_MODE === "1");
export function needConnection() {
  if (!connected) throw new Error("This shop isn't connected to its database. Set the three Supabase keys (see .env.example).");
}
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3500")).replace(/\/$/, "");
