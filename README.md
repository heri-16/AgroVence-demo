# AgroVence

Sistema de gestión de inventario y sucursales construido con [Next.js](https://nextjs.org)
(App Router), TypeScript, Tailwind CSS y Supabase.

> **Copia pública / demo.** Este repositorio es una copia del proyecto sin
> ninguna credencial ni conexión activa a servicios externos (Vercel, Supabase).
> Para ejecutarlo necesitas crear tu propio proyecto de Supabase y rellenar las
> variables de entorno.

## Requisitos

- Node.js 20+
- Una cuenta de [Supabase](https://supabase.com) (el plan gratuito sirve)

## Puesta en marcha

1. Instala dependencias:

   ```bash
   npm install
   ```

2. Copia la plantilla de entorno y rellena los valores desde tu proyecto de
   Supabase (Project Settings → API):

   ```bash
   cp .env.example .env.local
   ```

   | Variable | Dónde se obtiene |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Settings → API → Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Settings → API → anon public |
   | `SUPABASE_SERVICE_ROLE_KEY` | Settings → API → service_role (solo servidor) |
   | `CRON_SECRET` | Secreto que definas para el cron de reportes |
   | `NATIVE_UA_MARKER` | Marcador libre para las apps nativas (opcional en dev) |

3. Aplica el esquema de base de datos: pega y ejecuta `supabase/schema.sql`
   completo en el SQL Editor de Supabase. Es el esquema consolidado (tablas,
   enums, RLS, triggers, jobs de `pg_cron`/`pg_net`, storage y Realtime) y es
   idempotente. Nota: si Supabase ya tenía el tipo `rol`, corre primero, por
   separado, `alter type public.rol add value if not exists 'invitado';`
   (ver el comentario al inicio del archivo).

4. Arranca el servidor de desarrollo:

   ```bash
   npm run dev
   ```

   Abre [http://localhost:3000](http://localhost:3000).

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `app/` | Rutas de Next.js (App Router) y Route Handlers |
| `components/` | Componentes de UI |
| `lib/supabase/` | Cliente, queries y tipos de Supabase |
| `supabase/` | Esquema SQL consolidado (`schema.sql`) |
| `scripts/` | Utilidades (subida de instaladores, etc.) |

Los proyectos de escritorio (Electron) y móvil (Capacitor) viven en repos
aparte y no se incluyen aquí.

## Despliegue

El proyecto es una app estándar de Next.js y puede desplegarse en cualquier
plataforma que soporte Node.js. Recuerda configurar las mismas variables de
entorno en el proveedor que elijas.
