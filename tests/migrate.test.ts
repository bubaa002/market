import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { expect, it } from "vitest";
import { migrate } from "../scripts/migrate-lib.mjs";

const fresh = async () => {
  const pg = new PGlite({ extensions: { pgcrypto } });
  await pg.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema extensions; create schema auth; create schema storage; create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid, bucket_id text); alter table storage.objects enable row level security;`);
  return { pg, db: { exec: (s: string) => pg.exec(s), query: async (s: string, p?: unknown[]) => (await pg.query(s, p)).rows as Record<string, string>[] } };
};

it("sets up an empty database once, and repeating it changes nothing", async () => {
  const { pg, db } = await fresh();
  expect(await migrate(db, { plan: "duka" })).toContain("applied 0001_store.sql");
  expect((await db.query("select count(*)::int as n from public.pages"))[0].n).toBe(8);
  expect(await migrate(db, {})).toEqual([]);
  // sample shoes only go into an empty shop
  expect(await migrate(db, { sample: true })).toContain("loaded sample shoes");
  expect(await migrate(db, { sample: true })).toEqual([]);
  // the owner must already have a login
  expect((await migrate(db, { owner: "a@example.com" }))[0]).toMatch(/no login yet/);
  await pg.exec("insert into auth.users values ('00000000-0000-4000-8000-000000000009', 'A@example.com')");
  expect(await migrate(db, { owner: "a@example.com" })).toEqual(["owner can sign in at /duka"]);
  expect(await migrate(db, { owner: "a@example.com" })).toEqual([]);
}, 60000);

it("refuses a database that belongs to something else", async () => {
  const { pg, db } = await fresh();
  await pg.exec("create table public.orders (id int)");
  await expect(migrate(db, {})).rejects.toThrow(/Nothing was changed/);
}, 60000);
