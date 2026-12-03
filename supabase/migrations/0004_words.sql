-- The owner's own words: every label on the site, both moving lines, the big word behind the shoe, and which sections show.
alter table public.settings
  add column texts jsonb not null default '{}' check (jsonb_typeof(texts) = 'object' and length(texts::text) <= 40000),
  add column strip text[] not null default '{}' check (cardinality(strip) <= 8),
  add column hidden text[] not null default '{}' check (hidden <@ array['announce', 'strip', 'categories', 'new', 'journal', 'visit', 'join']),
  add column hero_word text not null default '' check (char_length(hero_word) <= 24);
alter table public.settings drop constraint settings_name_check;
alter table public.settings add constraint settings_name_check check (char_length(name) between 1 and 24);
grant update (texts, strip, hidden, hero_word) on public.settings to authenticated;

create function private.lines(p jsonb, p_max int, p_len int) returns text[] language sql immutable set search_path = '' as $$
  select coalesce((select array_agg(left(trim(value), p_len) order by n) from (select value, n from jsonb_array_elements_text(p) with ordinality x(value, n) where trim(value) <> '' order by n limit p_max) a), '{}')
$$;
grant execute on function private.lines(jsonb, int, int) to authenticated;

create or replace function public.duka_save_settings(p jsonb) returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform private.need_staff(true);
  if coalesce(trim(p->>'name'), 'x') = '' then raise exception 'need_name'; end if;
  update public.settings s set
    name = coalesce(trim(p->>'name'), s.name), tagline = coalesce(p->>'tagline', s.tagline),
    whatsapp = case when p ? 'whatsapp' then regexp_replace(regexp_replace(p->>'whatsapp', '\D', '', 'g'), '^0([67]\d{8})$', '255\1') else s.whatsapp end,
    email = coalesce(p->>'email', s.email), city = coalesce(p->>'city', s.city), logo_url = coalesce(p->>'logo_url', s.logo_url),
    instagram = coalesce(p->>'instagram', s.instagram), tiktok = coalesce(p->>'tiktok', s.tiktok), facebook = coalesce(p->>'facebook', s.facebook),
    announcements = case when p ? 'announcements' then private.lines(p->'announcements', 8, 60) else s.announcements end,
    strip = case when p ? 'strip' then private.lines(p->'strip', 8, 40) else s.strip end,
    hidden = case when p ? 'hidden' then private.lines(p->'hidden', 20, 20) else s.hidden end,
    hero_word = coalesce(trim(p->>'hero_word'), s.hero_word),
    -- only the words sent are changed; null puts the original back
    texts = case when p ? 'texts' then jsonb_strip_nulls(s.texts || (p->'texts')) else s.texts end,
    accent = coalesce(p->>'accent', s.accent),
    hero_product_id = case when p ? 'hero_product_id' then nullif(p->>'hero_product_id', '')::uuid else s.hero_product_id end,
    drop_title = coalesce(p->>'drop_title', s.drop_title), drop_at = case when p ? 'drop_at' then nullif(p->>'drop_at', '')::timestamptz else s.drop_at end,
    free_delivery_over = coalesce((p->>'free_delivery_over')::int, s.free_delivery_over), return_days = coalesce((p->>'return_days')::int, s.return_days),
    guarantee = coalesce(p->>'guarantee', s.guarantee), welcome_code = coalesce(upper(p->>'welcome_code'), s.welcome_code)
  where id = 1;
end $$;
