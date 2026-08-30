-- ============================================================================
-- AgroVence — Esquema completo de Supabase (Postgres)
-- Ejecuta este archivo completo en el SQL Editor de tu proyecto de Supabase
-- (Project > SQL Editor > New query > pega todo > Run).
-- Es seguro volver a ejecutarlo: usa "if not exists" / "or replace" donde aplica.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Tipos (enums)
-- ----------------------------------------------------------------------------

do $$ begin
  create type public.rol as enum ('admin', 'supervisor', 'almacenista', 'invitado');
exception when duplicate_object then null; end $$;

-- NOTA: si 'rol' ya existía de una instalación previa (Supabase ya tiene la
-- tabla `usuarios`), este archivo pegado completo FALLARÁ con el error
-- "unsafe use of new value... must be committed" porque Postgres no permite
-- usar un valor de enum agregado con ALTER TYPE ... ADD VALUE dentro de la
-- misma transacción en que se agregó (y el SQL Editor corre todo el archivo
-- pegado como una sola transacción). En ese caso NO pegues este archivo
-- completo: corre primero, solo y por separado,
--   alter type public.rol add value if not exists 'invitado';
-- espera a que termine (queda comprometido al instante) y luego corre el
-- resto de este archivo (o mejor, usa supabase/patch-002b-*.sql, que ya
-- asume que 'invitado' existe). Ver supabase/patch-002a-*.sql.

do $$ begin
  create type public.color_alerta as enum ('rojo', 'amarillo', 'verde', 'azul');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.unidad_medida as enum
    ('litro', 'mililitro', 'kilogramo', 'gramo', 'pieza', 'saco', 'bidón');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.tipo_movimiento as enum ('entrada', 'salida');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.frecuencia_envio as enum ('diario', 'semanal', 'quincenal', 'mensual');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- Tablas
-- ----------------------------------------------------------------------------

-- Sucursales físicas donde opera el inventario.
create table if not exists public.sucursales (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  direccion text,
  ciudad text,
  estado text,
  telefono text,
  encargado text,
  activa boolean not null default true,
  created_at timestamptz not null default now()
);

