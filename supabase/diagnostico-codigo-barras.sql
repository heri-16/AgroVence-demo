-- Reemplaza 'PON-AQUI-EL-CODIGO' por el código de barras exacto que estás
-- probando. Esto muestra en qué sucursal(es) ya existe ese código y si el
-- lote sigue "vivo" (cantidad) o es un resto de una prueba anterior.
select
  l.id,
  l.codigo_barras,
  l.cantidad,
  l.created_at,
  s.nombre as sucursal,
  p.nombre as producto
from public.lotes l
join public.sucursales s on s.id = l.sucursal_id
join public.productos p on p.id = l.producto_id
where l.codigo_barras = 'PON-AQUI-EL-CODIGO'
order by l.created_at;
