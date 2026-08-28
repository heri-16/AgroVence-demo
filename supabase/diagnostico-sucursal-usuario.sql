-- Reemplaza 'correo@del-admin.com' por el correo de la cuenta administrador
-- que estás usando para probar. Esto muestra a qué sucursal(es) está
-- realmente asignada esa cuenta en la base de datos ahora mismo.
select u.nombre, u.email, u.rol, s.nombre as sucursal, s.id as sucursal_id
from public.usuarios u
join public.usuario_sucursales us on us.usuario_id = u.id
join public.sucursales s on s.id = us.sucursal_id
where u.email = 'correo@del-admin.com';
