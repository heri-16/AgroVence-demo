-- Patch 019: refuerza a nivel de RLS tres reglas de seguridad que hasta ahora
-- solo vivían (parcialmente) en el frontend:
--   1) Ningún usuario, sin importar su rol, puede eliminarse ni desactivarse
--      a sí mismo (incluido admin y supervisor).
--   2) Un admin nunca puede editar, desactivar ni eliminar a un supervisor
--      (ni el suyo propio ni el de otra sucursal): solo otro supervisor
--      tiene control sobre una fila con rol = 'supervisor'.
--   3) Lo mismo aplica a las sucursales asignadas de un supervisor
--      (usuario_sucursales): un admin no puede tocarlas.
--
-- "usuarios_write" (FOR ALL) se separa en insert/update/delete porque la
-- protección de "no puede eliminarse a sí mismo" solo tiene sentido en
-- delete, y "no puede desactivarse a sí mismo" solo en update.

drop policy if exists "usuarios_write" on public.usuarios;

create policy "usuarios_insert" on public.usuarios
  for insert to authenticated
  with check (
    public.rol_actual() = 'supervisor'
    or (public.rol_actual() = 'admin' and rol <> 'supervisor')
  );

create policy "usuarios_update" on public.usuarios
  for update to authenticated
  using (
    public.rol_actual() = 'supervisor'
    or (public.rol_actual() = 'admin' and rol <> 'supervisor')
  )
  with check (
    (
      public.rol_actual() = 'supervisor'
      or (public.rol_actual() = 'admin' and rol <> 'supervisor')
    )
    and (id <> auth.uid() or activo = true)
  );

create policy "usuarios_delete" on public.usuarios
  for delete to authenticated
  using (
    id <> auth.uid()
    and (
      public.rol_actual() = 'supervisor'
      or (public.rol_actual() = 'admin' and rol <> 'supervisor')
    )
  );

-- usuario_sucursales: mismo criterio — un admin no puede reasignar/quitar
-- las sucursales de un supervisor.
drop policy if exists "usuario_sucursales_write" on public.usuario_sucursales;
create policy "usuario_sucursales_write" on public.usuario_sucursales
  for all to authenticated
  using (
    public.rol_actual() = 'supervisor'
    or (
      public.rol_actual() = 'admin'
      and not exists (
        select 1 from public.usuarios u
        where u.id = usuario_sucursales.usuario_id and u.rol = 'supervisor'
      )
    )
  )
  with check (
    public.rol_actual() = 'supervisor'
    or (
      public.rol_actual() = 'admin'
      and not exists (
        select 1 from public.usuarios u
        where u.id = usuario_sucursales.usuario_id and u.rol = 'supervisor'
      )
    )
  );
