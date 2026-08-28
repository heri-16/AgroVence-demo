"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ArrowLeft, Loader2, Mail, MailCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { createClient, supabaseConfigurado } from "@/lib/supabase/client";
import { ResetPasswordCodeForm } from "@/components/auth/reset-password-code-form";

const forgotSchema = z.object({
  email: z.string().min(1, "Ingresa tu correo").email("Correo inválido"),
});

type ForgotValues = z.infer<typeof forgotSchema>;

export function ForgotPasswordForm() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [emailEnviado, setEmailEnviado] = React.useState<string | null>(null);

  const form = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotValues) {
    if (!supabaseConfigurado()) {
      toast.error("Supabase no está configurado", {
        description: "Agrega NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local.",
      });
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(values.email);
    setLoading(false);

    if (error) {
      toast.error("No se pudo enviar el código", { description: error.message });
      return;
    }

    setEmailEnviado(values.email);
  }

  if (emailEnviado) {
    return (
      <Card>
        <CardHeader className="items-center text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <MailCheck className="size-5" />
          </div>
          <CardTitle className="text-xl">Revisa tu correo</CardTitle>
          <CardDescription>
            Enviamos un código a{" "}
            <span className="font-medium text-foreground">{emailEnviado}</span>. Ingrésalo junto con
            tu nueva contraseña. Si no lo ves, revisa tu carpeta de spam o correo no deseado.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResetPasswordCodeForm
            email={emailEnviado}
            onVolver={() => setEmailEnviado(null)}
            onSuccess={() => {
              router.push("/dashboard");
              router.refresh();
            }}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Recuperar contraseña</CardTitle>
        <CardDescription>
          Ingresa tu correo y te enviaremos un código para restablecerla.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent>
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Correo electrónico</FormLabel>
                  <FormControl>
                    <Input placeholder="tucorreo@empresa.com" autoComplete="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : <Mail />}
              Enviar código
            </Button>
            <Link
              href="/login"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" /> Volver a iniciar sesión
            </Link>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
