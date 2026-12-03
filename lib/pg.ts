// A real Postgres running inside Node (PGlite), loaded with the same migrations as Supabase.
// Used for local development, the test suite and DEMO_MODE. Never used when Supabase keys are present.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const sql = (f: string) => readFileSync(join(process.cwd(), "supabase", f), "utf8");
export const DEMO_OWNER = "00000000-0000-4000-8000-000000000001";

// What Supabase provides before our migrations run.
const SUPABASE_STUB = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema extensions; create schema auth;
grant usage on schema public, extensions, auth to anon, authenticated, service_role;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
grant execute on function auth.uid() to anon, authenticated, service_role;`;

export async function openDb({ demo = true }: { demo?: boolean } = {}) {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(SUPABASE_STUB);
  await db.exec(sql("migrations/0001_store.sql"));
  await db.exec(sql("migrations/0003_pages.sql"));
  await db.exec(sql("migrations/0004_words.sql"));
  if (demo) {
    await db.exec(sql("seed/demo.sql"));
    await db.query("insert into auth.users values ($1, 'demo@example.com')", [DEMO_OWNER]);
    await db.query("insert into public.staff values ($1, 'demo@example.com', 'owner')", [DEMO_OWNER]);
  }
  return db;
}

export type Role = "anon" | "authenticated" | "service_role";
/** Runs one database function as the given role, the way Supabase's API would. */
export async function call(db: PGlite, role: Role, uid: string | null, fn: string, args: Record<string, unknown> = {}) {
  if (!/^[a-z_]+$/.test(fn)) throw new Error("bad function");
  const names = Object.keys(args).filter((n) => /^[a-z_]+$/.test(n));
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.uid', $1, true)", [uid ?? ""]);
    await tx.exec(`set local role ${role}`);
    const r = await tx.query<{ v: unknown }>(`select public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")}) as v`, names.map((n) => args[n]));
    return r.rows[0]?.v ?? null;
  });
}
