-- Patch 023: la causa REAL de "infinite recursion detected in policy" (los
-- patches 020-022 no la arreglaron porque apuntaban a un culpable
-- equivocado: la implementación de rol_actual()/sucursales_del_usuario()).
--
-- "usuario_sucursales_write" está declarada `for all`, y en Postgres una
-- política `for all` también se combina en las consultas SELECT (no solo en
-- escritura). Esa política tiene `exists (select 1 from usuarios u where
-- u.id = usuario_sucursales.usuario_id ...)` — referencia directa (sin pasar
-- por ninguna función) a `usuarios`. Y "usuarios_select" a su vez tiene un
-- `exists (... from usuario_sucursales ...)` — referencia directa de vuelta.
--
-- Resultado: cualquier SELECT sobre usuario_sucursales dispara
-- usuario_sucursales_write (por ser FOR ALL) -> consulta usuarios -> dispara
-- usuarios_select -> consulta usuario_sucursales -> vuelve a disparar
-- usuario_sucursales_write -> bucle infinito real y estructural, sin
-- importar cómo estén escritas las funciones auxiliares.
--
-- Fix: partir "usuario_sucursales_write" en insert/update/delete (mismo
-- patrón que patch-019 ya usó para "usuarios_write"), para que deje de
-- aplicarse a SELECT.

drop policy if exists "usuario_sucursales_write" on public.usuario_sucursales;

create policy "usuario_sucursales_insert" on public.usuario_sucursales
  for insert to authenticated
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

create policy "usuario_sucursales_update" on public.usuario_sucursales
  for update to authenticated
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

create policy "usuario_sucursales_delete" on public.usuario_sucursales
  for delete to authenticated
  using (
    public.rol_actual() = 'supervisor'
    or (
      public.rol_actual() = 'admin'
      and not exists (
        select 1 from public.usuarios u
        where u.id = usuario_sucursales.usuario_id and u.rol = 'supervisor'
      )
    )
  );
