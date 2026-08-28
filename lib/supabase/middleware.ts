import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const RUTAS_AUTH = ["/login", "/register", "/forgot-password"];
const RUTA_DESCARGA = "/descarga-app";

/**
 * Refresca la sesión de Supabase en cada request y protege las rutas del
 * dashboard: sin sesión te manda a /login, con sesión te saca de /login.
 */
export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const esApi = pathname.startsWith("/api/");
  const esDescarga = pathname === RUTA_DESCARGA;

  // Filtro "solo desde la app": el .exe (Electron) y el .apk (Capacitor)
  // mandan un User-Agent con este marcador (ver capacitor.config.ts y
  // AgroVence_Escritorio/main.js) — sin NATIVE_UA_MARKER configurado, esto
  // queda desactivado por completo (no bloquea nada). No es seguridad real
  // (el marcador se puede copiar), es disuasión: cierra el caso normal de
  // "alguien pega la URL en Chrome". Las rutas de API quedan fuera porque
  // ya validan su propia autenticación (o, en el caso del cron, un secreto
  // aparte) y nunca deben devolver un redirect de página.
  if (process.env.NATIVE_UA_MARKER && !esApi && !esDescarga) {
    const ua = request.headers.get("user-agent") ?? "";
    if (!ua.includes(process.env.NATIVE_UA_MARKER)) {
      const url = request.nextUrl.clone();
      url.pathname = RUTA_DESCARGA;
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // Página pública, sin sesión: no la toca la lógica de auth de abajo.
  if (esDescarga) {
    return NextResponse.next({ request });
  }

  // Mientras no exista un proyecto de Supabase conectado (variables de entorno
  // sin configurar), no bloquear la app: se deja pasar todo tal como está hoy
  // (fase 1, datos mock). En cuanto agregues NEXT_PUBLIC_SUPABASE_URL/ANON_KEY
  // en .env.local, esta protección de rutas se activa automáticamente.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // No ejecutar lógica entre createServerClient y getUser(): invalidaría la sesión.
  //
  // getUser() puede lanzar (no solo devolver `error`) si la cookie de sesión
  // está corrupta o vencida — algo que le pasa con el tiempo a instalaciones
  // que persisten cookies en disco (el .exe de Electron). Sin este try/catch,
  // eso tronaba TODA la app con "Application error: a server-side exception
  // has occurred" antes de llegar siquiera a /login. Tratarlo como "sin
  // sesión" deja que el flujo normal de abajo mande a /login en vez de
  // crashear.
  let user = null;
  try {
    const {
      data: { user: sessionUser },
    } = await supabase.auth.getUser();
    user = sessionUser;
  } catch {
    user = null;
  }

  // Las rutas de API validan su propia autenticación adentro (ver
  // app/api/usuarios/create, app/api/perfil) y devuelven 401 en JSON; nunca
  // deben redirigir a /login. Además, app/api/cron/enviar-reportes la llama
  // pg_net sin cookies de sesión (solo un Bearer token) — sin esta excepción,
  // el middleware la mandaría a /login antes de que la ruta corriera.
  const esRutaAuth = RUTAS_AUTH.some((p) => pathname.startsWith(p));

  if (!user && !esRutaAuth && !esApi) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && esRutaAuth) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
