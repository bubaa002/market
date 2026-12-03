-- STRYDE store: tables, security and the functions the website calls.
-- Rules of thumb:
--   * every table has row level security
--   * shoppers read published things only, and write only through the server-only functions below
--   * prices, fees, discounts and stock are always worked out here, never trusted from the browser

create extension if not exists pgcrypto with schema extensions;

/* ------------------------------ tables ------------------------------ */

create table public.settings (
  id int primary key default 1 check (id = 1),
  plan text not null default 'duka' check (plan in ('duka', 'pro')),
  name text not null default 'My Shop' check (char_length(name) between 1 and 14),
  tagline text not null default '' check (char_length(tagline) <= 40),
  currency text not null default 'TZS',
  whatsapp text not null default '' check (whatsapp ~ '^[0-9]{0,15}$'),
  email text not null default '',
  city text not null default 'Dar es Salaam' check (char_length(city) <= 40),
  logo_url text not null default '',
  instagram text not null default '', tiktok text not null default '', facebook text not null default '',
  announcements text[] not null default '{}',
  accent text not null default 'ember' check (accent in ('ember', 'cobalt', 'forest', 'plum', 'ink')),
  hero_product_id uuid,
  drop_title text not null default '' check (char_length(drop_title) <= 40),
  drop_at timestamptz,
  free_delivery_over int not null default 0 check (free_delivery_over >= 0),
  return_days int not null default 7 check (return_days between 0 and 365),
  guarantee text not null default '' check (char_length(guarantee) <= 60),
  welcome_code text not null default ''
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, name text not null check (char_length(name) between 1 and 18),
  name_sw text not null default '' check (char_length(name_sw) <= 18), sort int not null default 0
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null default '' check (char_length(name) <= 40),
  category_id uuid references public.categories on delete set null,
  audience text[] not null default '{men,women}' check (audience <@ array['men', 'women', 'kids']),
  description text not null default '' check (char_length(description) <= 1200),
  upper text not null default '' check (char_length(upper) <= 60),
  sole text not null default '' check (char_length(sole) <= 60),
  lining text not null default '' check (char_length(lining) <= 60),
  care text not null default '' check (char_length(care) <= 200),
  price int not null default 0 check (price between 0 and 100000000),
  was int check (was is null or was > 0),
  is_new boolean not null default true,
  status text not null default 'draft' check (status in ('draft', 'live', 'hidden')),
  drop_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.products (status, created_at desc) where deleted_at is null;
create index on public.products (category_id);
alter table public.settings add foreign key (hero_product_id) references public.products on delete set null;
create index on public.settings (hero_product_id);

create table public.product_colours (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products on delete cascade,
  name text not null default '' check (char_length(name) <= 20),
  hex text not null default '#222222' check (hex ~ '^#[0-9a-fA-F]{6}$'),
  bg text not null default '#e8e5e1' check (bg ~ '^#[0-9a-fA-F]{6}$'),
  sort int not null default 0
);
create index on public.product_colours (product_id);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  colour_id uuid not null references public.product_colours on delete cascade,
  url text not null check (url ~ '^(/|https://)'), sort int not null default 0
);
create index on public.product_images (colour_id);

create table public.variants (
  id uuid primary key default gen_random_uuid(),
  colour_id uuid not null references public.product_colours on delete cascade,
  size numeric(4, 1) not null check (size between 15 and 55),
  stock int not null default 0 check (stock between 0 and 9999),
  unique (colour_id, size)
);

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  address text not null default '' check (char_length(address) <= 160),
  directions text not null default '' check (char_length(directions) <= 160),
  phone text not null default '',
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  hours jsonb not null default '{}', sort int not null default 0
);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  fee int not null default 0 check (fee >= 0), eta text not null default '' check (char_length(eta) <= 40), sort int not null default 0
);

create table public.promo_codes (
  code text primary key check (code ~ '^[A-Z0-9]{3,16}$'),
  percent int check (percent between 1 and 90), amount int check (amount > 0),
  min_total int not null default 0, ends_at timestamptz, max_uses int check (max_uses > 0), uses int not null default 0,
  once_per_phone boolean not null default true, active boolean not null default true,
  check ((percent is null) <> (amount is null))
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  name text not null, phone text not null,
  method text not null check (method in ('delivery', 'pickup')),
  store_id uuid references public.stores on delete set null, zone_name text not null default '',
  address text not null default '', lat double precision, lng double precision, note text not null default '',
  subtotal int not null, discount int not null default 0, fee int not null default 0, total int not null,
  promo_code text,
  status text not null default 'new' check (status in ('new', 'confirmed', 'sent', 'delivered', 'cancelled')),
  stock_taken boolean not null default false, paid boolean not null default false,
  lang text not null default 'en',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.orders (status, created_at desc);
create index on public.orders (phone);
create index on public.orders (store_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders on delete cascade,
  product_id uuid references public.products on delete set null,
  variant_id uuid references public.variants on delete set null,
  name text not null, colour text not null, size numeric(4, 1) not null, price int not null,
  qty int not null check (qty between 1 and 20), image text not null default ''
);
create index on public.order_items (order_id);
create index on public.order_items (product_id);
create index on public.order_items (variant_id);

create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  contact text not null, kind text not null check (kind in ('news', 'drop', 'restock')),
  variant_id uuid references public.variants on delete cascade,
  created_at timestamptz not null default now()
);
create unique index on public.subscribers (contact, kind, coalesce(variant_id, '00000000-0000-0000-0000-000000000000'));
create index on public.subscribers (variant_id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products on delete cascade,
  order_id uuid not null references public.orders on delete cascade,
  name text not null, rating int not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 3 and 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now(), unique (order_id, product_id)
);
create index on public.reviews (product_id);

