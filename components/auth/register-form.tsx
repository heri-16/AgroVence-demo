"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2, UserPlus } from "lucide-react";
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

// Este formulario solo se muestra la primera vez (ver /register/page.tsx: se
// cierra en cuanto exista al menos una sucursal). Registra la empresa + su
// sucursal matriz, y esa primera cuenta se vuelve "supervisor" (ver el
// trigger handle_new_user en supabase/schema.sql). Todos los demás usuarios
// los crea el supervisor/admin desde Usuarios dentro de la app — no hay
// autorregistro para nadie más.
const registerSchema = z
  .object({
    nombre: z.string().min(2, "Ingresa tu nombre completo"),
    email: z.string().min(1, "Ingresa tu correo").email("Correo inválido"),
    empresa: z.string().min(2, "Ingresa el nombre de tu empresa"),
    sucursalNombre: z.string().min(2, "Ingresa el nombre de tu sucursal matriz"),
    password: z.string().min(6, "Mínimo 6 caracteres"),
    confirmPassword: z.string().min(6, "Mínimo 6 caracteres"),
    aceptaTerminos: z.boolean().refine((v) => v === true, {
      message: "Debes aceptar los términos y condiciones",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      nombre: "",
      email: "",
      empresa: "",
      sucursalNombre: "",
      password: "",
      confirmPassword: "",
      aceptaTerminos: false,
    },
  });

  async function onSubmit(values: RegisterValues) {
    if (!supabaseConfigurado()) {
      toast.error("Supabase no está configurado", {
        description: "Agrega NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local.",
      });
      return;
    }
    setLoading(true);
    const supabase = createClient();
    // El trigger public.handle_new_user (ver supabase/schema.sql) crea la fila
    // en `usuarios` (rol "supervisor", primer usuario) y la sucursal matriz a
    // partir de estos metadatos.
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: { nombre: values.nombre, empresa: values.empresa, sucursal_nombre: values.sucursalNombre },
      },
    });
    setLoading(false);

    if (error) {
      toast.error("No se pudo crear la cuenta", { description: error.message });
      return;
    }

    if (data.session) {
      toast.success("Cuenta creada", {
        description: `Te damos la bienvenida a AgroVence, ${values.nombre}.`,
      });
      router.push("/dashboard");
      router.refresh();
    } else {
      toast.success("Cuenta creada", {
        description:
          "Revisa tu correo (y la carpeta de spam): te enviamos un código para confirmar tu cuenta al iniciar sesión.",
      });
      router.push(`/login?confirmar=${encodeURIComponent(values.email)}`);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Crear cuenta</CardTitle>
        <CardDescription>
          Registra tu empresa como el primer usuario (supervisor). Los demás usuarios los crearás
          tú desde la app.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="nombre"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre completo</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej. Ana Torres" autoComplete="name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
              name="empresa"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de la empresa</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej. Agroquímicos del Valle" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sucursalNombre"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sucursal matriz</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej. Matriz" {...field} />
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    Podrás agregar más sucursales después desde Administración → Sucursales.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contraseña</FormLabel>
                    <FormControl>
                      <Input type="password" autoComplete="new-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirmar</FormLabel>
                    <FormControl>
                      <Input type="password" autoComplete="new-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="aceptaTerminos"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start gap-2 space-y-0">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel className="font-normal text-muted-foreground">
                      Acepto los términos y condiciones y el aviso de privacidad
                    </FormLabel>
                    <FormMessage />
                  </div>
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : <UserPlus />}
              Crear cuenta
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              ¿Ya tienes cuenta?{" "}
              <Link href="/login" className="text-primary hover:underline">
                Inicia sesión
              </Link>
            </p>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
