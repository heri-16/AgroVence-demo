-- Patch 020: corrige "infinite recursion detected in policy for relation
-- usuario_sucursales", que tronaba el dashboard (getUsuarioActual) al cargar
-- la app tanto en el .exe como en el .apk.
--
-- Causa: sucursales_del_usuario() estaba en `language sql`. Postgres puede
-- "inlinear" funciones SQL simples dentro de la consulta que las llama, lo
-- cual rompe silenciosamente el `security definer` (la función pasa a
-- ejecutarse con los privilegios de quien hace el select original, no los
-- del dueño de la función). Como esta función lee de la misma tabla
-- `usuario_sucursales` que protege la política "usuario_sucursales_select",
-- al perder el security definer esa política se vuelve a evaluar sobre sí
-- misma -> recursión infinita.
--
-- Fix: pasar la función a `language plpgsql`. Las funciones plpgsql nunca se
-- inlinean (son opacas para el planner), así que siempre respetan el
-- security definer y la política deja de re-dispararse sobre sí misma.

create or replace function public.sucursales_del_usuario()
returns setof uuid
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return query
    select sucursal_id from public.usuario_sucursales where usuario_id = auth.uid();
end;
$$;
