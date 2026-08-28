-- Ejecuta esto una sola vez en el SQL Editor de Supabase.
--
-- Agrega la opción "productos con stock bajo" a las configuraciones de
-- envío automático: además de los colores de caducidad, cada envío puede
-- incluir una hoja aparte con los productos cuya existencia total está por
-- debajo de su cantidad mínima configurada (mismo criterio que la tarjeta
-- "Bajo mínimo" del catálogo). La procesa app/api/cron/enviar-reportes.

alter table public.configuracion_envios
  add column if not exists incluir_stock_bajo boolean not null default false;
