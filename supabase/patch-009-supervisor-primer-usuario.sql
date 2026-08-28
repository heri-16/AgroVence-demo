-- Ejecuta esto una sola vez en el SQL Editor de Supabase.
--
-- Cambia quién es el "primer usuario" del sistema: antes se volvía 'admin',
-- ahora se vuelve 'supervisor' (el rol con más alcance: puede tener varias
-- sucursales y trae todos los permisos activados). También hace que el
-- trigger asigne los permisos por default según el rol al crear la fila en
-- usuarios (antes siempre quedaba en '{}', vacío).
--
-- El fallback para alguien que se autoregistra sin que un admin/supervisor
-- lo haya invitado (sin metadata de "rol") pasa de 'invitado' a 'almacenista'
-- — 'invitado' ya no se ofrece en ningún formulario de la app.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  es_primer_usuario boolean;
  rol_final public.rol;
  permisos_final text[];
  nueva_sucursal_id uuid;
begin
  select not exists (select 1 from public.usuarios) into es_primer_usuario;

  if es_primer_usuario then
    rol_final := 'supervisor';
  elsif new.raw_user_meta_data ? 'rol' then
    rol_final := (new.raw_user_meta_data ->> 'rol')::public.rol;
  else
    rol_final := 'almacenista';
  end if;

  permisos_final := case rol_final
    when 'supervisor' then array[
      'ver_inventario', 'ver_productos', 'crear_entradas', 'crear_salidas',
      'ver_reportes', 'gestionar_alertas', 'gestionar_envios', 'gestionar_impresion',
      'gestionar_sucursales', 'gestionar_usuarios'
    ]
    when 'admin' then array[
      'ver_inventario', 'ver_productos', 'crear_entradas', 'crear_salidas',
      'ver_reportes', 'gestionar_alertas', 'gestionar_envios', 'gestionar_impresion',
      'gestionar_sucursales', 'gestionar_usuarios'
    ]
    when 'almacenista' then array['ver_inventario', 'ver_productos', 'crear_entradas', 'crear_salidas']
    else '{}'
  end;

  insert into public.usuarios (id, nombre, email, rol, permisos)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nombre', new.email),
    new.email,
    rol_final,
    permisos_final
  );

  if new.raw_user_meta_data ? 'sucursal_id' then
    insert into public.usuario_sucursales (usuario_id, sucursal_id)
    values (new.id, (new.raw_user_meta_data ->> 'sucursal_id')::uuid);
  elsif new.raw_user_meta_data ? 'sucursal_nombre' then
    -- Sin sucursales todavía (bootstrap de la empresa): crea la matriz y
    -- guarda el nombre de la empresa en la fila singleton
    -- configuracion_empresa (on conflict: por si ya existiera, no la pisa).
    insert into public.sucursales (nombre, direccion, ciudad, estado, activa)
    values (new.raw_user_meta_data ->> 'sucursal_nombre', 'Sin especificar', 'Sin especificar', 'Sin especificar', true)
    returning id into nueva_sucursal_id;

    insert into public.usuario_sucursales (usuario_id, sucursal_id)
    values (new.id, nueva_sucursal_id);

    if new.raw_user_meta_data ? 'empresa' then
      insert into public.configuracion_empresa (id, nombre)
      values (1, new.raw_user_meta_data ->> 'empresa')
      on conflict (id) do nothing;
    end if;
  end if;

  return new;
end;
$$;
