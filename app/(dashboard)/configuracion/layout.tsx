import { Settings } from "lucide-react";
import { redirect } from "next/navigation";

import { ConfiguracionTabs } from "@/components/configuracion/configuracion-tabs";
import { getUsuarioActual } from "@/lib/supabase/queries";

export default async function ConfiguracionLayout({ children }: { children: React.ReactNode }) {
  const usuario = await getUsuarioActual();
  if (!usuario) redirect("/login");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm">
          <Settings className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Configuración</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Alertas, envíos, impresión y seguridad de tu cuenta.
          </p>
        </div>
      </div>
      <ConfiguracionTabs usuario={usuario} />
      {children}
    </div>
  );
}
