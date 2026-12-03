"use server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { adminClient, asStaff, StoreError, userClient } from "./db";
import { createClient } from "@supabase/supabase-js";
import { demoMode, siteUrl, SUPABASE_KEY, SUPABASE_URL } from "./mode";
import { TAG } from "./shop";
import type { DukaData, Order, OrderStatus, Product, Sales, Staff } from "./types";

type R<T> = { ok: true; data: T } | { ok: false; error: string; detail?: string };
async function run<T>(fn: () => Promise<T>, write = true): Promise<R<T>> {
  try {
    const data = await fn();
    if (write) revalidateTag(TAG);
    return { ok: true, data };
  } catch (e) {
    if (e instanceof StoreError) return { ok: false, error: e.code, detail: e.detail };
    console.error("[duka]", e);
    return { ok: false, error: "failed" };
  }
}

/* ---------------------------- signing in ---------------------------- */

export async function signIn(email: string, password: string): Promise<R<null>> {
  return run(async () => {
    if (demoMode) {
      if (password !== "demo") throw new StoreError("wrong");
      (await cookies()).set("duka_demo", "1", { httpOnly: true, sameSite: "lax", path: "/" });
      return null;
    }
    const sb = await userClient();
    const { error } = await sb.auth.signInWithPassword({ email: String(email).trim(), password: String(password) });
    if (error) throw new StoreError(error.status === 429 ? "too_many" : "wrong");
    const { data } = await sb.rpc("duka_me");
    if (!data) { await sb.auth.signOut(); throw new StoreError("wrong"); }
    return null;
  }, false);
}
export async function signOut() {
  if (demoMode) (await cookies()).delete("duka_demo");
  else await (await userClient()).auth.signOut();
}
/** From an invite or reset link (emailed, or sent on WhatsApp): sets the password and signs the person in. */
export async function acceptLink(link: { access: string; refresh: string } | { code: string; type: "invite" | "recovery" }, password: string): Promise<R<null>> {
  return run(async () => {
    if (demoMode) throw new StoreError("demo");
    if (String(password).length < 8) throw new StoreError("short");
    const sb = await userClient();
    const { error } = "code" in link ? await sb.auth.verifyOtp({ token_hash: String(link.code), type: link.type === "recovery" ? "recovery" : "invite" }) : await sb.auth.setSession({ access_token: String(link.access), refresh_token: String(link.refresh) });
    if (error) throw new StoreError("expired");
    const { error: bad } = await sb.auth.updateUser({ password: String(password) });
    const same = !!bad && /different|same/i.test(bad.message); // already their password: just let them in
    if (bad && !same) { await sb.auth.signOut(); throw new StoreError(/weak|short|least/i.test(bad.message) ? "short" : "expired"); }
    const { data } = await sb.rpc("duka_me");
    if (!data) { await sb.auth.signOut(); throw new StoreError("not_linked"); }
    return null;
  }, false);
}
/** Always says yes, so nobody can find out which emails have a login. */
export async function forgotPassword(email: string): Promise<R<null>> {
  return run(async () => {
    if (demoMode) throw new StoreError("demo");
    // not the cookie client: the link must also open on another phone
    const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, flowType: "implicit" } });
    const { error } = await sb.auth.resetPasswordForEmail(String(email).trim(), { redirectTo: `${siteUrl()}/duka` });
    if (error?.status === 429) throw new StoreError("too_many");
    if (error) console.error("[duka] reset email", error.code);
    return null;
  }, false);
}
export async function changePassword(password: string): Promise<R<null>> {
  return run(async () => {
    if (String(password).length < 8) throw new StoreError("short");
    if (demoMode) return null;
    const { error } = await (await userClient()).auth.updateUser({ password: String(password) });
    if (error) throw new StoreError(/different|same/i.test(error.message) ? "same" : /weak|short|least/i.test(error.message) ? "short" : "failed");
    return null;
  }, false);
}

/* ---------------------------- the shop ---------------------------- */