create table public.pages (
  slug text primary key, title text not null, title_sw text not null default '',
  body text not null default '', body_sw text not null default '', sort int not null default 0
);

create table public.posts (
  id uuid primary key default gen_random_uuid(), slug text not null unique,
  title text not null check (char_length(title) between 1 and 80),
  excerpt text not null default '' check (char_length(excerpt) <= 160),
  body text not null default '', image text not null default '', live boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.staff (
  user_id uuid primary key references auth.users on delete cascade,
  email text not null, role text not null default 'helper' check (role in ('owner', 'helper'))
);

create table public.rate_hits (bucket text not null, at timestamptz not null default now());
create index on public.rate_hits (bucket, at);

/* ------------------------------ security ------------------------------ */

create schema if not exists private;
grant usage on schema private to anon, authenticated, service_role;

create function private.is_staff() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.staff where user_id = (select auth.uid())) $$;
create function private.is_owner() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.staff where user_id = (select auth.uid()) and role = 'owner') $$;
create function private.plan() returns text language sql stable security definer set search_path = '' as
$$ select plan from public.settings where id = 1 $$;
revoke all on function private.is_staff(), private.is_owner(), private.plan() from public;
grant execute on function private.is_staff(), private.is_owner(), private.plan() to anon, authenticated, service_role;

do $$ declare t text; begin
  foreach t in array array['settings','categories','products','product_colours','product_images','variants','stores','delivery_zones','promo_codes','orders','order_items','subscribers','reviews','pages','posts','staff','rate_hits'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
  -- shop staff: products
  foreach t in array array['categories','products','product_colours','product_images','variants'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy staff_all on public.%I for all to authenticated using ((select private.is_staff())) with check ((select private.is_staff()))', t);
  end loop;
  -- shop staff: the daily work. The money on an order is fixed once placed.
  foreach t in array array['orders','order_items','subscribers','reviews'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy staff_read on public.%I for select to authenticated using ((select private.is_staff()))', t);
  end loop;
  -- owner only: how the shop is set up
  foreach t in array array['stores','delivery_zones','promo_codes','pages','posts'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy owner_all on public.%I for all to authenticated using ((select private.is_owner())) with check ((select private.is_owner()))', t);
  end loop;
  -- public, read only
  foreach t in array array['settings','categories','products','product_colours','product_images','variants','stores','delivery_zones','reviews','pages','posts'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
  end loop;
  foreach t in array array['settings','categories','stores','delivery_zones','pages'] loop
    execute format('create policy public_read on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

create policy staff_update on public.orders for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
grant update (paid) on public.orders to authenticated;
create policy staff_update on public.reviews for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
grant update (status) on public.reviews to authenticated;

create policy public_read on public.products for select to anon, authenticated using (status = 'live' and deleted_at is null);
create policy public_read on public.product_colours for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id));
create policy public_read on public.product_images for select to anon, authenticated using (exists (select 1 from public.product_colours c where c.id = colour_id));
create policy public_read on public.variants for select to anon, authenticated using (exists (select 1 from public.product_colours c where c.id = colour_id));
create policy public_read on public.reviews for select to anon, authenticated using (status = 'approved');
create policy public_read on public.posts for select to anon, authenticated using (live);
create policy staff_list on public.staff for select to authenticated using (user_id = (select auth.uid()) or (select private.is_owner()));
create policy owner_remove on public.staff for delete to authenticated using ((select private.is_owner()) and user_id <> (select auth.uid()));
grant select, delete on public.staff to authenticated;

-- The owner edits settings, but never the plan.
create policy owner_update on public.settings for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
grant update (name, tagline, whatsapp, email, city, logo_url, instagram, tiktok, facebook, announcements, accent, hero_product_id, drop_title, drop_at, free_delivery_over, return_days, guarantee, welcome_code) on public.settings to authenticated;

/* ------------------------------ plan limits ------------------------------ */

create function private.check_limits() returns trigger language plpgsql security definer set search_path = '' as $$
declare pro boolean := private.plan() = 'pro';
begin
  perform pg_advisory_xact_lock(hashtext('limit_' || tg_table_name));
  if tg_table_name = 'staff' then
    if (select count(*) from public.staff) >= (case when pro then 5 else 1 end) then raise exception 'limit_logins'; end if;
  elsif pro then
    return new;
  elsif tg_table_name = 'products' then
    if new.deleted_at is null and (select count(*) from public.products where deleted_at is null and id <> new.id) >= 60 then raise exception 'limit_products'; end if;
  elsif tg_table_name = 'stores' then
    if (select count(*) from public.stores) >= 1 then raise exception 'limit_stores'; end if;
  else
    raise exception 'pro_only';
  end if;
  return new;
end $$;
create trigger limits before insert or update of deleted_at on public.products for each row execute function private.check_limits();
create trigger limits before insert on public.stores for each row execute function private.check_limits();
create trigger limits before insert on public.staff for each row execute function private.check_limits();
create trigger limits before insert on public.promo_codes for each row execute function private.check_limits();
create trigger limits before insert on public.posts for each row execute function private.check_limits();
create trigger limits before insert on public.reviews for each row execute function private.check_limits();

/* ------------------------------ reading the shop ------------------------------ */
-- "invoker" functions: row level security above decides what the caller can see.

create function public.shop_base() returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'settings', (select to_jsonb(s) - 'welcome_code' from public.settings s where id = 1),
    'categories', coalesce((select jsonb_agg(to_jsonb(c) order by c.sort, c.name) from public.categories c), '[]'),
    'stores', coalesce((select jsonb_agg(to_jsonb(s) order by s.sort, s.name) from public.stores s), '[]'),
    'zones', coalesce((select jsonb_agg(to_jsonb(z) order by z.sort, z.fee) from public.delivery_zones z), '[]'),
    'pages', coalesce((select jsonb_agg(to_jsonb(p) order by p.sort) from public.pages p), '[]'),
    'posts', coalesce((select jsonb_agg(to_jsonb(p) - 'body' order by p.created_at desc) from public.posts p where p.live), '[]'))
$$;

create function public.product_json(p public.products) returns jsonb language sql stable security invoker set search_path = '' as $$
  select to_jsonb(p) || jsonb_build_object(
    'category', (select c.slug from public.categories c where c.id = p.category_id),
    'colours', coalesce((select jsonb_agg(to_jsonb(c) || jsonb_build_object(
        'images', coalesce((select jsonb_agg(i.url order by i.sort) from public.product_images i where i.colour_id = c.id), '[]'),
        'variants', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'size', v.size, 'stock', v.stock) order by v.size) from public.variants v where v.colour_id = c.id), '[]')
      ) order by c.sort) from public.product_colours c where c.product_id = p.id), '[]'))