-- Perfil de cada usuario autenticado (1:1 con auth.users, se crea por trigger al registrarse).
create table if not exists public.usuarios (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  email text not null unique,
  rol public.rol not null default 'invitado',
  avatar_url text,
  activo boolean not null default true,
  ultimo_acceso timestamptz,
  -- Claves de permisos granulares (ver lib/permisos.ts): controlan qué ve
  -- este usuario en el menú, además del rol. Solo interfaz, no reemplaza RLS.
  permisos text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Sucursales a las que tiene acceso cada usuario (muchos a muchos).
create table if not exists public.usuario_sucursales (
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  sucursal_id uuid not null references public.sucursales (id) on delete cascade,
  primary key (usuario_id, sucursal_id)
);

-- Catálogo maestro de productos agroquímicos (ficha técnica). No incluye lote,
-- caducidad, existencia ni sucursal: eso vive en `lotes`, creados vía Entradas.
create table if not exists public.productos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  categoria text not null,
  ingrediente_activo text,
  fabricante text,
  clave_sai text,
  clase text,
  unidad_medida public.unidad_medida not null,
  cantidad_minima numeric,
  registro_sanitario text,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists productos_nombre_idx on public.productos (nombre);
create index if not exists productos_clave_sai_idx on public.productos (clave_sai);

-- Lote de un producto: una entrada específica de inventario con su propia
-- caducidad, cantidad, sucursal y ubicación. Se crea al registrar una Entrada.
create table if not exists public.lotes (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid not null references public.productos (id) on delete restrict,
  lote text not null,
  fecha_caducidad date not null,
  fecha_ingreso date not null,
  unidad_medida public.unidad_medida not null,
  cantidad numeric not null default 0 check (cantidad >= 0),
  sucursal_id uuid not null references public.sucursales (id) on delete restrict,
  ubicacion_almacen text,
  -- Código de barras de este lote (etiqueta física impresa al registrar la entrada).
  -- Único por sucursal, no global: dos sucursales pueden usar el mismo código
  -- para el mismo producto sin chocar entre sí.
  codigo_barras text,
  -- Último color de alerta evaluado por public.recalcular_alertas_lotes()
  -- (job diario): permite detectar cuándo cambia sin recorrer todo cada vez,
  -- y evita notificar de más la primera vez que corre sobre un lote (null =
  -- todavía no se ha evaluado ni una vez).
  ultimo_color_alerta public.color_alerta,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lotes_sucursal_codigo_barras_key unique (sucursal_id, codigo_barras)
);

create index if not exists lotes_producto_id_idx on public.lotes (producto_id);
create index if not exists lotes_sucursal_id_idx on public.lotes (sucursal_id);
create index if not exists lotes_fecha_caducidad_idx on public.lotes (fecha_caducidad);
create index if not exists lotes_codigo_barras_idx on public.lotes (codigo_barras);

-- Movimiento de inventario: entrada o salida de un lote.
create table if not exists public.movimientos (
  id uuid primary key default gen_random_uuid(),
  tipo public.tipo_movimiento not null,
  producto_id uuid not null references public.productos (id) on delete restrict,
  lote_id uuid not null references public.lotes (id) on delete restrict,
  cantidad numeric not null check (cantidad > 0),
  unidad_medida public.unidad_medida not null,
  sucursal_id uuid not null references public.sucursales (id) on delete restrict,
  usuario_id uuid not null references public.usuarios (id) on delete restrict,
  motivo text,
  destino_origen text,
  -- Único por sucursal, no global: cada sucursal lleva su propio consecutivo
  -- (ENT-0001/SAL-0001 puede existir en cada una sin chocar).
  folio text not null,
  fecha timestamptz not null default now(),
  notas text,
  created_at timestamptz not null default now(),
  constraint movimientos_sucursal_folio_key unique (sucursal_id, folio)
);

create index if not exists movimientos_lote_id_idx on public.movimientos (lote_id);
create index if not exists movimientos_producto_id_idx on public.movimientos (producto_id);
create index if not exists movimientos_sucursal_id_idx on public.movimientos (sucursal_id);
create index if not exists movimientos_fecha_idx on public.movimientos (fecha);

-- Datos de la empresa dueña de esta instancia. Tabla singleton: `id` está
-- fijo en 1 (check + primary key), así que solo puede existir una fila; un
-- segundo insert choca con la primary key y falla. Se llena sola desde
-- public.handle_new_user() cuando se registra el primer usuario (bootstrap
-- de empresa + sucursal matriz, ver /register).
create table if not exists public.configuracion_empresa (
  id smallint primary key default 1 check (id = 1),
  nombre text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Rangos configurables de días-para-caducar que disparan cada color del semáforo.
create table if not exists public.configuracion_alertas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  color public.color_alerta not null,
  dias_min integer not null,
  dias_max integer,
  descripcion text,
  activa boolean not null default true,
  orden integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Configuración de envío automático de reportes por correo. Privada por
-- usuario: cada quien arma sus propios envíos programados, nadie ve ni
-- edita los de otro (ver policies más abajo).
create table if not exists public.configuracion_envios (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references public.usuarios (id) on delete cascade,
  nombre text not null,
  activo boolean not null default true,
  frecuencia public.frecuencia_envio not null,
  dia_semana smallint check (dia_semana between 0 and 6),
  dia_mes smallint check (dia_mes between 1 and 31),
  hora time not null,
  -- vacío = todas las sucursales
  sucursal_ids uuid[] not null default '{}',
  destinatarios text[] not null default '{}',
  incluir_colores public.color_alerta[] not null default '{}',
  -- Aparte de los colores de caducidad: manda además una hoja con los
  -- productos cuya existencia total está por debajo de su cantidad mínima
  -- (mismo criterio que la tarjeta "Bajo mínimo" del catálogo).
  incluir_stock_bajo boolean not null default false,
  ultimo_envio timestamptz,
  proximo_envio timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Cuenta de Gmail (SMTP) usada para enviar los correos de prueba y los
-- reportes automáticos de configuracion_envios. Tabla singleton, igual que
-- configuracion_empresa.
create table if not exists public.configuracion_smtp (
  id smallint primary key default 1 check (id = 1),
  host text not null default 'smtp.gmail.com',
  puerto smallint not null default 465,
  usuario text,
  clave text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Notificación in-app generada cuando un lote cambia de nivel de alerta.
create table if not exists public.notificaciones (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid not null references public.productos (id) on delete cascade,
  lote_id uuid not null references public.lotes (id) on delete cascade,
  sucursal_id uuid not null references public.sucursales (id) on delete cascade,
  color_anterior public.color_alerta,
  color_nuevo public.color_alerta not null,
  mensaje text not null,
  leida boolean not null default false,
  fecha timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists notificaciones_leida_idx on public.notificaciones (leida);
create index if not exists notificaciones_sucursal_id_idx on public.notificaciones (sucursal_id);

-- Bitácora de auditoría: quién hizo qué y cuándo (login, cambio de
-- contraseña, altas/bajas/ediciones en las tablas operativas). Solo la
-- escriben triggers (security definer) o rutas de servidor con contexto de
-- actor confiable — nunca el cliente directamente (ver policies más abajo).
-- Exclusiva para el rol supervisor (ver app/(dashboard)/auditoria).
create table if not exists public.auditoria (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references public.usuarios (id) on delete set null,
  -- Copia del nombre al momento del evento: sigue siendo legible aunque el
  -- usuario se elimine después (on delete set null en usuario_id de arriba).
  usuario_nombre text not null,
  accion text not null check (accion in ('crear', 'editar', 'eliminar', 'login', 'cambio_password')),
  tabla text not null,
  registro_id uuid,
  descripcion text not null,
  datos_anteriores jsonb,
  datos_nuevos jsonb,
  fecha timestamptz not null default now()
);

create index if not exists auditoria_fecha_idx on public.auditoria (fecha desc);
create index if not exists auditoria_usuario_id_idx on public.auditoria (usuario_id);

-- Avisos dirigidos a un usuario puntual: confirmación de envío de reporte
-- programado, y aviso al supervisor cuando alguien edita o elimina algo
-- (ver public.registrar_auditoria()). Separada de `notificaciones` (que es
-- específica de cambios de color de alerta por producto/lote) para no
-- forzar ese esquema a cargar algo que no le corresponde.
create table if not exists public.avisos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  tipo text not null check (tipo in ('auditoria', 'envio_reporte')),
  nivel text not null default 'info' check (nivel in ('info', 'exito', 'error')),
  titulo text not null,
  mensaje text not null,
  entidad_tabla text,
  entidad_id uuid,
  leido boolean not null default false,
  fecha timestamptz not null default now()
);

create index if not exists avisos_usuario_id_idx on public.avisos (usuario_id);
create index if not exists avisos_leido_idx on public.avisos (leido);

-- ----------------------------------------------------------------------------
-- updated_at automático
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_updated_at on public.productos;
create trigger set_updated_at before update on public.productos
for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.lotes;
create trigger set_updated_at before update on public.lotes
for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.configuracion_empresa;
create trigger set_updated_at before update on public.configuracion_empresa
for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.configuracion_alertas;
create trigger set_updated_at before update on public.configuracion_alertas
for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.configuracion_envios;
create trigger set_updated_at before update on public.configuracion_envios
for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.configuracion_smtp;
create trigger set_updated_at before update on public.configuracion_smtp
for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Crear automáticamente el perfil en `usuarios` al registrarse
-- (supabase.auth.signUp con options.data =
--   { nombre, sucursal_id } — sucursal existente, seleccionada de la lista, o
--   { nombre, empresa, sucursal_nombre } — sin sucursales aún: crea la
--   sucursal matriz de una).
--
-- Reglas de rol:
--   1) El primer usuario del sistema (public.usuarios vacía) siempre es 'admin',
--      sin importar lo que venga en los metadatos.
--   2) Si los metadatos traen 'rol' explícito, se respeta: solo lo envía
--      /api/usuarios/invite (app/api/usuarios/invite/route.ts), que ya valida
--      que quien invita es admin antes de usar el service_role.
--   3) Cualquier otro registro público (/register, sin 'rol' en los metadatos)
--      entra como 'invitado': solo un admin puede promoverlo después desde
--      /usuarios.
-- ----------------------------------------------------------------------------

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

  -- El primer usuario del sistema es "supervisor" (el rol de más alcance:
  -- varias sucursales + todos los permisos). Sin invitación explícita
  -- (metadata "rol"), cualquiera que se autoregistre después cae en
  -- "almacenista" — "invitado" ya no se usa, solo queda en el enum por
  -- compatibilidad con las políticas RLS existentes.
  if es_primer_usuario then
    rol_final := 'supervisor';
  elsif new.raw_user_meta_data ? 'rol' then
    rol_final := (new.raw_user_meta_data ->> 'rol')::public.rol;
  else
    rol_final := 'almacenista';
  end if;

  permisos_final := case rol_final
    when 'supervisor' then array[
      'ver_inventario', 'ver_productos', 'gestionar_productos',
      'ver_entradas', 'crear_entradas', 'ver_salidas', 'crear_salidas',
      'ver_reportes', 'gestionar_alertas', 'gestionar_envios', 'gestionar_impresion',
      'gestionar_sucursales', 'gestionar_usuarios'
    ]
    when 'admin' then array[
      'ver_inventario', 'ver_productos', 'gestionar_productos',
      'ver_entradas', 'crear_entradas', 'ver_salidas', 'crear_salidas',
      'ver_reportes', 'gestionar_alertas', 'gestionar_envios', 'gestionar_impresion',
      'gestionar_usuarios'
    ]
    when 'almacenista' then array[
      'ver_inventario', 'ver_productos', 'ver_entradas', 'crear_entradas', 'ver_salidas', 'crear_salidas'
    ]
    else array['ver_inventario', 'ver_productos', 'ver_entradas', 'ver_salidas', 'ver_reportes']
  end;

  insert into public.usuarios (id, nombre, email, rol, permisos)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nombre', new.email),
    new.email,
    rol_final,
    permisos_final
  );

  -- Auditoría del alta, SOLO para autoregistro (sin 'rol' en los metadatos:
  -- primer usuario del sistema, o /register de alguien nuevo). Cuando un
  -- admin/supervisor crea el usuario desde /api/usuarios/create, sí viene
  -- 'rol' en los metadatos — ese caso ya se audita explícito desde la ruta
  -- con el admin como actor real; insertar aquí también lo duplicaría y,
  -- peor, le atribuiría el alta al usuario nuevo en vez de a quien lo creó.
  if not (new.raw_user_meta_data ? 'rol') then
    insert into public.auditoria (usuario_id, usuario_nombre, accion, tabla, registro_id, descripcion)
    values (
      new.id,
      coalesce(new.raw_user_meta_data ->> 'nombre', new.email),
      'crear',
      'usuarios',
      new.id,
      format('%s se registró en el sistema', coalesce(new.raw_user_meta_data ->> 'nombre', new.email))
    );
  end if;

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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------