export async function getData() { return run(async () => ({ me: await asStaff<Staff>("duka_me"), data: await asStaff<DukaData>("duka_data") }), false); }
export async function saveProduct(p: unknown) { return run(() => asStaff<Product>("duka_save_product", { p })); }
export async function setProduct(id: string, action: "delete" | "restore" | "hide" | "show" | "sold_out") { return run(() => asStaff<null>("duka_set_product", { p_id: id, p_action: action })); }
export async function setOrder(id: string, status: OrderStatus) { return run(() => asStaff<Order>("duka_order_status", { p_id: id, p_status: status })); }
export async function setPaid(id: string, paid: boolean) { return run(() => asStaff<null>("duka_order_paid", { p_id: id, p_paid: paid })); }
export async function setReview(id: string, status: "approved" | "hidden") { return run(() => asStaff<null>("duka_review", { p_id: id, p_status: status })); }
export async function saveSettings(p: unknown) { return run(() => asStaff<null>("duka_save_settings", { p })); }
export async function saveRow(kind: string, p: unknown) { return run(() => asStaff<null>("duka_save_row", { p_kind: kind, p })); }
export async function getSales(days: number) { return run(() => asStaff<Sales>("duka_sales", { p_days: Math.trunc(Number(days)) || 30 }), false); }
export async function getExport() { return run(() => asStaff<DukaData>("duka_export"), false); }
export async function deleteRow(kind: string, id: string) {
  return run(async () => {
    await asStaff<null>("duka_delete_row", { p_kind: kind, p_id: id });
    if (kind === "staff" && !demoMode) {
      // the row-level rules above decided whether this was allowed; only remove the login if the row is really gone
      const admin = adminClient();
      const { data } = await admin.from("staff").select("user_id").eq("user_id", id).maybeSingle();
      if (!data) await admin.auth.admin.deleteUser(id);
    }
    return null;
  });
}

/**
 * A link for a new helper (or a fresh one for a helper who lost theirs) to send on WhatsApp.
 * The code sits after the #, and is only used up when they press Save, so a chat app's link preview can't spend it.
 */
export async function inviteHelper(to: string): Promise<R<string>> {
  return run(async () => {
    const me = await asStaff<Staff | null>("duka_me");
    if (me?.role !== "owner") throw new StoreError("not_allowed");
    if (demoMode) throw new StoreError("demo");
    const email = String(to).trim().toLowerCase(), admin = adminClient();
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new StoreError("bad_email");
    const { data: known } = await admin.from("staff").select("user_id, role").eq("email", email).maybeSingle();
    if (known && known.role !== "helper") throw new StoreError("exists");
    const { data, error } = await admin.auth.admin.generateLink({ type: known ? "recovery" : "invite", email });
    if (error || !data.user) throw new StoreError(/already|exists|registered/i.test(error?.message ?? "") ? "exists" : "bad_email");
    if (!known) {
      const { error: e2 } = await admin.from("staff").insert({ user_id: data.user.id, email, role: "helper" });
      if (e2) { await admin.auth.admin.deleteUser(data.user.id); throw new StoreError(/limit_logins/.test(e2.message) ? "limit_logins" : "failed"); }
    }
    return `${siteUrl()}/duka#${known ? "reset" : "invite"}=${data.properties.hashed_token}`;
  }, false);
}

/* ---------------------------- photos ---------------------------- */

export async function uploadPhoto(form: FormData): Promise<R<string>> {
  return run(async () => {
    const f = form.get("photo");
    if (!(f instanceof File) || !f.size || f.size > 3_000_000) throw new StoreError("bad_photo");
    const b = Buffer.from(await f.arrayBuffer());
    // look at the file itself, not its name
    const jpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    const png = b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const webp = b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP";
    const ext = jpg ? "jpg" : png ? "png" : webp ? "webp" : null;
    if (!ext) throw new StoreError("bad_photo");
    if (!(await asStaff<Staff | null>("duka_me"))) throw new StoreError("not_allowed");
    const name = `${randomUUID()}.${ext}`;
    if (demoMode) {
      const dir = join(tmpdir(), "stryde-photos");
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, name), b);
      return `/local-photos/${name}`;
    }
    const { error } = await (await userClient()).storage.from("photos").upload(name, b, { contentType: ext === "jpg" ? "image/jpeg" : `image/${ext}`, cacheControl: "31536000" });
    if (error) throw new StoreError("bad_photo");
    return `${SUPABASE_URL}/storage/v1/object/public/photos/${name}`;
  }, false);
}