$$;

create function public.shop_products() returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(public.product_json(p) - 'description' - 'upper' - 'sole' - 'lining' - 'care' order by p.created_at desc, p.name), '[]')
  from public.products p where p.status = 'live' and p.deleted_at is null
$$;

create function public.shop_product(p_slug text) returns jsonb language sql stable security invoker set search_path = '' as $$
  select public.product_json(p) || jsonb_build_object('reviews', coalesce((select jsonb_agg(jsonb_build_object('name', r.name, 'rating', r.rating, 'body', r.body, 'at', r.created_at) order by r.created_at desc) from public.reviews r where r.product_id = p.id and r.status = 'approved'), '[]'))
  from public.products p where p.slug = p_slug and p.status = 'live' and p.deleted_at is null
$$;

create function public.shop_post(p_slug text) returns jsonb language sql stable security invoker set search_path = '' as
$$ select to_jsonb(p) from public.posts p where slug = p_slug and live $$;

create function public.shop_reviews() returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('count', count(*), 'average', round(avg(rating), 1),
    'latest', coalesce((select jsonb_agg(x) from (select r.name, r.rating, r.body, p.name as product from public.reviews r join public.products p on p.id = r.product_id where r.status = 'approved' order by r.created_at desc limit 8) x), '[]'))
  from public.reviews where status = 'approved'
$$;

create function public.health() returns int language sql stable security invoker set search_path = '' as $$ select count(*)::int from public.settings $$;

/* ------------------------------ shopper actions (server only) ------------------------------ */

create function private.rate(p_bucket text, p_max int, p_window interval) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_bucket));
  delete from public.rate_hits where at < now() - interval '1 day';
  if (select count(*) from public.rate_hits where bucket = p_bucket and at > now() - p_window) >= p_max then raise exception 'too_many'; end if;
  insert into public.rate_hits (bucket) values (p_bucket);
end $$;
revoke all on function private.rate(text, int, interval) from public;
grant execute on function private.rate(text, int, interval) to service_role;

-- 0712 345 678 / +255 712 345 678 → 255712345678
create function private.phone(p text) returns text language plpgsql immutable set search_path = '' as $$
declare d text := regexp_replace(coalesce(p, ''), '\D', '', 'g');
begin
  if d like '00%' then d := substr(d, 3); end if;
  if d ~ '^0[67]\d{8}$' then d := '255' || substr(d, 2); elsif d ~ '^[67]\d{8}$' then d := '255' || d; end if;
  if d !~ '^[1-9]\d{8,14}$' then raise exception 'bad_phone'; end if;
  return d;
end $$;
revoke all on function private.phone(text) from public;
grant execute on function private.phone(text) to service_role;

-- Works out an order. Used by the bag (to show a price) and by place_order (to fix it).
create function private.quote(p jsonb) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare s public.settings; z public.delivery_zones; pc public.promo_codes; ln jsonb; r record;
  items jsonb := '[]'; sub bigint := 0; disc int := 0; fee int := 0; q int; v_code text; ph text; promo_error text;
