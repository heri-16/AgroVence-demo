-- Patch 013: el código de barras de un lote y el folio de un movimiento eran
-- únicos de forma GLOBAL, así que dos sucursales no podían usar el mismo
-- código de barras para el mismo producto, ni repetir folio (ENT-0001 en una
-- sucursal bloqueaba ENT-0001 en cualquier otra). Se cambia a único POR
-- SUCURSAL: cada sucursal lleva su propio código de barras y su propio
-- consecutivo de folio, sin chocar entre sí.

alter table public.lotes drop constraint if exists lotes_codigo_barras_key;
alter table public.lotes
  add constraint lotes_sucursal_codigo_barras_key unique (sucursal_id, codigo_barras);

alter table public.movimientos drop constraint if exists movimientos_folio_key;
alter table public.movimientos
  add constraint movimientos_sucursal_folio_key unique (sucursal_id, folio);
