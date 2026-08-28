import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";

/** true si NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY ya están configuradas. */
export function supabaseConfigurado(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/**
 * Cliente de Supabase para Client Components ("use client"). Llama siempre a
 * `supabaseConfigurado()` antes: crear el cliente sin las variables de entorno
 * lanza un error inmediato (por diseño de @supabase/ssr), así que nunca debe
 * instanciarse durante el render, solo dentro de un handler (submit, click, etc.).
 */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
