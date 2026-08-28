-- Ejecuta esto una sola vez en el SQL Editor de Supabase.
--
-- Agrega la tabla singleton `configuracion_smtp`: guarda la cuenta de Gmail
-- (usuario + clave de aplicación) que se usa para enviar los correos de
-- prueba y los reportes automáticos configurados en /configuracion/envios.
-- Mismo patrón que `configuracion_empresa` (id fijo en 1, solo puede existir
-- una fila).

-- 1) Tabla.
create table if not exists public.configuracion_smtp (
  id smallint primary key default 1 check (id = 1),
  host text not null default 'smtp.gmail.com',
  puerto smallint not null default 465,
  usuario text,
  clave text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2) updated_at automático (reusa la función que ya existe en tu proyecto).
drop trigger if exists set_updated_at on public.configuracion_smtp;
create trigger set_updated_at before update on public.configuracion_smtp
for each row execute function public.set_updated_at();

-- 3) RLS: solo admin/supervisor pueden leer o escribir (misma regla que
--    configuracion_envios, ya que esta es la cuenta de correo que usa ese
--    envío automático). Nunca es de lectura pública: incluye la clave.
alter table public.configuracion_smtp enable row level security;

drop policy if exists "configuracion_smtp_select" on public.configuracion_smtp;
create policy "configuracion_smtp_select" on public.configuracion_smtp
  for select to authenticated using (public.rol_actual() in ('admin', 'supervisor'));

drop policy if exists "configuracion_smtp_write" on public.configuracion_smtp;
create policy "configuracion_smtp_write" on public.configuracion_smtp
  for all to authenticated
  using (public.rol_actual() in ('admin', 'supervisor'))
  with check (public.rol_actual() in ('admin', 'supervisor'));
