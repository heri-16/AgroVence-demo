"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** Cierra la sesión de Supabase y redirige a /login (con signOut real, no solo navegación). */
export function useLogout() {
  const router = useRouter();

  return async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };
}
