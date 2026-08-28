-- Ejecuta esto una sola vez en el SQL Editor de Supabase.
--
-- Hace que `configuracion_envios` sea privada por usuario: agrega
-- `usuario_id` y ajusta las policies para que cada quien solo vea y
-- administre sus propios envíos programados (antes cualquier admin/
-- supervisor veía y editaba los de todos).
--
-- IMPORTANTE: los envíos que ya existan no tienen dueño, así que aquí se
-- les asigna al supervisor más antiguo (el "primer usuario" del sistema,
-- ver handle_new_user en patch-009). Revísalos después del patch por si
-- alguno debe reasignarse a otro usuario manualmente.

alter table public.configuracion_envios
  add column if not exists usuario_id uuid references public.usuarios (id) on delete cascade;

update public.configuracion_envios
set usuario_id = (
  select id from public.usuarios where rol = 'supervisor' order by created_at limit 1
)
where usuario_id is null;

alter table public.configuracion_envios
  alter column usuario_id set not null,
  alter column usuario_id set default auth.uid();

drop policy if exists "configuracion_envios_select" on public.configuracion_envios;
create policy "configuracion_envios_select" on public.configuracion_envios
  for select to authenticated
  using (public.rol_actual() in ('admin', 'supervisor') and usuario_id = auth.uid());

drop policy if exists "configuracion_envios_write" on public.configuracion_envios;
create policy "configuracion_envios_write" on public.configuracion_envios
  for all to authenticated
  using (public.rol_actual() in ('admin', 'supervisor') and usuario_id = auth.uid())
  with check (public.rol_actual() in ('admin', 'supervisor') and usuario_id = auth.uid());