begin
  select * into s from public.settings where id = 1;
  if jsonb_typeof(p->'lines') is distinct from 'array' or jsonb_array_length(p->'lines') not between 1 and 30 then raise exception 'empty_bag'; end if;
  for ln in select jsonb_build_object('id', l->>'id', 'qty', sum((l->>'qty')::int)) from jsonb_array_elements(p->'lines') l group by l->>'id' order by 1 loop
    q := (ln->>'qty')::int;
    if q is null or q not between 1 and 20 then raise exception 'bad_qty'; end if;
    select v.id, v.size, v.stock, c.name as colour, pr.id as product_id, pr.name, pr.price, pr.drop_at,
      coalesce((select i.url from public.product_images i where i.colour_id = c.id order by i.sort limit 1), '') as image
      into r from public.variants v join public.product_colours c on c.id = v.colour_id join public.products pr on pr.id = c.product_id
      where v.id = (ln->>'id')::uuid and pr.status = 'live' and pr.deleted_at is null;
    if not found or r.drop_at > now() then raise exception 'gone:%', ln->>'id'; end if;
    if r.stock < q then raise exception 'stock:%', ln->>'id'; end if;
    sub := sub + r.price::bigint * q;
    items := items || jsonb_build_object('variant_id', r.id, 'product_id', r.product_id, 'name', r.name, 'colour', r.colour, 'size', r.size, 'price', r.price, 'qty', q, 'image', r.image);
  end loop;
  if sub > 1000000000 then raise exception 'bad_qty'; end if;
  v_code := upper(regexp_replace(coalesce(p->>'promo', ''), '\s', '', 'g'));
  if v_code <> '' then
    select * into pc from public.promo_codes c where c.code = v_code and c.active and s.plan = 'pro';
    if not found or (pc.ends_at is not null and pc.ends_at < now()) or (pc.max_uses is not null and pc.uses >= pc.max_uses) then promo_error := 'promo_bad';
    elsif sub < pc.min_total then promo_error := 'promo_min';
    else
      if pc.once_per_phone and coalesce(p->>'phone', '') <> '' then
        begin ph := private.phone(p->>'phone'); exception when others then ph := null; end;
        if exists (select 1 from public.orders o where o.phone = ph and o.promo_code = pc.code and o.status <> 'cancelled') then promo_error := 'promo_used'; end if;
      end if;
      if promo_error is null then disc := least(sub, coalesce(pc.amount, round(sub * pc.percent / 100.0)))::int; end if;
    end if;
  end if;
  if p->>'method' = 'delivery' and coalesce(p->>'zone', '') <> '' then
    select * into z from public.delivery_zones where id = (p->>'zone')::uuid;
    if not found then raise exception 'bad_zone'; end if;
    fee := case when s.free_delivery_over > 0 and sub - disc >= s.free_delivery_over then 0 else z.fee end;
  end if;
  return jsonb_build_object('items', items, 'subtotal', sub, 'discount', disc, 'fee', fee, 'total', sub - disc + fee,
    'promo', case when v_code <> '' and promo_error is null then v_code end, 'promo_error', promo_error, 'zone', z.name);
end $$;
revoke all on function private.quote(jsonb) from public;
grant execute on function private.quote(jsonb) to service_role;

create function public.quote_order(p jsonb) returns jsonb language sql stable security invoker set search_path = '' as $$ select private.quote(p) $$;

create function private.order_json(o public.orders) returns jsonb language sql stable security invoker set search_path = '' as $$
  select to_jsonb(o) || jsonb_build_object(
    'items', coalesce((select jsonb_agg(to_jsonb(i) - 'order_id' order by i.name, i.size) from public.order_items i where i.order_id = o.id), '[]'),
    'store', (select jsonb_build_object('name', s.name, 'address', s.address, 'lat', s.lat, 'lng', s.lng, 'phone', s.phone) from public.stores s where s.id = o.store_id))
$$;
revoke all on function private.order_json(public.orders) from public;
grant execute on function private.order_json(public.orders) to authenticated, service_role;

create function public.place_order(p jsonb, p_ip text) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare q jsonb; o public.orders; num text; n int := 0; ph text := private.phone(p->>'phone'); st uuid;
  alphabet constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
begin
  perform private.rate('order:' || p_ip, 8, interval '1 hour');
  if char_length(trim(coalesce(p->>'name', ''))) not between 2 and 60 then raise exception 'need_name'; end if;
  if coalesce(p->>'method', '') not in ('delivery', 'pickup') then raise exception 'need_method'; end if;
  if p->>'method' = 'delivery' then
    if coalesce(p->>'zone', '') = '' and exists (select 1 from public.delivery_zones) then raise exception 'need_zone'; end if;
    if coalesce(trim(p->>'address'), '') = '' and coalesce(p->>'lat', '') = '' then raise exception 'need_address'; end if;
  else
    select id into st from public.stores where id = nullif(p->>'store', '')::uuid;
    if st is null then raise exception 'need_store'; end if;
  end if;
  if coalesce(p->>'lat', '') <> '' and ((p->>'lat')::float8 not between -90 and 90 or coalesce(p->>'lng', '') = '' or (p->>'lng')::float8 not between -180 and 180) then raise exception 'need_address'; end if;
  if coalesce(p->>'promo', '') <> '' then perform 1 from public.promo_codes where code = upper(p->>'promo') for update; end if;
  q := private.quote(p);
  if q->>'promo_error' is not null then raise exception '%', q->>'promo_error'; end if;
  loop
    select string_agg(substr(alphabet, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % 31), 1), '') into num from generate_series(1, 6);
    exit when not exists (select 1 from public.orders where number = num);
    n := n + 1; if n > 20 then raise exception 'try_again'; end if;
  end loop;
  insert into public.orders (number, name, phone, method, store_id, zone_name, address, lat, lng, note, subtotal, discount, fee, total, promo_code, lang)
  values (num, trim(p->>'name'), ph, p->>'method', st, coalesce(q->>'zone', ''), left(trim(coalesce(p->>'address', '')), 300),
    case when p->>'method' = 'delivery' then nullif(p->>'lat', '')::float8 end, case when p->>'method' = 'delivery' then nullif(p->>'lng', '')::float8 end,
    left(trim(coalesce(p->>'note', '')), 300), (q->>'subtotal')::int, (q->>'discount')::int, (q->>'fee')::int, (q->>'total')::int, q->>'promo', case when p->>'lang' = 'sw' then 'sw' else 'en' end)
  returning * into o;
  insert into public.order_items (order_id, product_id, variant_id, name, colour, size, price, qty, image)
  select o.id, i.product_id, i.variant_id, i.name, i.colour, i.size, i.price, i.qty, i.image
  from jsonb_to_recordset(q->'items') as i(product_id uuid, variant_id uuid, name text, colour text, size numeric, price int, qty int, image text);
  if o.promo_code is not null then update public.promo_codes set uses = uses + 1 where code = o.promo_code; end if;
  return private.order_json(o);
