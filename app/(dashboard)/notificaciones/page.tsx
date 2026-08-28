import type { Metadata } from "next";
import { NotificacionesClient } from "@/components/notificaciones/notificaciones-client";

export const metadata: Metadata = { title: "Notificaciones — AgroVence" };

export default function NotificacionesPage() {
  return <NotificacionesClient />;
}
