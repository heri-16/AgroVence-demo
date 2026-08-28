-- PASO 1 de 2. Corre SOLO este archivo primero, en su propia ejecución
-- ("Run"). Postgres no permite usar un valor de enum agregado con
-- ALTER TYPE ... ADD VALUE en la misma transacción en que se agregó, y el
-- SQL Editor corre todo lo que pegas como una sola transacción — por eso
-- este paso va separado del resto.
--
-- Cuando termine (verás "Success. No rows returned"), continúa con
-- supabase/patch-002b-primer-usuario-admin-invitado.sql en una ejecución
-- nueva.
alter type public.rol add value if not exists 'invitado';