end $$;

create function public.track_order(p_number text, p_phone text, p_ip text) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare o public.orders; ph text;
begin
  perform private.rate('track:' || p_ip, 20, interval '10 minutes');
  begin ph := private.phone(p_phone); exception when others then return null; end;
  select * into o from public.orders where number = upper(regexp_replace(p_number, '[^0-9A-Za-z]', '', 'g')) and phone = ph;
  if not found then return null; end if;
  return private.order_json(o);
end $$;

create function public.subscribe(p_contact text, p_kind text, p_variant uuid, p_ip text) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare c text := lower(trim(p_contact));
begin
  perform private.rate('sub:' || p_ip, 10, interval '1 hour');
  if c like '%@%' then
    if c !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' or char_length(c) > 120 then raise exception 'bad_contact'; end if;
  else
    begin c := private.phone(c); exception when others then raise exception 'bad_contact'; end;
  end if;
  insert into public.subscribers (contact, kind, variant_id) values (c, p_kind, case when p_kind = 'restock' then p_variant end) on conflict do nothing;
  return jsonb_build_object('code', case when p_kind = 'news' then (select s.welcome_code from public.settings s join public.promo_codes pc on pc.code = s.welcome_code and pc.active where s.plan = 'pro') end);
end $$;

-- Only someone with a delivered order can review, once per shoe.
create function public.add_review(p jsonb, p_ip text) returns void language plpgsql security invoker set search_path = '' as $$
declare o public.orders;
begin
  perform private.rate('review:' || p_ip, 10, interval '1 hour');
  select * into o from public.orders where number = upper(p->>'number') and phone = private.phone(p->>'phone') and status = 'delivered';
  if not found or not exists (select 1 from public.order_items where order_id = o.id and product_id = (p->>'product')::uuid) then raise exception 'not_bought'; end if;
  insert into public.reviews (product_id, order_id, name, rating, body)
  values ((p->>'product')::uuid, o.id, split_part(o.name, ' ', 1), (p->>'rating')::int, trim(p->>'body'))
  on conflict (order_id, product_id) do update set rating = excluded.rating, body = excluded.body, status = 'pending';
end $$;

/* ------------------------------ owner actions (signed in) ------------------------------ */

create function public.duka_me() returns jsonb language sql stable security invoker set search_path = '' as
$$ select to_jsonb(s) from public.staff s where user_id = (select auth.uid()) $$;

create function private.need_staff(owner_only boolean default false) returns void language plpgsql stable set search_path = '' as $$
begin
  if not (case when owner_only then private.is_owner() else private.is_staff() end) then raise exception 'not_allowed' using errcode = '42501'; end if;
end $$;
revoke all on function private.need_staff(boolean) from public;
grant execute on function private.need_staff(boolean) to authenticated;

create function public.duka_data() returns jsonb language plpgsql stable security invoker set search_path = '' as $$
begin
  perform private.need_staff();
  return public.shop_base() || jsonb_build_object(
    'settings', (select to_jsonb(s) from public.settings s where id = 1),
    'products', coalesce((select jsonb_agg(public.product_json(p) order by p.created_at desc) from public.products p where p.deleted_at is null), '[]'),
    'orders', coalesce((select jsonb_agg(private.order_json(o) order by o.created_at desc) from public.orders o where o.id in (select id from public.orders order by created_at desc limit 200)), '[]'),
    'reviews', coalesce((select jsonb_agg(to_jsonb(r) || jsonb_build_object('product', p.name) order by r.created_at desc) from public.reviews r join public.products p on p.id = r.product_id), '[]'),
    'promos', coalesce((select jsonb_agg(to_jsonb(c) order by c.code) from public.promo_codes c), '[]'),
    'posts', coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at desc) from public.posts p), '[]'),
    'subscribers', coalesce((select jsonb_agg(x) from (select s.contact, s.kind, s.created_at,
        (select p.name || ' · ' || trim_scale(v.size) from public.variants v join public.product_colours c on c.id = v.colour_id join public.products p on p.id = c.product_id where v.id = s.variant_id) as wants,
        (select v.stock from public.variants v where v.id = s.variant_id) as stock from public.subscribers s order by s.created_at desc limit 500) x), '[]'),
    'staff', coalesce((select jsonb_agg(to_jsonb(s) order by s.role desc, s.email) from public.staff s), '[]'));
