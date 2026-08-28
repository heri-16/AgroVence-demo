-- Ya corriste supabase/schema.sql antes de este cambio: ejecuta este parche
-- una sola vez para que /register pueda mostrar las sucursales sin sesión
-- iniciada (antes solo lectura para usuarios autenticados).
drop policy if exists "sucursales_select" on public.sucursales;
create policy "sucursales_select" on public.sucursales
  for select using (true);
