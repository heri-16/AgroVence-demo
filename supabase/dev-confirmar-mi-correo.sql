-- Uso único para desarrollo: confirma tu cuenta a mano en vez de esperar el
-- correo (Supabase dejó de reenviarlo porque ya existe un intento sin
-- confirmar para ese email — ver "user_repeated_signup" en Authentication →
-- Logs). No borra ni recrea nada; solo marca el email como confirmado.

-- 1) Verifica qué hay: deberías ver tu usuario en auth.users (sin confirmar)
--    y, si el primer signUp ya alcanzó a correr el trigger, también en
--    public.usuarios con rol = 'admin'.
select id, email, email_confirmed_at, created_at
from auth.users
where email = 'garciamontielheriberto8@gmail.com';

select id, nombre, email, rol
from public.usuarios
where email = 'garciamontielheriberto8@gmail.com';

-- 2) Confirma el email a mano.
update auth.users
set email_confirmed_at = now()
where email = 'garciamontielheriberto8@gmail.com'
  and email_confirmed_at is null;
