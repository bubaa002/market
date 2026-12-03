-- Photo storage: anyone can view, only shop staff can add or remove.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 3145728, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy staff_upload on storage.objects for insert to authenticated with check (bucket_id = 'photos' and (select private.is_staff()));
create policy staff_remove on storage.objects for delete to authenticated using (bucket_id = 'photos' and (select private.is_staff()));
