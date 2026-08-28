-- Crea al menos una sucursal para poder registrar el primer usuario (el
-- selector de sucursal en /register estaba vacío porque la tabla no tenía
-- ninguna fila, no por permisos). Ajusta los datos a tu sucursal real.
insert into public.sucursales (nombre, direccion, ciudad, estado, telefono, encargado, activa)
values
  ('Matriz', 'Sin especificar', 'Sin especificar', 'Sin especificar', null, null, true);
