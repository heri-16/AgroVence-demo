-- Patch 014: versión robusta del patch 013. Si el patch 013 no quitó la
-- restricción vieja (por ejemplo porque en tu base tenía un nombre distinto
-- al que se asumió), esto la busca dinámicamente por su definición real en
-- vez de adivinar el nombre, y confirma al final qué quedó activo.

do $$
declare
  r record;
begin
  -- Cualquier unique constraint de una sola columna sobre lotes.codigo_barras
  -- (el viejo, global) se elimina; se conserva solo el que incluye sucursal_id.
  for r in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    where rel.relname = 'lotes'
      and con.contype = 'u'
      and con.conkey = (
        select array_agg(attnum order by attnum)
        from pg_attribute
        where attrelid = rel.oid and attname = 'codigo_barras'
      )
  loop
    execute format('alter table public.lotes drop constraint %I', r.conname);
    raise notice 'Eliminada restricción vieja en lotes: %', r.conname;
  end loop;

  if not exists (
    select 1 from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    where rel.relname = 'lotes' and con.conname = 'lotes_sucursal_codigo_barras_key'
  ) then
    alter table public.lotes
      add constraint lotes_sucursal_codigo_barras_key unique (sucursal_id, codigo_barras);
  end if;

  -- Mismo tratamiento para movimientos.folio.
  for r in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    where rel.relname = 'movimientos'
      and con.contype = 'u'
      and con.conkey = (
        select array_agg(attnum order by attnum)
        from pg_attribute
        where attrelid = rel.oid and attname = 'folio'
      )
  loop
    execute format('alter table public.movimientos drop constraint %I', r.conname);
    raise notice 'Eliminada restricción vieja en movimientos: %', r.conname;
  end loop;

  if not exists (
    select 1 from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    where rel.relname = 'movimientos' and con.conname = 'movimientos_sucursal_folio_key'
  ) then
    alter table public.movimientos
      add constraint movimientos_sucursal_folio_key unique (sucursal_id, folio);
  end if;
end $$;

-- Confirma qué quedó activo al final (revisa el resultado de esta consulta).
select rel.relname as tabla, con.conname as restriccion, pg_get_constraintdef(con.oid) as definicion
from pg_constraint con
join pg_class rel on rel.oid = con.conrelid
where rel.relname in ('lotes', 'movimientos') and con.contype = 'u'
order by rel.relname, con.conname;
