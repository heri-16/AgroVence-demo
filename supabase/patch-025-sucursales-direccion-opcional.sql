-- AgroVence — direccion/ciudad/estado ahora son opcionales al crear una
-- sucursal (antes eran obligatorios en el formulario y en la tabla).
alter table public.sucursales alter column direccion drop not null;
alter table public.sucursales alter column ciudad drop not null;
alter table public.sucursales alter column estado drop not null;