-- OJO: `language plpgsql`, no `sql` (ver patch-021). Igual que
-- sucursales_del_usuario() más abajo: una función `sql` simple se puede
-- inlinear en la política que la llama, lo que rompe el `security definer` y
-- causa "infinite recursion detected in policy" en cualquier política que
-- use esta función sobre la tabla `usuarios` (que es casi todas).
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

-- Sucursales asignadas al usuario autenticado (usado para acotar lotes,
-- movimientos y usuarios a "mi sucursal" cuando el rol no es supervisor).
--
-- OJO: `language plpgsql`, no `sql`. Las funciones `language sql` simples se
-- pueden "inlinear" en la consulta que las llama, lo que rompe el `security
-- definer` (pasa a correr con los privilegios de quien hizo el select
-- original). Como esta función lee de `usuario_sucursales`, la misma tabla
-- que protege "usuario_sucursales_select", perder el security definer hace
-- que esa política se re-evalúe sobre sí misma -> infinite recursion
-- detected in policy. plpgsql nunca se inlinea, así que siempre respeta el
-- security definer (ver patch-020).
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

alter table public.configuracion_empresa enable row level security;
alter table public.sucursales enable row level security;
alter table public.usuarios enable row level security;
alter table public.usuario_sucursales enable row level security;
alter table public.productos enable row level security;
alter table public.lotes enable row level security;
alter table public.movimientos enable row level security;
alter table public.configuracion_alertas enable row level security;
alter table public.configuracion_envios enable row level security;
alter table public.configuracion_smtp enable row level security;
alter table public.notificaciones enable row level security;
alter table public.auditoria enable row level security;
alter table public.avisos enable row level security;

