-- Patch 010: las políticas RLS de escritura de sucursales, usuarios,
-- usuario_sucursales y configuracion_empresa solo dejaban pasar rol_actual()
-- = 'admin' (de cuando "admin" era el rol más alto). Desde que "supervisor"
-- es el rol con todos los permisos por defecto, esto bloqueaba al supervisor
-- para crear/editar sucursales y usuarios ("new row violates row-level
-- security policy"). Se agrega 'supervisor' a las cuatro políticas.

drop policy if exists "configuracion_empresa_write" on public.configuracion_empresa;
create policy "configuracion_empresa_write" on public.configuracion_empresa
  for all to authenticated
  using (public.rol_actual() in ('admin', 'supervisor'))
  with check (public.rol_actual() in ('admin', 'supervisor'));

drop policy if exists "sucursales_write" on public.sucursales;
create policy "sucursales_write" on public.sucursales
  for all to authenticated
  using (public.rol_actual() in ('admin', 'supervisor'))
  with check (public.rol_actual() in ('admin', 'supervisor'));

drop policy if exists "usuarios_write" on public.usuarios;
create policy "usuarios_write" on public.usuarios
  for all to authenticated
  using (public.rol_actual() in ('admin', 'supervisor'))
  with check (public.rol_actual() in ('admin', 'supervisor'));

drop policy if exists "usuario_sucursales_write" on public.usuario_sucursales;
create policy "usuario_sucursales_write" on public.usuario_sucursales
  for all to authenticated
  using (public.rol_actual() in ('admin', 'supervisor'))
  with check (public.rol_actual() in ('admin', 'supervisor'));
