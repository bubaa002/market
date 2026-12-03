import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const OURS = ["settings", "products", "orders", "staff"];

/**
 * Brings a Supabase database up to date. Each file runs once, all or nothing.
 * Recorded where the Supabase CLI records it, so `supabase db push` agrees.
 * db = { exec(sql), query(sql, params) -> rows }
 * @param {any} db
 * @param {{ dir?: string, plan?: string, owner?: string, sample?: boolean }} [options]
 */
export async function migrate(db, { dir = "supabase/migrations", plan, owner, sample } = {}) {
  const log = [];
  await db.exec(`create schema if not exists supabase_migrations;
    create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);`);
  await db.exec("select pg_advisory_lock(727001)"); // two deploys at once: the second waits
  try {
    const done = new Set((await db.query("select version from supabase_migrations.schema_migrations")).map((r) => r.version));
    if (!done.has("0001")) {
      const clash = await db.query("select table_name from information_schema.tables where table_schema = 'public' and table_name = any($1)", [OURS]);
      if (clash.length) throw new Error(`This database already has other tables (${clash.map((r) => r.table_name).join(", ")}). Nothing was changed. Use an empty database.`);
    }
    for (const f of readdirSync(dir).filter((x) => /^\d+_.+\.sql$/.test(x)).sort()) {
      const [, version, name] = f.match(/^(\d+)_(.+)\.sql$/);
      if (done.has(version)) continue;
      try {
        await db.exec(`begin;\n${readFileSync(join(dir, f), "utf8")}\n;insert into supabase_migrations.schema_migrations (version, name) values ('${version}', '${name.replace(/'/g, "''")}');\ncommit;`);
      } catch (e) { await db.exec("rollback"); throw new Error(`${f}: ${e.message}`); }
      log.push(`applied ${f}`);
    }
    if (sample && !(await db.query("select 1 from public.products limit 1")).length && !(await db.query("select 1 from public.stores limit 1")).length) {
      try { await db.exec(`begin;\n${readFileSync(join(dir, "../seed/demo.sql"), "utf8")}\n;commit;`); } catch (e) { await db.exec("rollback"); throw new Error(`demo.sql: ${e.message}`); }
      log.push("loaded sample shoes");
    }
    if (plan) { await db.query("update public.settings set plan = $1 where id = 1", [plan]); log.push(`plan ${plan}`); }
    if (owner) {
      const u = await db.query("select id from auth.users where lower(email) = lower($1)", [owner]);
      if (!u.length) log.push("OWNER_EMAIL has no login yet: add that user in Supabase > Authentication > Users, then redeploy");
      else if ((await db.query("insert into public.staff (user_id, email, role) select $1, $2, 'owner' where not exists (select 1 from public.staff where user_id = $1) returning 1", [u[0].id, owner.toLowerCase()])).length) log.push("owner can sign in at /duka");
    }
    await db.exec("notify pgrst, 'reload schema'");
  } finally { await db.exec("select pg_advisory_unlock(727001)"); }
  return log;
}
