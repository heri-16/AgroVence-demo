-- Patch 024: bucket de Storage para las fotos de perfil de los usuarios.
-- `usuarios.avatar_url` ya existía en el schema y ya se leía en la UI
-- (usuario-cards.tsx), pero no había forma de subir la imagen. Este patch
-- solo crea el bucket y sus políticas; el campo y la lectura ya estaban.
--
-- Cada usuario solo puede subir/editar/borrar archivos dentro de su propia
-- carpeta (primer segmento de la ruta = su propio auth.uid()), pero
-- cualquiera autenticado puede LEER cualquier avatar (se muestran en la
-- tabla de usuarios a todo el personal). El bucket es público de lectura
-- para que las URLs públicas (getPublicUrl) funcionen sin firmar.

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "avatars_select" on storage.objects;
create policy "avatars_select" on storage.objects
  for select
  using (bucket_id = 'avatars');

drop policy if exists "avatars_insert_propio" on storage.objects;
create policy "avatars_insert_propio" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_update_propio" on storage.objects;
create policy "avatars_update_propio" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_delete_propio" on storage.objects;
create policy "avatars_delete_propio" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
