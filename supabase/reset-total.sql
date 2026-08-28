-- ============================================================================
-- AgroVence — Borra TODO: productos, lotes, movimientos, sucursales,
-- usuarios Y sus cuentas de autenticación (auth.users). Deja el esquema,
-- triggers y policies intactos — solo vacía los datos.
--
-- A diferencia de reset.sql (que por seguridad conserva las cuentas), este
-- script SÍ borra auth.users a propósito: es para cuando quieres volver a
-- registrarte desde cero como el primer usuario (que ahora entra con rol
-- "supervisor", según la última corrida del trigger handle_new_user()).
--
-- Irreversible. Pégalo completo en el SQL Editor de Supabase y dale Run.
-- ============================================================================

truncate table
  public.avisos,
  public.auditoria,
  public.notificaciones,
  public.movimientos,
  public.lotes,
  public.productos,
  public.usuario_sucursales,
  public.configuracion_envios,
  public.configuracion_alertas,
  public.configuracion_smtp,
  public.configuracion_empresa,
  public.sucursales
restart identity cascade;

-- Borra las cuentas de autenticación (correo/contraseña). Esto vacía
-- public.usuarios solo, por el "on delete cascade" del esquema, y cierra la
-- sesión de todos, incluido tú.
delete from auth.users;

-- Rangos de alerta (bórralos si no los quieres, se recrean solos la próxima
-- vez que entres a Configuración de alertas si los dejas vacíos):
insert into public.configuracion_alertas (nombre, color, dias_min, dias_max, descripcion, activa, orden)
values
  ('Rojo', 'rojo', -100000, 90, 'Caducado o vence en 90 días o menos', true, 1),
  ('Amarillo', 'amarillo', 91, 180, 'Vence entre 91 y 180 días', true, 2),
  ('Verde', 'verde', 181, 365, 'Vence entre 181 y 365 días', true, 3),
  ('Azul', 'azul', 366, null, 'Vence en más de 365 días', true, 4);
