-- Ejecuta esto una sola vez en el SQL Editor de Supabase.
--
-- Agrega la columna `permisos` a `usuarios`: lista de claves de permisos
-- granulares (ver lib/permisos.ts) que controlan qué partes de la app ve
-- cada usuario en el menú, además del rol.
--
-- IMPORTANTE: los usuarios que ya existen se rellenan aquí mismo según su rol
-- actual (mismo mapeo que PERMISOS_POR_ROL en lib/permisos.ts). Sin este
-- backfill, todos —incluido tú— perderían el menú entero al correr esto,
-- porque la columna nueva empieza vacía.

alter table public.usuarios
  add column if not exists permisos text[] not null default '{}';

update public.usuarios
set permisos = case rol
  when 'admin' then array[
    'ver_inventario', 'ver_productos', 'crear_entradas', 'crear_salidas',
    'ver_reportes', 'gestionar_alertas', 'gestionar_envios', 'gestionar_impresion',
    'gestionar_sucursales', 'gestionar_usuarios'
  ]
  when 'supervisor' then array[
    'ver_inventario', 'ver_productos', 'crear_entradas', 'crear_salidas',
    'ver_reportes', 'gestionar_alertas', 'gestionar_envios', 'gestionar_impresion'
  ]
  when 'almacenista' then array['ver_inventario', 'ver_productos', 'crear_entradas', 'crear_salidas']
  when 'invitado' then array['ver_inventario', 'ver_productos', 'ver_reportes']
  else '{}'
end
where permisos = '{}';
