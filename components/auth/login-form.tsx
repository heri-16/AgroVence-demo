"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ArrowLeft, KeyRound, Loader2, LogIn, MailCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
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

const loginSchema = z.object({
  email: z.string().min(1, "Ingresa tu correo").email("Correo inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
  recordarme: z.boolean().optional(),
});

type LoginValues = z.infer<typeof loginSchema>;

const codigoSchema = z.object({
  codigo: z.string().min(6, "Ingresa el código completo"),
});

type CodigoValues = z.infer<typeof codigoSchema>;

function esErrorEmailNoConfirmado(error: { code?: string; message: string }): boolean {
  return error.code === "email_not_confirmed" || /email not confirmed/i.test(error.message);
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = React.useState(false);
  const [reenviando, setReenviando] = React.useState(false);
  const [emailPendiente, setEmailPendiente] = React.useState<string | null>(null);

  // Si venimos de /register recién creando la cuenta, saltamos directo a
  // pedir el código en vez de obligar a intentar iniciar sesión primero.
  React.useEffect(() => {
    const confirmar = searchParams.get("confirmar");
    if (confirmar) setEmailPendiente(confirmar);
  }, [searchParams]);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", recordarme: true },
  });

  const codigoForm = useForm<CodigoValues>({
    resolver: zodResolver(codigoSchema),
    defaultValues: { codigo: "" },
  });

  async function onSubmit(values: LoginValues) {
    if (!supabaseConfigurado()) {
      toast.error("Supabase no está configurado", {
        description: "Agrega NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local.",
      });
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });
    setLoading(false);

    if (error) {
      if (esErrorEmailNoConfirmado(error)) {
        setEmailPendiente(values.email);
        toast.info("Confirma tu cuenta", {
          description: "Te enviamos un código de confirmación a tu correo. Revisa también spam.",
        });
        return;
      }
      toast.error("No se pudo iniciar sesión", { description: error.message });
      return;
    }

    toast.success("Bienvenido de nuevo", {
      description: `Sesión iniciada como ${values.email}`,
    });
    router.push("/dashboard");
    router.refresh();
  }

  async function onSubmitCodigo(values: CodigoValues) {
    if (!emailPendiente) return;
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({
      email: emailPendiente,
      token: values.codigo,
      type: "signup",
    });
    setLoading(false);

    if (error) {
      toast.error("Código inválido", { description: error.message });
      return;
    }

    toast.success("Cuenta confirmada", { description: "Bienvenido a AgroVence." });
    router.push("/dashboard");
    router.refresh();
  }

  async function handleReenviar() {
    if (!emailPendiente) return;
    setReenviando(true);
    const supabase = createClient();
    const { error } = await supabase.auth.resend({ type: "signup", email: emailPendiente });
    setReenviando(false);

    if (error) {
      toast.error("No se pudo reenviar el código", { description: error.message });
      return;
    }
    toast.success("Código reenviado");
  }

  if (emailPendiente) {
    return (
      <Card>
        <CardHeader className="items-center text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <MailCheck className="size-5" />
          </div>
          <CardTitle className="text-xl">Confirma tu cuenta</CardTitle>
          <CardDescription>
            Ingresa el código que enviamos a{" "}
            <span className="font-medium text-foreground">{emailPendiente}</span>. Solo se pide la
            primera vez. Si no lo ves, revisa tu carpeta de spam o correo no deseado.
          </CardDescription>
        </CardHeader>
        <Form {...codigoForm}>
          <form onSubmit={codigoForm.handleSubmit(onSubmitCodigo)}>
            <CardContent>
              <FormField
                control={codigoForm.control}
                name="codigo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Código de confirmación</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Código del correo"
                        inputMode="numeric"
                        maxLength={12}
                        autoComplete="one-time-code"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="animate-spin" /> : <KeyRound />}
                Confirmar
              </Button>
              <div className="flex w-full items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={() => setEmailPendiente(null)}
                  className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="size-3.5" /> Volver
                </button>
                <button
                  type="button"
                  onClick={handleReenviar}
                  disabled={reenviando}
                  className="text-primary hover:underline disabled:opacity-50"
                >
                  {reenviando ? "Reenviando..." : "Reenviar código"}
                </button>
              </div>
            </CardFooter>
          </form>
        </Form>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Iniciar sesión</CardTitle>
        <CardDescription>Ingresa tus credenciales para acceder a tu cuenta.</CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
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
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Contraseña</FormLabel>
                    <Link
                      href="/forgot-password"
                      className="text-xs text-primary hover:underline"
                    >
                      ¿Olvidaste tu contraseña?
                    </Link>
                  </div>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      autoComplete="current-password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="recordarme"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center gap-2 space-y-0">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormLabel className="font-normal text-muted-foreground">
                    Mantener sesión iniciada
                  </FormLabel>
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : <LogIn />}
              Iniciar sesión
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              ¿No tienes cuenta?{" "}
              <Link href="/register" className="text-primary hover:underline">
                Regístrate
              </Link>
            </p>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
