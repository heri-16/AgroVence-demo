"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Camera, KeyRound, Loader2, Trash2, User as UserIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { useNativePlatform } from "@/hooks/use-native-platform";
import { createClient } from "@/lib/supabase/client";
import { useUsuariosConectados } from "@/components/layout/presence-provider";
import { ROL_AVATAR_GRADIENT, ROL_BADGE_CLASSES, ROL_DOT_CLASSES, ROL_LABELS } from "@/lib/roles";
import type { Sucursal, Usuario } from "@/lib/types";

const FOTO_MAX_BYTES = 3 * 1024 * 1024;

const CARD_HOVER =
  "border-border/60 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg";

function iniciales(nombre: string) {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

const perfilSchema = z.object({
  nombre: z.string().min(2, "Ingresa un nombre"),
});

type PerfilValues = z.infer<typeof perfilSchema>;

interface PerfilClientProps {
  usuario: Usuario;
  sucursales: Sucursal[];
}

export function PerfilClient({ usuario, sucursales }: PerfilClientProps) {
  const router = useRouter();
  const esNativo = useNativePlatform();
  const [loading, setLoading] = React.useState(false);
  const [subiendoFoto, setSubiendoFoto] = React.useState(false);
  const [quitandoFoto, setQuitandoFoto] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const usuariosConectados = useUsuariosConectados();
  const enLinea = usuariosConectados.has(usuario.id);

  const form = useForm<PerfilValues>({
    resolver: zodResolver(perfilSchema),
    values: { nombre: usuario.nombre },
  });

  const sucursalesAsignadas = sucursales.filter((s) => usuario.sucursalIds.includes(s.id));

  async function subirFoto(archivo: File) {
    if (!archivo.type.startsWith("image/")) {
      toast.error("El archivo debe ser una imagen");
      return;
    }
    if (archivo.size > FOTO_MAX_BYTES) {
      toast.error("La imagen no puede pesar más de 3 MB");
      return;
    }

    setSubiendoFoto(true);
    const supabase = createClient();
    const extension = archivo.name.split(".").pop() || "jpg";
    const ruta = `${usuario.id}/${crypto.randomUUID()}.${extension}`;

    const { error: errorSubida } = await supabase.storage
      .from("avatars")
      .upload(ruta, archivo, { cacheControl: "3600", upsert: false });

    if (errorSubida) {
      setSubiendoFoto(false);
      toast.error("No se pudo subir la foto", { description: errorSubida.message });
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("avatars").getPublicUrl(ruta);

    const res = await fetch("/api/perfil", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: publicUrl }),
    });
    setSubiendoFoto(false);

    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: "Error desconocido" }));
      toast.error("No se pudo actualizar la foto de perfil", { description: error });
      return;
    }

    toast.success("Foto de perfil actualizada");
    router.refresh();
  }

  async function quitarFoto() {
    setQuitandoFoto(true);

    // Best effort: borra el archivo del bucket si se puede extraer su ruta
    // de la URL pública. Si falla, no bloquea quitar la foto del perfil.
    if (usuario.avatarUrl) {
      const ruta = usuario.avatarUrl.split("/avatars/")[1];
      if (ruta) {
        const supabase = createClient();
        await supabase.storage.from("avatars").remove([ruta]);
      }
    }

    const res = await fetch("/api/perfil", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: null }),
    });
    setQuitandoFoto(false);

    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: "Error desconocido" }));
      toast.error("No se pudo quitar la foto de perfil", { description: error });
      return;
    }

    toast.success("Foto de perfil eliminada");
    router.refresh();
  }

  async function onSubmit(values: PerfilValues) {
    setLoading(true);
    const res = await fetch("/api/perfil", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre: values.nombre }),
    });
    setLoading(false);

    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: "Error desconocido" }));
      toast.error("No se pudo actualizar el nombre", { description: error });
      return;
    }

    toast.success("Perfil actualizado");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm">
          <UserIcon className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mi perfil</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Tu información de cuenta.</p>
        </div>
      </div>

      <div className="grid max-w-2xl gap-4 sm:grid-cols-[auto_1fr] sm:items-start">
        <Card className={CARD_HOVER}>
          <CardContent className="flex flex-col items-center gap-3 py-6">
            <div className="relative">
              <Avatar className="size-16 shadow-sm ring-2 ring-background">
                <AvatarImage src={usuario.avatarUrl} alt={usuario.nombre} />
                <AvatarFallback
                  className={cn("text-lg font-semibold text-white", ROL_AVATAR_GRADIENT[usuario.rol])}
                >
                  {iniciales(usuario.nombre)}
                </AvatarFallback>
              </Avatar>
              {enLinea && (
                <span
                  title="Conectado"
                  className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-emerald-500 ring-2 ring-card"
                />
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const archivo = e.target.files?.[0];
                  e.target.value = "";
                  if (archivo) subirFoto(archivo);
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={subiendoFoto || quitandoFoto}
                title="Cambiar foto de perfil"
                className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full border bg-background shadow-sm transition-colors hover:bg-muted disabled:opacity-60"
              >
                {subiendoFoto ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Camera className="size-3.5" />
                )}
              </button>
              {usuario.avatarUrl && (
                <button
                  type="button"
                  onClick={quitarFoto}
                  disabled={subiendoFoto || quitandoFoto}
                  title="Quitar foto de perfil"
                  className="absolute -bottom-1 -left-1 flex size-6 items-center justify-center rounded-full border bg-background text-destructive shadow-sm transition-colors hover:bg-destructive/10 disabled:opacity-60"
                >
                  {quitandoFoto ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="size-3.5" />
                  )}
                </button>
              )}
            </div>
            <div className="text-center">
              <p className="font-semibold">{usuario.nombre}</p>
              <p className="text-sm text-muted-foreground">{usuario.email}</p>
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                ROL_BADGE_CLASSES[usuario.rol]
              )}
            >
              <span className={cn("size-1.5 rounded-full", ROL_DOT_CLASSES[usuario.rol])} />
              {ROL_LABELS[usuario.rol]}
            </span>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className={CARD_HOVER}>
            <CardHeader>
              <CardTitle className="text-lg">Información</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="nombre"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    disabled={loading}
                    className="bg-gradient-to-r from-primary to-emerald-600 shadow-sm transition-transform duration-200 hover:scale-105 hover:shadow-md active:scale-95"
                  >
                    {loading && <Loader2 className="animate-spin" />}
                    Guardar cambios
                  </Button>
                </form>
              </Form>

              <div className="space-y-1 border-t pt-4">
                <p className="text-sm font-medium">Sucursales asignadas</p>
                <p className="text-sm text-muted-foreground">
                  {sucursalesAsignadas.length === 0
                    ? "Todas las sucursales"
                    : sucursalesAsignadas.map((s) => s.nombre).join(", ")}
                </p>
              </div>
            </CardContent>
          </Card>

          {!esNativo && (
            <Card className={CARD_HOVER}>
              <CardContent className="flex items-center justify-between py-4">
                <div>
                  <p className="text-sm font-medium">Contraseña</p>
                  <p className="text-sm text-muted-foreground">
                    Cambia tu contraseña desde Configuración.
                  </p>
                </div>
                <Button variant="outline" asChild>
                  <Link href="/configuracion/seguridad">
                    <KeyRound /> Cambiar contraseña
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
