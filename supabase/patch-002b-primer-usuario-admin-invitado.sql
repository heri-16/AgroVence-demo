-- PASO 2 de 2. Corre esto DESPUÉS de que
-- supabase/patch-002a-agregar-rol-invitado.sql haya terminado con éxito en
-- su propia ejecución (si lo pegas junto con el paso 1 en la misma consulta,
-- verás el error 55P04 "unsafe use of new value... must be committed").
--
-- Antes: todo registro en /register entraba como 'almacenista' (incluido el
-- primer usuario del sistema, que debía quedar como admin).
--
-- Ahora:
--   1) El primer usuario que se registra queda como 'admin' automáticamente.
--   2) Cualquier registro público posterior entra como 'invitado' (solo
--      lectura) hasta que un admin lo promueva desde /usuarios.
--   3) Los usuarios invitados por un admin (POST /api/usuarios/invite) siguen
--      recibiendo el rol que el admin les asignó.

-- 1) Default seguro por si algo inserta en `usuarios` sin pasar por el trigger.
alter table public.usuarios alter column rol set default 'invitado';

-- 2) Reescribe el trigger: primer usuario = admin; 'rol' explícito en los
--    metadatos (solo lo envía /api/usuarios/invite) se respeta; cualquier
--    otro registro público = invitado.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  es_primer_usuario boolean;
  rol_final public.rol;
begin
  select not exists (select 1 from public.usuarios) into es_primer_usuario;

  if es_primer_usuario then
    rol_final := 'admin';
  elsif new.raw_user_meta_data ? 'rol' then
    rol_final := (new.raw_user_meta_data ->> 'rol')::public.rol;
  else
    rol_final := 'invitado';
  end if;

  insert into public.usuarios (id, nombre, email, rol)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nombre', new.email),
    new.email,
    rol_final
  );

  if new.raw_user_meta_data ? 'sucursal_id' then
    insert into public.usuario_sucursales (usuario_id, sucursal_id)
    values (new.id, (new.raw_user_meta_data ->> 'sucursal_id')::uuid);
  end if;

  return new;
end;
$$;

-- 3) 'invitado' pasa a ser de solo lectura en catálogo/lotes/movimientos/
--    notificaciones (antes cualquier autenticado tenía acceso total).
drop policy if exists "productos_all" on public.productos;
drop policy if exists "productos_select" on public.productos;
create policy "productos_select" on public.productos
  for select to authenticated using (true);
drop policy if exists "productos_write" on public.productos;
create policy "productos_write" on public.productos
  for insert to authenticated with check (public.rol_actual() <> 'invitado');
drop policy if exists "productos_update" on public.productos;
create policy "productos_update" on public.productos
  for update to authenticated
  using (public.rol_actual() <> 'invitado')
  with check (public.rol_actual() <> 'invitado');
drop policy if exists "productos_delete" on public.productos;
create policy "productos_delete" on public.productos
  for delete to authenticated using (public.rol_actual() <> 'invitado');

drop policy if exists "lotes_all" on public.lotes;
drop policy if exists "lotes_select" on public.lotes;
create policy "lotes_select" on public.lotes
  for select to authenticated using (true);
drop policy if exists "lotes_write" on public.lotes;
create policy "lotes_write" on public.lotes
  for insert to authenticated with check (public.rol_actual() <> 'invitado');
drop policy if exists "lotes_update" on public.lotes;
create policy "lotes_update" on public.lotes
  for update to authenticated
  using (public.rol_actual() <> 'invitado')
  with check (public.rol_actual() <> 'invitado');
drop policy if exists "lotes_delete" on public.lotes;
create policy "lotes_delete" on public.lotes
  for delete to authenticated using (public.rol_actual() <> 'invitado');

drop policy if exists "movimientos_all" on public.movimientos;
drop policy if exists "movimientos_select" on public.movimientos;
create policy "movimientos_select" on public.movimientos
  for select to authenticated using (true);
drop policy if exists "movimientos_write" on public.movimientos;
create policy "movimientos_write" on public.movimientos
  for insert to authenticated with check (public.rol_actual() <> 'invitado');
drop policy if exists "movimientos_update" on public.movimientos;
create policy "movimientos_update" on public.movimientos
  for update to authenticated
  using (public.rol_actual() <> 'invitado')
  with check (public.rol_actual() <> 'invitado');
drop policy if exists "movimientos_delete" on public.movimientos;
create policy "movimientos_delete" on public.movimientos
  for delete to authenticated using (public.rol_actual() <> 'invitado');

drop policy if exists "notificaciones_all" on public.notificaciones;
drop policy if exists "notificaciones_select" on public.notificaciones;
create policy "notificaciones_select" on public.notificaciones
  for select to authenticated using (true);
drop policy if exists "notificaciones_insert" on public.notificaciones;
create policy "notificaciones_insert" on public.notificaciones
  for insert to authenticated with check (public.rol_actual() <> 'invitado');
drop policy if exists "notificaciones_update" on public.notificaciones;
create policy "notificaciones_update" on public.notificaciones
  for update to authenticated using (true) with check (true);
drop policy if exists "notificaciones_delete" on public.notificaciones;
create policy "notificaciones_delete" on public.notificaciones
  for delete to authenticated using (public.rol_actual() <> 'invitado');

-- 4) Si ya te registraste tú mismo como 'almacenista' siendo el primer
--    usuario, corrígelo a mano (ajusta el correo):
-- update public.usuarios set rol = 'admin' where email = 'tu-correo@empresa.com';
