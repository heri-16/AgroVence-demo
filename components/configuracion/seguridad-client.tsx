"use client";

import * as React from "react";
import { KeyRound, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResetPasswordCodeForm } from "@/components/auth/reset-password-code-form";
import { createClient } from "@/lib/supabase/client";

interface SeguridadClientProps {
  email: string;
}

export function SeguridadClient({ email }: SeguridadClientProps) {
  const [loading, setLoading] = React.useState(false);
  const [codigoEnviado, setCodigoEnviado] = React.useState(false);

  async function handleEnviarCodigo() {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    setLoading(false);

    if (error) {
      toast.error("No se pudo enviar el código", { description: error.message });
      return;
    }
    setCodigoEnviado(true);
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Seguridad"
        description="Cambia la contraseña de tu propia cuenta."
        icon={KeyRound}
      />

      <Card className="max-w-md">
        <CardHeader>
          <CardTitle className="text-lg">Cambiar contraseña</CardTitle>
          <CardDescription>
            {codigoEnviado
              ? `Enviamos un código a ${email}. Ingrésalo junto con tu nueva contraseña. Si no lo ves, revisa tu carpeta de spam o correo no deseado.`
              : `Te enviaremos un código de confirmación a ${email} para verificar el cambio.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {codigoEnviado ? (
            <ResetPasswordCodeForm
              email={email}
              onVolver={() => setCodigoEnviado(false)}
              onSuccess={() => setCodigoEnviado(false)}
            />
          ) : (
            <Button onClick={handleEnviarCodigo} disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : <Mail />}
              Enviar código
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