-- Empresa: lectura pública (por si se muestra en /register o /login antes de
-- iniciar sesión); solo admin la edita. El insert real lo hace
-- handle_new_user() (security definer, se salta esta política) al registrar
-- el primer usuario; esta política de insert es para cuando un admin la
-- edite/cree a mano más adelante.
drop policy if exists "configuracion_empresa_select" on public.configuracion_empresa;
create policy "configuracion_empresa_select" on public.configuracion_empresa
  for select using (true);

drop policy if exists "configuracion_empresa_write" on public.configuracion_empresa;
create policy "configuracion_empresa_write" on public.configuracion_empresa
  for all to authenticated
  using (public.rol_actual() in ('admin', 'supervisor'))
  with check (public.rol_actual() in ('admin', 'supervisor'));

-- Sucursales: lectura pública (se necesita para elegir sucursal en /register,
-- antes de iniciar sesión, y para mostrar nombres de sucursal en toda la
-- app); crear/editar/borrar sucursales es exclusivo del supervisor.
drop policy if exists "sucursales_select" on public.sucursales;
create policy "sucursales_select" on public.sucursales
  for select using (true);

drop policy if exists "sucursales_write" on public.sucursales;
create policy "sucursales_write" on public.sucursales
  for all to authenticated
  using (public.rol_actual() = 'supervisor')
  with check (public.rol_actual() = 'supervisor');

-- Usuarios: el supervisor ve el directorio completo; el resto solo se ve a
-- sí mismo y a quienes comparten alguna de sus sucursales (admin/almacenista
-- no deben ver usuarios de sucursales ajenas). Admin y supervisor escriben.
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

-- Un admin nunca puede dejar una fila con rol = supervisor (ni la propia ni
-- la de alguien más): eso es exclusivo de que un supervisor lo haga. Además,
-- nadie (sin importar su rol) puede eliminarse o desactivarse a sí mismo, y
-- un admin no puede editar/desactivar/eliminar a un supervisor: solo otro
-- supervisor tiene control sobre esas filas.
drop policy if exists "usuarios_write" on public.usuarios;
drop policy if exists "usuarios_insert" on public.usuarios;
create policy "usuarios_insert" on public.usuarios
  for insert to authenticated
  with check (
    public.rol_actual() = 'supervisor'
    or (public.rol_actual() = 'admin' and rol <> 'supervisor')
  );

drop policy if exists "usuarios_update" on public.usuarios;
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

