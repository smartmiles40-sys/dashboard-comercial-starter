-- Cria o bucket "avatars" (publico) para fotos dos membros da equipe.
-- Idempotente: pode rodar varias vezes sem erro.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  524288,                -- 512KB max por arquivo (sobra pra JPEG 200x200 q=78)
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Policies do bucket avatars
-- Drop antes pra rodar repetidas vezes em dev/prod
drop policy if exists "avatars: public read"   on storage.objects;
drop policy if exists "avatars: auth insert"   on storage.objects;
drop policy if exists "avatars: auth update"   on storage.objects;
drop policy if exists "avatars: auth delete"   on storage.objects;

-- Qualquer um pode LER (precisa pra <img src> renderizar sem auth)
create policy "avatars: public read"
on storage.objects for select
using (bucket_id = 'avatars');

-- Apenas usuarios autenticados podem fazer upload/update/delete
create policy "avatars: auth insert"
on storage.objects for insert
to authenticated
with check (bucket_id = 'avatars');

create policy "avatars: auth update"
on storage.objects for update
to authenticated
using (bucket_id = 'avatars')
with check (bucket_id = 'avatars');

create policy "avatars: auth delete"
on storage.objects for delete
to authenticated
using (bucket_id = 'avatars');
