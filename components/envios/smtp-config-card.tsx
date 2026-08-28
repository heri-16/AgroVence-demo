"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ExternalLink, KeyRound, Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { ConfiguracionSmtp } from "@/lib/types";

const URL_CLAVES_APP_GOOGLE = "https://myaccount.google.com/apppasswords";

interface SmtpConfigCardProps {
  smtp: ConfiguracionSmtp | null;
}

export function SmtpConfigCard({ smtp }: SmtpConfigCardProps) {
  const router = useRouter();
  const [usuario, setUsuario] = React.useState(smtp?.usuario ?? "");
  const [clave, setClave] = React.useState("");
  const [guardando, setGuardando] = React.useState(false);

  const configurado = !!smtp?.claveConfigurada;
  const [abierto, setAbierto] = React.useState(!configurado);

  async function handleGuardar() {
    if (!usuario.trim()) {
      toast.error("Ingresa tu correo de Gmail");
      return;
    }
    if (!configurado && !clave.trim()) {
      toast.error("Ingresa la clave de aplicación generada en Google");
      return;
    }

    setGuardando(true);
    const supabase = createClient();
    const datos: { id: number; host: string; puerto: number; usuario: string; clave?: string } = {
      id: 1,
      host: "smtp.gmail.com",
      puerto: 465,
      usuario: usuario.trim(),
    };
    if (clave.trim()) datos.clave = clave.trim();

    const { error } = await supabase.from("configuracion_smtp").upsert(datos);
    setGuardando(false);

    if (error) {
      toast.error("No se pudo guardar la configuración SMTP", { description: error.message });
      return;
    }

    toast.success("Configuración SMTP guardada");
    setClave("");
    setAbierto(false);
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-base">Cuenta de Gmail para envíos</CardTitle>
              <Badge variant={configurado ? "default" : "outline"}>
                {configurado ? "Configurada" : "Sin configurar"}
              </Badge>
            </div>
            <CardDescription className="mt-1.5">
              Se usa para enviar el correo de prueba y los reportes automáticos.
            </CardDescription>
          </div>
          <ChevronDown
            className={cn("size-4 shrink-0 text-muted-foreground transition-transform", abierto && "rotate-180")}
          />
        </button>
      </CardHeader>
      {abierto && (
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Correo de Gmail</Label>
              <Input
                type="email"
                placeholder="tucuenta@gmail.com"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Clave de aplicación</Label>
              <Input
                type="password"
                placeholder={configurado ? "••••••••••••••••" : "Pégala aquí"}
                value={clave}
                onChange={(e) => setClave(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={handleGuardar} disabled={guardando}>
              {guardando ? <Loader2 className="animate-spin" /> : <Save />}
              Guardar
            </Button>
            <Button type="button" variant="outline" asChild>
              <a href={URL_CLAVES_APP_GOOGLE} target="_blank" rel="noopener noreferrer">
                <KeyRound /> Generar clave en Google <ExternalLink className="size-3.5" />
              </a>
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            En esa página de Google: crea una clave de aplicación (requiere tener activada la
            verificación en dos pasos), copia el código de 16 caracteres y pégalo arriba.
          </p>
        </CardContent>
      )}
    </Card>
  );
}