drop policy if exists "usuarios_delete" on public.usuarios;
create policy "usuarios_delete" on public.usuarios
  for delete to authenticated
  using (
    id <> auth.uid()
    and (
      public.rol_actual() = 'supervisor'
      or (public.rol_actual() = 'admin' and rol <> 'supervisor')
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

-- Un admin no puede reasignar/quitar sucursales de un supervisor (mismo
-- criterio que usuarios_update/delete arriba).
--
-- OJO: separado en insert/update/delete, NUNCA "for all" (ver patch-023). Una
-- política "for all" también se combina en los SELECT, y esta consulta
-- `usuarios` directo en su exists(...); como "usuarios_select" a su vez
-- consulta `usuario_sucursales` directo en la suya, cualquier "for all" acá
-- cierra un ciclo real: SELECT en usuario_sucursales -> dispara esta política
-- -> consulta usuarios -> dispara usuarios_select -> consulta
-- usuario_sucursales -> ... -> "infinite recursion detected in policy".
drop policy if exists "usuario_sucursales_write" on public.usuario_sucursales;
drop policy if exists "usuario_sucursales_insert" on public.usuario_sucursales;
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

drop policy if exists "usuario_sucursales_update" on public.usuario_sucursales;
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

drop policy if exists "usuario_sucursales_delete" on public.usuario_sucursales;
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

-- Catálogo, lotes y movimientos: lectura para todo el personal autenticado
-- (incluye 'invitado'); escritura solo para roles con acceso operativo real
-- ('invitado' es de solo lectura hasta que un admin lo promueva).
drop policy if exists "productos_all" on public.productos;
drop policy if exists "productos_select" on public.productos;
create policy "productos_select" on public.productos
  for select to authenticated using (true);
drop policy if exists "productos_write" on public.productos;
create policy "productos_write" on public.productos
  for insert to authenticated with check (public.rol_actual() <> 'invitado');
drop policy if exists "productos_update" on public.productos;
create policy "productos_update" on public.productos
  for update to authenticated
  using (public.rol_actual() <> 'invitado')
  with check (public.rol_actual() <> 'invitado');
drop policy if exists "productos_delete" on public.productos;
create policy "productos_delete" on public.productos
  for delete to authenticated using (public.rol_actual() <> 'invitado');

-- lotes y movimientos sí tienen sucursal_id: supervisor ve/edita todas; el
-- resto de los roles solo ve/edita lo de las sucursales que tiene asignadas.
drop policy if exists "lotes_all" on public.lotes;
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

drop policy if exists "movimientos_all" on public.movimientos;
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

-- Notificaciones: acotadas por sucursal igual que lotes/movimientos
-- (supervisor ve todas; el resto solo las de su(s) sucursal(es)). Cualquiera
-- que las vea también puede marcarlas como leídas; solo el sistema/roles
-- operativos las crea o borra.
drop policy if exists "notificaciones_all" on public.notificaciones;
drop policy if exists "notificaciones_select" on public.notificaciones;
create policy "notificaciones_select" on public.notificaciones
  for select to authenticated
  using (
    public.rol_actual() = 'supervisor'
    or sucursal_id in (select public.sucursales_del_usuario())
  );
drop policy if exists "notificaciones_insert" on public.notificaciones;
create policy "notificaciones_insert" on public.notificaciones
  for insert to authenticated with check (public.rol_actual() <> 'invitado');
drop policy if exists "notificaciones_update" on public.notificaciones;
create policy "notificaciones_update" on public.notificaciones
  for update to authenticated using (true) with check (true);
drop policy if exists "notificaciones_delete" on public.notificaciones;
create policy "notificaciones_delete" on public.notificaciones
  for delete to authenticated using (public.rol_actual() <> 'invitado');

-- Auditoría: exclusiva de supervisor, y de solo lectura para el cliente —
-- todo lo escribe public.registrar_auditoria() (security definer) o rutas
-- de servidor con el cliente de service role.
drop policy if exists "auditoria_select" on public.auditoria;
create policy "auditoria_select" on public.auditoria
  for select to authenticated using (public.rol_actual() = 'supervisor');

-- Avisos: cada quien solo ve/marca leídos los suyos. Sin insert/delete para
-- el cliente: los crea el trigger de auditoría o la ruta de cron.
drop policy if exists "avisos_select" on public.avisos;
create policy "avisos_select" on public.avisos
  for select to authenticated using (usuario_id = auth.uid());
drop policy if exists "avisos_update" on public.avisos;
create policy "avisos_update" on public.avisos
  for update to authenticated using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());
drop policy if exists "avisos_delete" on public.avisos;
create policy "avisos_delete" on public.avisos
  for delete to authenticated using (usuario_id = auth.uid());

-- Configuración de alertas y envíos: solo admin/supervisor (coincide con /configuracion/* en la app).
drop policy if exists "configuracion_alertas_select" on public.configuracion_alertas;
create policy "configuracion_alertas_select" on public.configuracion_alertas
  for select to authenticated using (public.rol_actual() in ('admin', 'supervisor'));

drop policy if exists "configuracion_alertas_write" on public.configuracion_alertas;
create policy "configuracion_alertas_write" on public.configuracion_alertas
  for all to authenticated
  using (public.rol_actual() in ('admin', 'supervisor'))
  with check (public.rol_actual() in ('admin', 'supervisor'));

-- Privada por usuario: además del permiso de rol, cada quien solo ve/edita
-- sus propios envíos (usuario_id = auth.uid()), incluido el supervisor.
drop policy if exists "configuracion_envios_select" on public.configuracion_envios;
create policy "configuracion_envios_select" on public.configuracion_envios
  for select to authenticated
  using (public.rol_actual() in ('admin', 'supervisor') and usuario_id = auth.uid());

drop policy if exists "configuracion_envios_write" on public.configuracion_envios;
create policy "configuracion_envios_write" on public.configuracion_envios
  for all to authenticated
  using (public.rol_actual() in ('admin', 'supervisor') and usuario_id = auth.uid())
  with check (public.rol_actual() in ('admin', 'supervisor') and usuario_id = auth.uid());

-- Cuenta de Gmail (SMTP): mismo acceso que configuracion_envios. Nunca es de
-- lectura pública: incluye la clave de aplicación.
drop policy if exists "configuracion_smtp_select" on public.configuracion_smtp;
create policy "configuracion_smtp_select" on public.configuracion_smtp
  for select to authenticated using (public.rol_actual() in ('admin', 'supervisor'));

drop policy if exists "configuracion_smtp_write" on public.configuracion_smtp;
create policy "configuracion_smtp_write" on public.configuracion_smtp
  for all to authenticated
  using (public.rol_actual() in ('admin', 'supervisor'))
  with check (public.rol_actual() in ('admin', 'supervisor'));

-- ----------------------------------------------------------------------------
-- Datos semilla: rangos de alerta por defecto (coinciden con el semáforo actual).
-- ----------------------------------------------------------------------------

insert into public.configuracion_alertas (nombre, color, dias_min, dias_max, descripcion, activa, orden)
select * from (values
  ('Rojo', 'rojo'::public.color_alerta, -100000, 15, 'Caducado o vence en 15 días o menos', true, 1),
  ('Amarillo', 'amarillo'::public.color_alerta, 16, 45, 'Vence entre 16 y 45 días', true, 2),
  ('Verde', 'verde'::public.color_alerta, 46, 120, 'Vence entre 46 y 120 días', true, 3),
  ('Azul', 'azul'::public.color_alerta, 121, null, 'Vence en más de 120 días', true, 4)
) as datos (nombre, color, dias_min, dias_max, descripcion, activa, orden)
where not exists (select 1 from public.configuracion_alertas);

-- ----------------------------------------------------------------------------
-- Auditoría: trigger genérico + notificación a supervisores
-- ----------------------------------------------------------------------------
--
-- Todas las mutaciones de esta app se hacen directo desde el navegador
-- (cliente anon + RLS), así que la única forma confiable de capturar "quién
-- hizo qué" es a nivel de base de datos, no en cada componente. Esta función
-- se engancha a cada tabla operativa; guarda el diff completo en
-- public.auditoria y, si fue editar/eliminar (no crear: las altas rutinarias
-- no interrumpen a nadie), avisa a todos los supervisores en public.avisos.
--
-- TG_ARGV opcional: nombres de columnas a excluir del diff guardado (se usa
-- en configuracion_smtp para nunca auditar la clave de Gmail en texto plano).
create or replace function public.registrar_auditoria()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid := auth.uid();
  actor_nombre text;
  accion_val text;
  registro uuid;
  registro_texto text;
  datos_old jsonb;
  datos_new jsonb;
  datos_ref jsonb;
  campos_ocultar text[];
  etiqueta text;
begin
  select nombre into actor_nombre from public.usuarios where id = actor_id;

  accion_val := case TG_OP
    when 'INSERT' then 'crear'
    when 'UPDATE' then 'editar'
    else 'eliminar'
  end;

  datos_old := case when TG_OP <> 'INSERT' then to_jsonb(OLD) else null end;
  datos_new := case when TG_OP <> 'DELETE' then to_jsonb(NEW) else null end;

  -- registro_id es uuid en casi todas las tablas auditadas, EXCEPTO
  -- configuracion_smtp (id smallint, tabla singleton): ahí simplemente no
  -- hay un registro_id que guardar (queda null, no truena el trigger).
  registro_texto := case when TG_OP = 'DELETE' then datos_old ->> 'id' else datos_new ->> 'id' end;
  begin
    registro := registro_texto::uuid;
  exception when invalid_text_representation then
    registro := null;
  end;

  if TG_NARGS > 0 then
    campos_ocultar := TG_ARGV;
    if datos_old is not null then datos_old := datos_old - campos_ocultar; end if;
    if datos_new is not null then datos_new := datos_new - campos_ocultar; end if;
  end if;

  datos_ref := case when TG_OP = 'DELETE' then datos_old else datos_new end;
  etiqueta := coalesce(
    datos_ref ->> 'nombre',
    datos_ref ->> 'folio',
    datos_ref ->> 'lote',
    datos_ref ->> 'email',
    datos_ref ->> 'usuario',
    registro_texto
  );

  insert into public.auditoria (usuario_id, usuario_nombre, accion, tabla, registro_id, descripcion, datos_anteriores, datos_nuevos)
  values (
    actor_id,
    coalesce(actor_nombre, 'Sistema'),
    accion_val,
    TG_TABLE_NAME,
    registro,
    format('%s %s en %s: %s',
      coalesce(actor_nombre, 'Alguien'),
      case accion_val when 'crear' then 'creó' when 'editar' then 'editó' else 'eliminó' end,
      TG_TABLE_NAME,
      etiqueta
    ),
    datos_old,
    datos_new
  );

  if TG_OP in ('UPDATE', 'DELETE') then
    insert into public.avisos (usuario_id, tipo, nivel, titulo, mensaje, entidad_tabla, entidad_id)
    select
      s.id,
      'auditoria',
      'info',
      case when TG_OP = 'UPDATE' then 'Edición importante' else 'Eliminación' end,
      format('%s %s "%s" en %s',
        coalesce(actor_nombre, 'Alguien'),
        case when TG_OP = 'UPDATE' then 'editó' else 'eliminó' end,
        etiqueta,
        TG_TABLE_NAME
      ),
      TG_TABLE_NAME,
      registro
    from public.usuarios s
    where s.rol = 'supervisor';
  end if;

  return coalesce(NEW, OLD);
end;
$$;

drop trigger if exists auditoria_productos on public.productos;
create trigger auditoria_productos after insert or update or delete on public.productos
for each row execute function public.registrar_auditoria();

drop trigger if exists auditoria_lotes on public.lotes;
create trigger auditoria_lotes after insert or update or delete on public.lotes
for each row execute function public.registrar_auditoria();

drop trigger if exists auditoria_movimientos on public.movimientos;
create trigger auditoria_movimientos after insert or update or delete on public.movimientos
for each row execute function public.registrar_auditoria();

drop trigger if exists auditoria_sucursales on public.sucursales;
create trigger auditoria_sucursales after insert or update or delete on public.sucursales
for each row execute function public.registrar_auditoria();

drop trigger if exists auditoria_configuracion_alertas on public.configuracion_alertas;
create trigger auditoria_configuracion_alertas after insert or update or delete on public.configuracion_alertas
for each row execute function public.registrar_auditoria();

drop trigger if exists auditoria_configuracion_envios on public.configuracion_envios;
create trigger auditoria_configuracion_envios after insert or update or delete on public.configuracion_envios
for each row execute function public.registrar_auditoria();

drop trigger if exists auditoria_configuracion_smtp on public.configuracion_smtp;
create trigger auditoria_configuracion_smtp after insert or update or delete on public.configuracion_smtp
for each row execute function public.registrar_auditoria('clave');

-- Solo update/delete: el alta de usuarios se audita explícito en
-- handle_new_user() (auto-registro) y en app/api/usuarios/create/route.ts
-- (alta por un admin/supervisor), porque ahí sí se conoce con certeza quién
-- es el actor real — dentro de este trigger, auth.uid() no lo refleja
-- cuando el alta viene del cliente de service role.
drop trigger if exists auditoria_usuarios on public.usuarios;
create trigger auditoria_usuarios after update or delete on public.usuarios
for each row execute function public.registrar_auditoria();

-- Login y cambio de contraseña: ambos son un UPDATE en auth.users (el
-- primero actualiza last_sign_in_at en cada inicio de sesión; el segundo,
-- encrypted_password, sin importar si vino de auth.updateUser() directo o
-- del flujo de "olvidé mi contraseña" con código). No genera aviso a
-- supervisores (sería demasiado ruido); solo queda en la bitácora.
create or replace function public.registrar_auditoria_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  nombre_val text;
begin
  select nombre into nombre_val from public.usuarios where id = new.id;
  nombre_val := coalesce(nombre_val, new.email);

  if new.last_sign_in_at is distinct from old.last_sign_in_at then
    insert into public.auditoria (usuario_id, usuario_nombre, accion, tabla, registro_id, descripcion)
    values (new.id, nombre_val, 'login', 'auth', new.id, format('%s inició sesión', nombre_val));
  end if;

  if new.encrypted_password is distinct from old.encrypted_password then
    insert into public.auditoria (usuario_id, usuario_nombre, accion, tabla, registro_id, descripcion)
    values (new.id, nombre_val, 'cambio_password', 'auth', new.id, format('%s cambió su contraseña', nombre_val));
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
after update on auth.users
for each row execute function public.registrar_auditoria_auth();

-- ----------------------------------------------------------------------------
-- Notificaciones reales de cambio de alerta (job diario, pg_cron)
-- ----------------------------------------------------------------------------
--
-- El color de un lote puede cambiar solo porque pasó un día (nadie edita
-- nada), así que no hay evento de base de datos que lo dispare: hace falta
-- un job periódico que recorra los lotes y compare contra el último color
-- evaluado (lotes.ultimo_color_alerta). Corre entero dentro de Postgres, sin
-- salir a la red.
create or replace function public.recalcular_alertas_lotes()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
  dias integer;
  color_calculado public.color_alerta;
begin
  for r in
    select l.id, l.lote, l.fecha_caducidad, l.sucursal_id, l.producto_id, l.ultimo_color_alerta,
           p.nombre as producto_nombre
    from public.lotes l
    join public.productos p on p.id = l.producto_id
  loop
    dias := r.fecha_caducidad - current_date;

    select c.color into color_calculado
    from public.configuracion_alertas c
    where c.activa
      and dias >= c.dias_min
      and (c.dias_max is null or dias <= c.dias_max)
    order by c.orden
    limit 1;

    color_calculado := coalesce(color_calculado, 'verde');

    if color_calculado is distinct from r.ultimo_color_alerta then
      -- ultimo_color_alerta null = primera vez que se evalúa este lote: solo
      -- se establece la línea base, sin notificar (si no, el día que se
      -- activa esta función se dispara una notificación por cada lote
      -- existente en el inventario).
      if r.ultimo_color_alerta is not null then
        insert into public.notificaciones (producto_id, lote_id, sucursal_id, color_anterior, color_nuevo, mensaje)
        values (
          r.producto_id,
          r.id,
          r.sucursal_id,
          r.ultimo_color_alerta,
          color_calculado,
          format('%s (lote %s) pasó de alerta %s a %s', r.producto_nombre, r.lote, r.ultimo_color_alerta, color_calculado)
        );
      end if;

      update public.lotes set ultimo_color_alerta = color_calculado where id = r.id;
    end if;
  end loop;
end;
$$;

-- A partir de aquí requiere las extensiones pg_cron y pg_net activas
-- (Database > Extensions en el dashboard de Supabase). Si tu proyecto no te
-- deja crearlas por SQL, actívalas ahí manualmente y vuelve a correr desde
-- este punto.
create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'recalcular-alertas') then
    perform cron.unschedule('recalcular-alertas');
  end if;
end $$;

select cron.schedule('recalcular-alertas', '5 0 * * *', 'select public.recalcular_alertas_lotes();');

-- ----------------------------------------------------------------------------
-- Envío automático de reportes programados (pg_cron + pg_net -> API route)
-- ----------------------------------------------------------------------------
--
-- Postgres no manda SMTP directo, así que este job solo golpea, cada 15
-- minutos, la ruta app/api/cron/enviar-reportes que hace el envío real con
-- nodemailer y actualiza configuracion_envios. Requiere dos secretos en
-- Supabase Vault (Project Settings > Vault):
--   app_url     -> URL pública de producción de la app (sin / al final)
--   cron_secret -> mismo valor que la env var CRON_SECRET de la app
-- Si esos secretos no existen todavía, este bloque falla silenciosamente al
-- ejecutarse (net.http_post con url null) hasta que los crees.
do $$
begin
  if exists (select 1 from cron.job where jobname = 'enviar-reportes-programados') then
    perform cron.unschedule('enviar-reportes-programados');
  end if;
end $$;

select cron.schedule(
  'enviar-reportes-programados',
  '*/15 * * * *',
  $cron$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'app_url') || '/api/cron/enviar-reportes',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'),
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb
  );
  $cron$
);

