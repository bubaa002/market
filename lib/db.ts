import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { demoMode, needConnection, SUPABASE_KEY, SUPABASE_SECRET, SUPABASE_URL } from "./mode";

/** An expected problem (sold out, wrong code…) that has its own message for the user. */
export class StoreError extends Error {
  constructor(public code: string, public detail?: string) { super(code); }
}
const KNOWN = /\b(gone|stock|empty_bag|bad_qty|bad_phone|bad_zone|need_[a-z]+|promo_[a-z]+|too_many|try_again|bad_contact|not_bought|not_allowed|not_found|limit_[a-z]+|pro_only|bad_action)\b(?::(.+))?/;
function fail(message: string): never {
  if (/permission denied|JWT|not authenticated/i.test(message)) throw new StoreError("not_allowed");
  const m = message.match(KNOWN);
  if (m) throw new StoreError(m[1], m[2]);
  throw new Error(message);
}

const g = globalThis as unknown as { _pg?: Promise<import("@electric-sql/pglite").PGlite> };
async function local(role: "anon" | "authenticated" | "service_role", uid: string | null, fn: string, args: Record<string, unknown>) {
  const { openDb, call } = await import("./pg");
  g._pg ??= openDb();
  try { return await call(await g._pg, role, uid, fn, args); } catch (e) { fail((e as Error).message); }
}

/** The signed-in person's connection: their cookies, their permissions. */
export async function userClient() {
  needConnection();
  const jar = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => { try { list.forEach((c) => jar.set(c.name, c.value, c.options)); } catch { /* read-only during page render; middleware refreshes */ } },
    },
  });
}
export function adminClient() {
  needConnection();
  return createClient(SUPABASE_URL, SUPABASE_SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function asVisitor<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  if (demoMode) return (await local("anon", null, fn, args)) as T;
  needConnection();
  const { data, error } = await createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } }).rpc(fn, args);
  if (error) fail(error.message);
  return data as T;
}
export async function asServer<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  if (demoMode) return (await local("service_role", null, fn, args)) as T;
  const { data, error } = await adminClient().rpc(fn, args);
  if (error) fail(error.message);
  return data as T;
}
export async function asStaff<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  if (demoMode) {
    const { DEMO_OWNER } = await import("./pg");
    if ((await cookies()).get("duka_demo")?.value !== "1") throw new StoreError("not_allowed");
    return (await local("authenticated", DEMO_OWNER, fn, args)) as T;
  }
  const { data, error } = await (await userClient()).rpc(fn, args);
  if (error) fail(error.message);
  return data as T;
}
