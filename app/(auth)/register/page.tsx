import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, ArrowLeft } from "lucide-react";
import { RegisterForm } from "@/components/auth/register-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSucursales } from "@/lib/supabase/queries";

export const metadata: Metadata = { title: "Crear cuenta — AgroVence" };

export default async function RegisterPage() {
  const sucursales = await getSucursales();
  // El registro abierto solo existe para la primera persona (se vuelve
  // "supervisor" y da de alta la empresa + sucursal matriz). En cuanto eso ya
  // pasó, se cierra: los demás usuarios los crea el supervisor/admin desde
  // Usuarios dentro de la app.
  const registroAbierto = sucursales.length === 0;

  if (!registroAbierto) {
    return (
      <Card>
        <CardHeader className="items-center text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ShieldCheck className="size-5" />
          </div>
          <CardTitle className="text-xl">Registro cerrado</CardTitle>
          <CardDescription>
            Esta empresa ya tiene una cuenta configurada. Pide a tu supervisor o administrador que
            te cree un usuario desde AgroVence.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button variant="outline" className="w-full" asChild>
            <Link href="/login">
              <ArrowLeft /> Ir a iniciar sesión
            </Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return <RegisterForm />;
}
