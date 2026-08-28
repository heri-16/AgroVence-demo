-- Diagnóstico: lista TODOS los índices únicos (no solo los declarados como
-- "constraint") que tocan codigo_barras o folio, por si queda alguno suelto
-- que el patch anterior no haya detectado.
select
  t.relname as tabla,
  i.relname as indice,
  ix.indisunique as es_unico,
  pg_get_indexdef(ix.indexrelid) as definicion
from pg_index ix
join pg_class i on i.oid = ix.indexrelid
join pg_class t on t.oid = ix.indrelid
join pg_namespace n on n.oid = t.relnamespace
where n.nspname = 'public'
  and t.relname in ('lotes', 'movimientos')
order by t.relname, i.relname;
