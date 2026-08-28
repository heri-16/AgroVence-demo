import { redirect } from "next/navigation";

// TODO: SUPABASE - decidir el destino según si hay sesión activa (redirect a /dashboard o /login)
export default function Home() {
  redirect("/login");
}
