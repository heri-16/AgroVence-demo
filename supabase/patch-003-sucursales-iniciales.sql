-- Inserta las sucursales por defecto. Seguro de volver a correr: cada fila
-- se salta si ya existe una sucursal con ese mismo nombre.
--
-- direccion/ciudad/estado son obligatorios en la tabla y no los diste, así
-- que quedan como 'Sin especificar' — edítalos después desde /sucursales en
-- la app, o cambia los valores aquí antes de correr el script.
insert into public.sucursales (nombre, direccion, ciudad, estado, telefono, encargado, activa)
select nombre, 'Sin especificar', 'Sin especificar', 'Sin especificar', null, null, true
from (
  values
    ('01 MATRIZ'),
    ('02 TIGRES'),
    ('04 JRC'),
    ('06 ISLA'),
    ('08 ROBLES')
) as datos (nombre)
where not exists (
  select 1 from public.sucursales s where s.nombre = datos.nombre
);
