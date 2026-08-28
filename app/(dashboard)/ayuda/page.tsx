import type { Metadata } from "next";
import {
  LifeBuoy,
  Mail,
  MessageCircle,
  User,
  Warehouse,
  ArrowLeftRight,
  Bell,
  BarChart3,
  Building2,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata: Metadata = { title: "Ayuda y soporte técnico — AgroVence" };

const CORREO_SOPORTE = "agrovencesistema@gmail.com";
const DESARROLLADOR = "Heriberto García Montiel";
const TELEFONO_DESARROLLADOR = "9242467092"; // sin espacios ni lada, para el enlace de WhatsApp
const TELEFONO_DESARROLLADOR_VISIBLE = "924 246 7092";
const WHATSAPP_DESARROLLADOR = `https://wa.me/52${TELEFONO_DESARROLLADOR}`;

const modulos = [
  {
    icon: Warehouse,
    titulo: "Inventario y catálogo",
    descripcion:
      "Consulta el stock por lote y sucursal, con la ficha técnica de cada producto agroquímico.",
  },
  {
    icon: ArrowLeftRight,
    titulo: "Entradas y salidas",
    descripcion:
      "Registra movimientos de mercancía; cada uno actualiza el inventario y queda en el historial con folio.",
  },
  {
    icon: Bell,
    titulo: "Alertas por semáforo",
    descripcion:
      "Cada lote se clasifica en verde, amarillo o rojo según los días que le quedan antes de caducar, con notificaciones automáticas.",
  },
  {
    icon: BarChart3,
    titulo: "Reportes y envíos automáticos",
    descripcion:
      "Genera reportes en Excel del inventario y programa su envío periódico por correo a quien tú definas.",
  },
  {
    icon: Building2,
    titulo: "Sucursales y usuarios",
    descripcion:
      "Administra varias sucursales y controla qué ve y qué puede hacer cada usuario según su rol y permisos.",
  },
];

const CARD_HOVER =
  "border-border/60 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg";

export default function AyudaPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm">
          <LifeBuoy className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ayuda y soporte técnico</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Qué es AgroVence, cómo funciona y a dónde escribir si necesitas ayuda.
          </p>
        </div>
      </div>

      <Card className={CARD_HOVER}>
        <CardHeader>
          <CardTitle>¿Qué es AgroVence?</CardTitle>
          <CardDescription>
            Control multisucursal de caducidad de agroquímicos, con alertas por semáforo y reportes
            automatizados.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          AgroVence ayuda a distribuidores y bodegas de agroquímicos a saber, en todo momento, qué
          productos tienen en existencia, en qué lote y sucursal están, y qué tan cerca están de
          caducar. En vez de revisar manualmente cada anaquel, el sistema clasifica automáticamente
          cada lote por color (semáforo) según su fecha de caducidad y avisa cuando algo requiere
          atención, para poder rotar o dar salida al producto antes de que se pierda.
        </CardContent>
      </Card>

      <Card className={CARD_HOVER}>
        <CardHeader>
          <CardTitle>Módulos del sistema</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            {modulos.map((modulo) => (
              <div key={modulo.titulo} className="flex gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <modulo.icon className="size-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">{modulo.titulo}</p>
                  <p className="text-sm text-muted-foreground">{modulo.descripcion}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className={CARD_HOVER}>
        <CardHeader>
          <CardTitle>Contacto y soporte técnico</CardTitle>
          <CardDescription>¿Encontraste un problema o tienes dudas? Escríbenos.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Mail className="size-4" />
            </div>
            <div>
              <p className="font-medium">Correo de soporte</p>
              <a href={`mailto:${CORREO_SOPORTE}`} className="text-primary hover:underline">
                {CORREO_SOPORTE}
              </a>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <User className="size-4" />
            </div>
            <div>
              <p className="font-medium">Desarrollador</p>
              <p className="text-muted-foreground">{DESARROLLADOR}</p>
              <a
                href={WHATSAPP_DESARROLLADOR}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                <MessageCircle className="size-3.5" /> {TELEFONO_DESARROLLADOR_VISIBLE}
              </a>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
