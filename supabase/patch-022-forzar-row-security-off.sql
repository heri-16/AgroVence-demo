-- Patch 022: patch-020 y patch-021 convirtieron sucursales_del_usuario() y
-- rol_actual() a plpgsql (security definer, dueño postgres, bypassrls=true),
-- pero la recursión seguía ocurriendo incluso en una prueba mínima directa
-- en SQL (select * from usuarios como rol authenticated), confirmando que en
-- este proyecto el bypass automático por dueño/bypassrls no se está
-- aplicando dentro de las funciones al evaluarse desde una política RLS.
--
-- Este patch fuerza explícitamente `row_security = off` a nivel de función,
-- en vez de depender de que el bypass implícito del dueño se aplique solo.

alter function public.rol_actual() set row_security = off;
alter function public.sucursales_del_usuario() set row_security = off;