-- ----------------------------------------------------------------------------
-- Storage: fotos de perfil de usuario (ver patch-024)
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Cualquiera autenticado puede LEER cualquier avatar (se muestran en la tabla
-- de usuarios a todo el personal); cada quien solo puede subir/editar/borrar
-- dentro de su propia carpeta (primer segmento de la ruta = su auth.uid()).
drop policy if exists "avatars_select" on storage.objects;
create policy "avatars_select" on storage.objects
  for select
  using (bucket_id = 'avatars');

drop policy if exists "avatars_insert_propio" on storage.objects;
create policy "avatars_insert_propio" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_update_propio" on storage.objects;
create policy "avatars_update_propio" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_delete_propio" on storage.objects;
create policy "avatars_delete_propio" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- Supabase Realtime (postgres_changes) sobre las tablas operativas: un cambio
-- hecho desde un dispositivo llega al instante a los demás clientes conectados,
-- que refrescan su vista solos. Ver components/layout/realtime-provider.tsx.
--
-- Se excluye a propósito `configuracion_smtp`: contiene la contraseña de Gmail
-- en texto plano (columna `clave`) y Realtime transmite la fila completa a
-- cualquier cliente suscrito con SELECT. RLS sigue aplicando sobre los eventos:
-- cada usuario solo recibe cambios de filas que ya podría leer.
-- ============================================================================

alter publication supabase_realtime add table
  public.productos,
  public.lotes,
  public.movimientos,
  public.usuarios,
  public.usuario_sucursales,
  public.sucursales,
  public.configuracion_alertas,
  public.configuracion_envios,
  public.configuracion_empresa,
  public.notificaciones,
  public.avisos,
  public.auditoria;
