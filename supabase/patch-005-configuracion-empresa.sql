-- Ejecuta esto una sola vez (un solo paso, no toca el enum 'rol').
--
-- Agrega la tabla singleton `configuracion_empresa` (solo puede existir una
-- fila: id fijo en 1 con primary key + check) y hace que el trigger de
-- registro guarde ahí el nombre de la empresa cuando el primer usuario hace
-- bootstrap (empresa + sucursal matriz) en /register.

-- 1) Tabla.
create table if not exists public.configuracion_empresa (
  id smallint primary key default 1 check (id = 1),
  nombre text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2) updated_at automático (reusa la función que ya existe en tu proyecto).
drop trigger if exists set_updated_at on public.configuracion_empresa;
create trigger set_updated_at before update on public.configuracion_empresa
for each row execute function public.set_updated_at();

-- 3) RLS: lectura pública, escritura solo admin.
alter table public.configuracion_empresa enable row level security;

drop policy if exists "configuracion_empresa_select" on public.configuracion_empresa;
create policy "configuracion_empresa_select" on public.configuracion_empresa
  for select using (true);

drop policy if exists "configuracion_empresa_write" on public.configuracion_empresa;
create policy "configuracion_empresa_write" on public.configuracion_empresa
  for all to authenticated
  using (public.rol_actual() = 'admin')
  with check (public.rol_actual() = 'admin');

-- 4) Trigger: guarda `empresa` en configuracion_empresa durante el bootstrap
--    (mismo caso que ya crea la sucursal matriz con sucursal_nombre).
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
