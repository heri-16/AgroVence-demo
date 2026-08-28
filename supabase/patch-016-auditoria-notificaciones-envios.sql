-- Ejecuta esto una sola vez en el SQL Editor de Supabase.
--
-- Tres cosas en un solo patch (van juntas porque las tres tocan
-- handle_new_user() / el mismo bloque de RLS):
--
--   A) Módulo de Auditoría (exclusivo supervisor): tabla `auditoria` +
--      trigger genérico en las tablas operativas, tabla `avisos` (avisa a
--      los supervisores en cada edición/eliminación importante), y registro
--      de login/cambio de contraseña vía trigger en auth.users.
--   B) Notificaciones reales de cambio de alerta: hasta ahora la tabla
--      `notificaciones` y su UI existían pero nada las generaba. Se agrega
--      el job diario (pg_cron) que sí las crea, y se corrige el RLS de
--      `notificaciones` para que quede acotado por sucursal (antes
--      cualquiera veía las de cualquier sucursal).
--   C) Envío automático de reportes programados: hoy configuracion_envios
--      solo tiene el botón manual de "enviar prueba". Se agrega el job
--      (pg_cron + pg_net) que dispara app/api/cron/enviar-reportes en la
--      fecha/hora configurada.
--
-- IMPORTANTE — pasos manuales fuera de este SQL:
--   1. Database > Extensions: activa pg_cron y pg_net si el `create
--      extension` de más abajo falla por permisos.
--   2. Project Settings > Vault: crea los secretos `app_url` (URL pública
--      de producción, sin / al final) y `cron_secret` (mismo valor que la
--      env var CRON_SECRET de la app). Sin esto, el job de envío no falla
--      pero tampoco manda nada (net.http_post con url null).
--   3. Agrega SUPABASE_SERVICE_ROLE_KEY y CRON_SECRET a las variables de
--      entorno de producción de la app (ver .env.example).

-- ----------------------------------------------------------------------------
-- Backfill de permisos: ver_entradas/ver_salidas/gestionar_productos son
-- claves nuevas (ver lib/permisos.ts) que no existían cuando se creó cada
-- usuario. Sin esto, cualquiera que ya tuviera crear_entradas/crear_salidas
-- se queda sin ver esos módulos en el menú (el menú ahora se filtra por
-- ver_entradas/ver_salidas, no por crear_entradas/crear_salidas).
-- ----------------------------------------------------------------------------

update public.usuarios
set permisos = array(select distinct unnest(permisos || array['ver_entradas']))
where 'crear_entradas' = any(permisos) and not ('ver_entradas' = any(permisos));

update public.usuarios
set permisos = array(select distinct unnest(permisos || array['ver_salidas']))
where 'crear_salidas' = any(permisos) and not ('ver_salidas' = any(permisos));

update public.usuarios
set permisos = array(select distinct unnest(permisos || array['gestionar_productos']))
where rol in ('admin', 'supervisor') and not ('gestionar_productos' = any(permisos));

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

  -- Solo autoregistro (sin 'rol' en metadatos); el alta por un admin ya se
  -- audita explícito en app/api/usuarios/create/route.ts con el admin como
  -- actor real (ver comentario largo en schema.sql).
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

-- ----------------------------------------------------------------------------
-- A) Auditoría
-- ----------------------------------------------------------------------------

create table if not exists public.auditoria (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references public.usuarios (id) on delete set null,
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

alter table public.auditoria enable row level security;
alter table public.avisos enable row level security;

drop policy if exists "auditoria_select" on public.auditoria;
create policy "auditoria_select" on public.auditoria
  for select to authenticated using (public.rol_actual() = 'supervisor');

drop policy if exists "avisos_select" on public.avisos;
create policy "avisos_select" on public.avisos
  for select to authenticated using (usuario_id = auth.uid());
drop policy if exists "avisos_update" on public.avisos;
create policy "avisos_update" on public.avisos
  for update to authenticated using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());
drop policy if exists "avisos_delete" on public.avisos;
create policy "avisos_delete" on public.avisos
  for delete to authenticated using (usuario_id = auth.uid());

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

drop trigger if exists auditoria_usuarios on public.usuarios;
create trigger auditoria_usuarios after update or delete on public.usuarios
for each row execute function public.registrar_auditoria();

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
-- B) Notificaciones reales de cambio de alerta
-- ----------------------------------------------------------------------------

alter table public.lotes add column if not exists ultimo_color_alerta public.color_alerta;

drop policy if exists "notificaciones_select" on public.notificaciones;
create policy "notificaciones_select" on public.notificaciones
  for select to authenticated
  using (
    public.rol_actual() = 'supervisor'
    or sucursal_id in (select public.sucursales_del_usuario())
  );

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
-- C) Envío automático de reportes programados
-- ----------------------------------------------------------------------------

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
