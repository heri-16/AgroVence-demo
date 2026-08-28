-- Ejecuta esto una sola vez en el SQL Editor de Supabase.
--
-- Habilita Supabase Realtime (postgres_changes) sobre las tablas operativas:
-- un cambio hecho desde un dispositivo (ej. el celular) llega al instante a
-- los demás clientes conectados (ej. la computadora), que refrescan su
-- vista solos, sin recargar la página. Ver components/layout/realtime-provider.tsx,
-- que se suscribe a estas mismas tablas.
--
-- Se excluye a propósito `configuracion_smtp`: contiene la contraseña de la
-- cuenta de Gmail en texto plano (columna `clave`), y Realtime transmite la
-- fila completa a cualquier cliente suscrito con permiso de SELECT sobre
-- ella — no vale la pena el riesgo por una tabla que casi nunca cambia.
--
-- RLS sigue aplicando normalmente sobre los eventos de Realtime: cada
-- usuario solo recibe cambios de filas que ya podría leer con su sesión.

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
