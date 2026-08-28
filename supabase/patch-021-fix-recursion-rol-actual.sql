-- Patch 021: patch-020 arregló la recursión de sucursales_del_usuario(), pero
-- quedaba otra: "infinite recursion detected in policy for relation
-- usuarios" (visto en getMovimientos, al embeber usuarios(nombre)) y también
-- seguía "infinite recursion detected in policy for relation
-- usuario_sucursales" (visto en getUsuarioActual) porque "usuarios_select"
-- referencia usuario_sucursales directo en su exists(...) y también llama a
-- rol_actual().
--
-- Misma causa que patch-020: rol_actual() estaba en `language sql`. Como la
-- usan casi todas las políticas RLS (incluida "usuarios_select", sobre la
-- misma tabla `usuarios` que consulta), Postgres puede inlinearla y perder
-- el `security definer`, generando el ciclo.
--
-- Fix: pasar rol_actual() a `language plpgsql` (nunca se inlinea).

create or replace function public.rol_actual()
returns public.rol
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return (select rol from public.usuarios where id = auth.uid());
end;
$$;
