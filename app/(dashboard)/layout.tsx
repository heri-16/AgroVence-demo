import { redirect } from "next/navigation";
import { SessionProvider } from "@/components/layout/session-provider";
import { SucursalesProvider } from "@/components/layout/sucursales-provider";
import { NotificacionesProvider } from "@/components/layout/notificaciones-provider";
import { AvisosProvider } from "@/components/layout/avisos-provider";
import { RealtimeProvider } from "@/components/layout/realtime-provider";
import { PresenceProvider } from "@/components/layout/presence-provider";
import { AppShell } from "@/components/layout/app-shell";
import {
  getAvisos,
  getConfiguracionEmpresa,
  getNotificaciones,
  getSucursales,
  getUsuarioActual,
} from "@/lib/supabase/queries";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [usuario, sucursales, notificaciones, empresa, avisos] = await Promise.all([
    getUsuarioActual(),
    getSucursales(),
    getNotificaciones(),
    getConfiguracionEmpresa(),
    getAvisos(),
  ]);

  // El middleware ya exige sesión de Supabase; si no hay fila en `usuarios`
  // (por ejemplo, el trigger no corrió) no hay con qué operar la app.
  if (!usuario) redirect("/login");

  return (
    <SessionProvider usuario={usuario} sucursales={sucursales} empresa={empresa}>
      <SucursalesProvider sucursales={sucursales}>
        <NotificacionesProvider notificacionesIniciales={notificaciones}>
          <AvisosProvider avisosIniciales={avisos}>
            <PresenceProvider>
              <RealtimeProvider>
                <AppShell>{children}</AppShell>
              </RealtimeProvider>
            </PresenceProvider>
          </AvisosProvider>
        </NotificacionesProvider>
      </SucursalesProvider>
    </SessionProvider>
  );
}
