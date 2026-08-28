-- Patch 011: hoy cualquier usuario autenticado (admin, almacenista) ve
-- lotes, movimientos y usuarios de TODAS las sucursales, porque las
-- políticas RLS solo checaban el rol, nunca la sucursal. Este patch:
--   1) agrega una sucursal_del_usuario() para saber a qué sucursales
--      pertenece quien hace la consulta.
--   2) acota lotes y movimientos: supervisor ve/edita todo; admin y
--      almacenista solo lo de su(s) sucursal(es) asignada(s).
--   3) acota usuarios y usuario_sucursales: supervisor ve el directorio
--      completo; el resto solo se ve a sí mismo y a quienes comparten
--      alguna de sus sucursales.
--   4) crear/editar/borrar sucursales pasa a ser exclusivo del supervisor
--      (antes también lo podía hacer un admin).

create or replace function public.sucursales_del_usuario()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select sucursal_id from public.usuario_sucursales where usuario_id = auth.uid();
$$;

-- 4) Sucursales: solo supervisor administra.
drop policy if exists "sucursales_write" on public.sucursales;
create policy "sucursales_write" on public.sucursales
  for all to authenticated
  using (public.rol_actual() = 'supervisor')
  with check (public.rol_actual() = 'supervisor');

-- 3) Usuarios: acotado por sucursal compartida (o ser el propio usuario).
drop policy if exists "usuarios_select" on public.usuarios;
create policy "usuarios_select" on public.usuarios
  for select to authenticated
  using (
    public.rol_actual() = 'supervisor'
    or id = auth.uid()
    or exists (
      select 1
      from public.usuario_sucursales us
      where us.usuario_id = usuarios.id
        and us.sucursal_id in (select public.sucursales_del_usuario())
    )
  );

drop policy if exists "usuario_sucursales_select" on public.usuario_sucursales;
create policy "usuario_sucursales_select" on public.usuario_sucursales
  for select to authenticated
  using (
    public.rol_actual() = 'supervisor'
    or usuario_id = auth.uid()
    or sucursal_id in (select public.sucursales_del_usuario())
  );

-- 2) Lotes: acotados por sucursal_id.
drop policy if exists "lotes_select" on public.lotes;
create policy "lotes_select" on public.lotes
  for select to authenticated
  using (
    public.rol_actual() = 'supervisor'
    or sucursal_id in (select public.sucursales_del_usuario())
  );

drop policy if exists "lotes_write" on public.lotes;
create policy "lotes_write" on public.lotes
  for insert to authenticated
  with check (
    public.rol_actual() <> 'invitado'
    and (
      public.rol_actual() = 'supervisor'
      or sucursal_id in (select public.sucursales_del_usuario())
    )
  );

drop policy if exists "lotes_update" on public.lotes;
create policy "lotes_update" on public.lotes
  for update to authenticated
  using (
    public.rol_actual() <> 'invitado'
    and (
      public.rol_actual() = 'supervisor'
      or sucursal_id in (select public.sucursales_del_usuario())
    )
  )
  with check (
    public.rol_actual() <> 'invitado'
    and (
      public.rol_actual() = 'supervisor'
      or sucursal_id in (select public.sucursales_del_usuario())
    )
  );

drop policy if exists "lotes_delete" on public.lotes;
create policy "lotes_delete" on public.lotes
  for delete to authenticated
  using (
    public.rol_actual() <> 'invitado'
    and (
      public.rol_actual() = 'supervisor'
      or sucursal_id in (select public.sucursales_del_usuario())
    )
  );

-- 2) Movimientos: acotados por sucursal_id.
drop policy if exists "movimientos_select" on public.movimientos;
create policy "movimientos_select" on public.movimientos
  for select to authenticated
  using (
    public.rol_actual() = 'supervisor'
    or sucursal_id in (select public.sucursales_del_usuario())
  );

drop policy if exists "movimientos_write" on public.movimientos;
create policy "movimientos_write" on public.movimientos
  for insert to authenticated
  with check (
    public.rol_actual() <> 'invitado'
    and (
      public.rol_actual() = 'supervisor'
      or sucursal_id in (select public.sucursales_del_usuario())
    )
  );

drop policy if exists "movimientos_update" on public.movimientos;
create policy "movimientos_update" on public.movimientos
  for update to authenticated
  using (
    public.rol_actual() <> 'invitado'
    and (
      public.rol_actual() = 'supervisor'
      or sucursal_id in (select public.sucursales_del_usuario())
    )
  )
  with check (
    public.rol_actual() <> 'invitado'
    and (
      public.rol_actual() = 'supervisor'
      or sucursal_id in (select public.sucursales_del_usuario())
    )
  );

drop policy if exists "movimientos_delete" on public.movimientos;
create policy "movimientos_delete" on public.movimientos
  for delete to authenticated
  using (
    public.rol_actual() <> 'invitado'
    and (
      public.rol_actual() = 'supervisor'
      or sucursal_id in (select public.sucursales_del_usuario())
    )
  );
