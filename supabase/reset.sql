-- ============================================================================
-- AgroVence — Borra TODOS los datos (deja el esquema, los triggers y las
-- policies intactos; solo vacía las tablas). Útil para probar la conexión
-- desde cero. Pégalo completo en el SQL Editor de Supabase y dale Run.
-- ============================================================================

truncate table
  public.notificaciones,
  public.movimientos,
  public.lotes,
  public.productos,
  public.usuario_sucursales,
  public.configuracion_envios,
  public.configuracion_alertas,
  public.sucursales
restart identity cascade;

-- Los usuarios (public.usuarios) dependen 1:1 de auth.users: para borrarlos
-- hay que borrar también las cuentas de autenticación (correo/contraseña).
-- Esto es irreversible y cierra la sesión de TODOS los usuarios, incluido tú.
-- Descomenta las siguientes 2 líneas solo si de verdad quieres borrar también
-- las cuentas (por ejemplo, la cuenta de prueba que creamos al conectar):
-- delete from auth.users;
-- -- (public.usuarios se vacía solo, por el "on delete cascade" del esquema)

-- Vuelve a dejar los 4 rangos de alerta por defecto (opcional; bórralas si no
-- las quieres). Si ya truncaste configuracion_alertas arriba, esto la rellena:
insert into public.configuracion_alertas (nombre, color, dias_min, dias_max, descripcion, activa, orden)
values
  ('Rojo', 'rojo', -100000, 15, 'Caducado o vence en 15 días o menos', true, 1),
  ('Amarillo', 'amarillo', 16, 45, 'Vence entre 16 y 45 días', true, 2),
  ('Verde', 'verde', 46, 120, 'Vence entre 46 y 120 días', true, 3),
  ('Azul', 'azul', 121, null, 'Vence en más de 120 días', true, 4);