end $$;

create function private.slug(p text) returns text language sql immutable set search_path = '' as
$$ select coalesce(nullif(trim(both '-' from regexp_replace(lower(p), '[^a-z0-9]+', '-', 'g')), ''), 'item') $$;
revoke all on function private.slug(text) from public;
grant execute on function private.slug(text) to authenticated, service_role;

-- Saves a shoe with its colours, photos and sizes in one go. Keeps ids so bags and stock alerts stay valid.
create function public.duka_save_product(p jsonb) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare pid uuid := nullif(p->>'id', '')::uuid; cat uuid := nullif(p->>'category_id', '')::uuid; rec public.products; c jsonb; v jsonb; cid uuid;
  keep_c uuid[] := '{}'; keep_s numeric[]; i int := 0; base text; s text; n int := 1; st text := coalesce(p->>'status', 'draft'); cols jsonb := coalesce(p->'colours', '[]');
begin
  perform private.need_staff();
  if st = 'live' then
    if char_length(trim(coalesce(p->>'name', ''))) < 2 then raise exception 'need_name'; end if;
    if coalesce((p->>'price')::int, 0) < 500 then raise exception 'need_price'; end if;
    if jsonb_array_length(cols) = 0 or exists (select 1 from jsonb_array_elements(cols) x where jsonb_array_length(x->'images') = 0) then raise exception 'need_photo'; end if;
    if exists (select 1 from jsonb_array_elements(cols) x where jsonb_array_length(x->'variants') = 0) then raise exception 'need_size'; end if;
  end if;
  if coalesce(trim(p->>'new_category'), '') <> '' then
    insert into public.categories (slug, name, sort) values (private.slug(p->>'new_category'), trim(p->>'new_category'), 100)
    on conflict (slug) do update set slug = excluded.slug returning id into cat;
  end if;
  if pid is null or not exists (select 1 from public.products where id = pid) then
    pid := coalesce(pid, gen_random_uuid());
    base := private.slug(coalesce(nullif(trim(p->>'name'), ''), 'shoe')); s := base;
    while exists (select 1 from public.products where slug = s) loop n := n + 1; s := base || '-' || n; end loop;
    insert into public.products (id, slug) values (pid, s);
  end if;
  update public.products set name = trim(coalesce(p->>'name', '')), category_id = cat,
    audience = coalesce((select array_agg(value) from jsonb_array_elements_text(coalesce(p->'audience', '[]'))), '{}'),
    description = coalesce(p->>'description', ''), upper = coalesce(p->>'upper', ''), sole = coalesce(p->>'sole', ''), lining = coalesce(p->>'lining', ''), care = coalesce(p->>'care', ''),
    price = coalesce((p->>'price')::int, 0), was = case when (p->>'was')::int > (p->>'price')::int then (p->>'was')::int end,
    is_new = coalesce((p->>'is_new')::boolean, false), status = st,
    drop_at = case when private.plan() = 'pro' then nullif(p->>'drop_at', '')::timestamptz end, updated_at = now()
  where id = pid returning * into rec;
  for c in select value from jsonb_array_elements(cols) loop
    cid := coalesce(nullif(c->>'id', '')::uuid, gen_random_uuid());
    insert into public.product_colours (id, product_id, name, hex, bg, sort) values (cid, pid, coalesce(c->>'name', ''), coalesce(c->>'hex', '#222222'), coalesce(c->>'bg', '#e8e5e1'), i)
    on conflict (id) do update set name = excluded.name, hex = excluded.hex, bg = excluded.bg, sort = excluded.sort where product_colours.product_id = pid;
    if not exists (select 1 from public.product_colours where id = cid and product_id = pid) then raise exception 'not_allowed'; end if;
    keep_c := keep_c || cid; i := i + 1;
    delete from public.product_images where colour_id = cid;
    insert into public.product_images (colour_id, url, sort) select cid, value, ordinality from jsonb_array_elements_text(c->'images') with ordinality;
    keep_s := '{}';
    for v in select value from jsonb_array_elements(coalesce(c->'variants', '[]')) loop
      keep_s := keep_s || (v->>'size')::numeric;
      -- 'was' = the amount the owner saw; only the difference is applied, so a sale confirmed meanwhile isn't undone
      insert into public.variants (colour_id, size, stock) values (cid, (v->>'size')::numeric, (v->>'stock')::int)
      on conflict (colour_id, size) do update set stock = least(9999, greatest(0, variants.stock + (v->>'stock')::int - coalesce((v->>'was')::int, variants.stock)));
    end loop;
    delete from public.variants where colour_id = cid and not size = any (keep_s);
  end loop;
  delete from public.product_colours where product_id = pid and not id = any (keep_c);
  return public.product_json(rec);
end $$;

create function public.duka_set_product(p_id uuid, p_action text) returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform private.need_staff();
  if p_action = 'delete' then update public.products set deleted_at = now() where id = p_id;
  elsif p_action = 'restore' then update public.products set deleted_at = null where id = p_id;
  elsif p_action = 'hide' then update public.products set status = 'hidden' where id = p_id and status = 'live';
  elsif p_action = 'show' then update public.products set status = 'live' where id = p_id and status = 'hidden';
  elsif p_action = 'sold_out' then update public.variants set stock = 0 where colour_id in (select id from public.product_colours where product_id = p_id);
  else raise exception 'bad_action'; end if;
