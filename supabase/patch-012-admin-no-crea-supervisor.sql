-- Patch 012: refuerza a nivel de base de datos que un administrador jamás
-- pueda dejar una fila de `usuarios` con rol = 'supervisor' (ni la propia ni
-- la de alguien más), incluso si alguien arma la petición a mano en vez de
-- usar el formulario (que ya oculta esa opción para un admin).

drop policy if exists "usuarios_write" on public.usuarios;
create policy "usuarios_write" on public.usuarios
  for all to authenticated
  using (public.rol_actual() in ('admin', 'supervisor'))
  with check (
    public.rol_actual() = 'supervisor'
    or (public.rol_actual() = 'admin' and rol <> 'supervisor')
  );
