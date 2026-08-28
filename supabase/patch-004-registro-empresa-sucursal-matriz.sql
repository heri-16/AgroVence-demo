-- Ejecuta esto una sola vez (sin pasos previos, no toca el enum 'rol').
--
-- Antes: /register exigía elegir una sucursal ya existente (por eso tenías
-- que insertar sucursales placeholder a mano por SQL).
--
-- Ahora: si todavía no hay ninguna sucursal activa, el formulario pide
-- "Nombre de la empresa" y "Sucursal matriz" y el trigger crea esa sucursal
-- de una. Una vez que exista al menos una sucursal, los siguientes registros
-- vuelven a mostrar el selector de sucursales existentes (las agrega un
-- admin desde /sucursales).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  es_primer_usuario boolean;
  rol_final public.rol;
  nueva_sucursal_id uuid;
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
  elsif new.raw_user_meta_data ? 'sucursal_nombre' then
    -- Sin sucursales todavía (bootstrap de la empresa): crea la matriz.
    -- `empresa` no se persiste en `sucursales` (no hay ese concepto en el
    -- esquema); queda solo en los metadatos del usuario (auth.users) por si
    -- se necesita más adelante.
    insert into public.sucursales (nombre, direccion, ciudad, estado, activa)
    values (new.raw_user_meta_data ->> 'sucursal_nombre', 'Sin especificar', 'Sin especificar', 'Sin especificar', true)
    returning id into nueva_sucursal_id;

    insert into public.usuario_sucursales (usuario_id, sucursal_id)
    values (new.id, nueva_sucursal_id);
  end if;

  return new;
end;
$$;