end $$;

-- Confirming takes the shoes out of stock; cancelling puts them back. One transaction, rows locked.
create function public.duka_order_status(p_id uuid, p_status text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare o public.orders; i record;
begin
  perform private.need_staff();
  select * into o from public.orders where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if p_status not in ('new', 'confirmed', 'sent', 'delivered', 'cancelled') then raise exception 'bad_action'; end if;
  if p_status in ('confirmed', 'sent', 'delivered') and not o.stock_taken then
    for i in select variant_id, sum(qty)::int as qty, min(name) as name from public.order_items where order_id = o.id group by variant_id order by variant_id loop
      if i.variant_id is null then raise exception 'stock:%', i.name; end if;
      update public.variants set stock = stock - i.qty where id = i.variant_id and stock >= i.qty;
      if not found then raise exception 'stock:%', i.name; end if;
    end loop;
    o.stock_taken := true;
  elsif p_status in ('cancelled', 'new') and o.stock_taken then
    for i in select variant_id, sum(qty)::int as qty from public.order_items where order_id = o.id and variant_id is not null group by variant_id order by variant_id loop
      update public.variants set stock = least(9999, stock + i.qty) where id = i.variant_id;
    end loop;
    o.stock_taken := false;
  end if;
  if o.promo_code is not null and (p_status = 'cancelled') <> (o.status = 'cancelled') then
    update public.promo_codes set uses = greatest(0, uses + case when p_status = 'cancelled' then -1 else 1 end) where code = o.promo_code;
  end if;
  update public.orders set status = p_status, stock_taken = o.stock_taken, updated_at = now() where id = p_id returning * into o;
  return private.order_json(o);
end $$;

create function public.duka_order_paid(p_id uuid, p_paid boolean) returns void language plpgsql security invoker set search_path = '' as
$$ begin perform private.need_staff(); update public.orders set paid = p_paid where id = p_id; end $$;

create function public.duka_review(p_id uuid, p_status text) returns void language plpgsql security invoker set search_path = '' as
$$ begin perform private.need_staff(); update public.reviews set status = p_status where id = p_id; end $$;

create function public.duka_save_settings(p jsonb) returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform private.need_staff(true);
  if coalesce(trim(p->>'name'), 'x') = '' then raise exception 'need_name'; end if;
  update public.settings s set
    name = coalesce(trim(p->>'name'), s.name), tagline = coalesce(p->>'tagline', s.tagline),
    whatsapp = case when p ? 'whatsapp' then regexp_replace(regexp_replace(p->>'whatsapp', '\D', '', 'g'), '^0([67]\d{8})$', '255\1') else s.whatsapp end,
    email = coalesce(p->>'email', s.email), city = coalesce(p->>'city', s.city), logo_url = coalesce(p->>'logo_url', s.logo_url),
    instagram = coalesce(p->>'instagram', s.instagram), tiktok = coalesce(p->>'tiktok', s.tiktok), facebook = coalesce(p->>'facebook', s.facebook),
    announcements = case when p ? 'announcements' then coalesce((select array_agg(left(trim(value), 60)) from (select value from jsonb_array_elements_text(p->'announcements') limit 5) a where trim(value) <> ''), '{}') else s.announcements end,
    accent = coalesce(p->>'accent', s.accent),
    hero_product_id = case when p ? 'hero_product_id' then nullif(p->>'hero_product_id', '')::uuid else s.hero_product_id end,
    drop_title = coalesce(p->>'drop_title', s.drop_title), drop_at = case when p ? 'drop_at' then nullif(p->>'drop_at', '')::timestamptz else s.drop_at end,
    free_delivery_over = coalesce((p->>'free_delivery_over')::int, s.free_delivery_over), return_days = coalesce((p->>'return_days')::int, s.return_days),
    guarantee = coalesce(p->>'guarantee', s.guarantee), welcome_code = coalesce(upper(p->>'welcome_code'), s.welcome_code)
  where id = 1;
end $$;

-- Small lists: stores, delivery zones, categories, promo codes, posts, pages.
create function public.duka_save_row(p_kind text, p jsonb) returns void language plpgsql security invoker set search_path = '' as $$
declare rid uuid := coalesce(nullif(p->>'id', '')::uuid, gen_random_uuid()); s text; base text; n int := 1;
begin
  perform private.need_staff(p_kind <> 'category');
  if p_kind = 'store' then
    if exists (select 1 from public.stores where id = rid) then
      update public.stores set name = trim(p->>'name'), address = coalesce(p->>'address', ''), directions = coalesce(p->>'directions', ''), phone = coalesce(p->>'phone', ''), lat = (p->>'lat')::float8, lng = (p->>'lng')::float8, hours = coalesce(p->'hours', '{}') where id = rid;
    else
      insert into public.stores (id, name, address, directions, phone, lat, lng, hours) values (rid, trim(p->>'name'), coalesce(p->>'address', ''), coalesce(p->>'directions', ''), coalesce(p->>'phone', ''), (p->>'lat')::float8, (p->>'lng')::float8, coalesce(p->'hours', '{}'));
    end if;
  elsif p_kind = 'zone' then
    insert into public.delivery_zones (id, name, fee, eta) values (rid, trim(p->>'name'), (p->>'fee')::int, coalesce(p->>'eta', ''))
    on conflict (id) do update set name = excluded.name, fee = excluded.fee, eta = excluded.eta;
  elsif p_kind = 'category' then
    if exists (select 1 from public.categories where id = rid) then
      update public.categories set name = trim(p->>'name'), name_sw = coalesce(p->>'name_sw', '') where id = rid;
    else
      insert into public.categories (id, slug, name, name_sw, sort) values (rid, private.slug(p->>'name'), trim(p->>'name'), coalesce(p->>'name_sw', ''), 100);
    end if;
  elsif p_kind = 'promo' then
    if private.plan() <> 'pro' then raise exception 'pro_only'; end if;
    insert into public.promo_codes (code, percent, amount, min_total, ends_at, max_uses, once_per_phone, active)
    values (upper(trim(p->>'code')), nullif(p->>'percent', '')::int, nullif(p->>'amount', '')::int, coalesce(nullif(p->>'min_total', '')::int, 0), nullif(p->>'ends_at', '')::timestamptz, nullif(p->>'max_uses', '')::int, coalesce((p->>'once_per_phone')::boolean, true), coalesce((p->>'active')::boolean, true))
    on conflict (code) do update set percent = excluded.percent, amount = excluded.amount, min_total = excluded.min_total, ends_at = excluded.ends_at, max_uses = excluded.max_uses, once_per_phone = excluded.once_per_phone, active = excluded.active;
  elsif p_kind = 'post' then
    if private.plan() <> 'pro' then raise exception 'pro_only'; end if;
    if exists (select 1 from public.posts where id = rid) then
      update public.posts set title = trim(p->>'title'), excerpt = coalesce(p->>'excerpt', ''), body = coalesce(p->>'body', ''), image = coalesce(p->>'image', ''), live = coalesce((p->>'live')::boolean, false) where id = rid;
    else
      base := private.slug(p->>'title'); s := base;
      while exists (select 1 from public.posts where slug = s) loop n := n + 1; s := base || '-' || n; end loop;
      insert into public.posts (id, slug, title, excerpt, body, image, live) values (rid, s, trim(p->>'title'), coalesce(p->>'excerpt', ''), coalesce(p->>'body', ''), coalesce(p->>'image', ''), coalesce((p->>'live')::boolean, false));
    end if;
  elsif p_kind = 'page' then
    update public.pages set title = trim(p->>'title'), title_sw = coalesce(p->>'title_sw', ''), body = coalesce(p->>'body', ''), body_sw = coalesce(p->>'body_sw', '') where slug = p->>'slug';
  else raise exception 'bad_action'; end if;
end $$;

create function public.duka_delete_row(p_kind text, p_id text) returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform private.need_staff(p_kind <> 'category');
  if p_kind = 'store' then delete from public.stores where id = p_id::uuid;
  elsif p_kind = 'zone' then delete from public.delivery_zones where id = p_id::uuid;
  elsif p_kind = 'category' then delete from public.categories where id = p_id::uuid;
  elsif p_kind = 'promo' then delete from public.promo_codes where code = p_id;
  elsif p_kind = 'post' then delete from public.posts where id = p_id::uuid;
  elsif p_kind = 'staff' then delete from public.staff where user_id = p_id::uuid;
  else raise exception 'bad_action'; end if;
end $$;

create function public.duka_sales(p_days int) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
begin
  perform private.need_staff(true);
  if private.plan() <> 'pro' then raise exception 'pro_only'; end if;
  return (with o as (select * from public.orders where status in ('confirmed', 'sent', 'delivered') and created_at > now() - make_interval(days => least(p_days, 366)))
    select jsonb_build_object('orders', (select count(*) from o), 'total', (select coalesce(sum(total), 0) from o), 'unpaid', (select coalesce(sum(total), 0) from o where not paid),
      'pairs', (select coalesce(sum(i.qty), 0) from public.order_items i join o on o.id = i.order_id),
      'days', coalesce((select jsonb_agg(x order by x.day) from (select (created_at at time zone 'Africa/Dar_es_Salaam')::date as day, sum(total) as total, count(*) as orders from o group by 1) x), '[]'),
      'top', coalesce((select jsonb_agg(x) from (select i.name, sum(i.qty) as pairs, sum(i.qty * i.price) as total from public.order_items i join o on o.id = i.order_id group by i.name order by 2 desc limit 8) x), '[]')));
end $$;

-- Everything the owner might want to keep, as one file.
create function public.duka_export() returns jsonb language plpgsql stable security invoker set search_path = '' as $$
begin
  perform private.need_staff(true);
  return public.duka_data() || jsonb_build_object('exported_at', now(), 'orders', coalesce((select jsonb_agg(private.order_json(o) order by o.created_at desc) from public.orders o), '[]'));
end $$;

/* ------------------------------ who may call what ------------------------------ */

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname as name from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'shop_base','shop_products','shop_product','shop_post','shop_reviews','product_json','health',
      'quote_order','place_order','track_order','subscribe','add_review',
      'duka_me','duka_data','duka_save_product','duka_set_product','duka_order_status','duka_order_paid','duka_review','duka_save_settings','duka_save_row','duka_delete_row','duka_sales','duka_export') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
    if f.name like 'shop\_%' or f.name in ('product_json', 'health') then execute format('grant execute on function %s to anon, authenticated', f.sig); end if;
    if f.name like 'duka\_%' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;

insert into public.settings (id) values (1);
