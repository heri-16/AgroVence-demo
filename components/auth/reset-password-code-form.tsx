"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ArrowLeft, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { createClient } from "@/lib/supabase/client";

const resetSchema = z
  .object({
    codigo: z.string().min(6, "Ingresa el código completo"),
    password: z.string().min(6, "Mínimo 6 caracteres"),
    confirmPassword: z.string().min(6, "Mínimo 6 caracteres"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

type ResetValues = z.infer<typeof resetSchema>;

interface ResetPasswordCodeFormProps {
  /** Correo al que se envió el código (con `auth.resetPasswordForEmail`, ver caller). */
  email: string;
  /** Se llama tras actualizar la contraseña exitosamente. */
  onSuccess: () => void;
  /** "Volver" opcional: se omite si no aplica (p. ej. ya logueado, cambiando su propia contraseña). */
  onVolver?: () => void;
}

/**
 * Paso 2 del flujo de recuperación/cambio de contraseña por Supabase Auth
 * OTP nativo: código de 6 dígitos enviado por correo + nueva contraseña.
 * Compartido entre "olvidé mi contraseña" (forgot-password-form.tsx) y el
 * cambio de contraseña logueado (configuracion/seguridad).
 */
export function ResetPasswordCodeForm({ email, onSuccess, onVolver }: ResetPasswordCodeFormProps) {
  const [loading, setLoading] = React.useState(false);
  const [reenviando, setReenviando] = React.useState(false);

  const form = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { codigo: "", password: "", confirmPassword: "" },
  });

  async function onSubmit(values: ResetValues) {
    setLoading(true);
    const supabase = createClient();
    const { error: otpError } = await supabase.auth.verifyOtp({
      email,
      token: values.codigo,
      type: "recovery",
    });

    if (otpError) {
      setLoading(false);
      toast.error("Código inválido", { description: otpError.message });
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({ password: values.password });
    setLoading(false);

    if (updateError) {
      toast.error("No se pudo actualizar la contraseña", { description: updateError.message });
      return;
    }

    toast.success("Contraseña actualizada");
    form.reset();
    onSuccess();
  }

  async function handleReenviar() {
    setReenviando(true);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    setReenviando(false);

    if (error) {
      toast.error("No se pudo reenviar el código", { description: error.message });
      return;
    }
    toast.success("Código reenviado");
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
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
        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nueva contraseña</FormLabel>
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
        <div className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : <KeyRound />}
            Restablecer contraseña
          </Button>
          <div className="flex w-full items-center justify-between text-sm">
            {onVolver ? (
              <button
                type="button"
                onClick={onVolver}
                className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" /> Volver
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={handleReenviar}
              disabled={reenviando}
              className="text-primary hover:underline disabled:opacity-50"
            >
              {reenviando ? "Reenviando..." : "Reenviar código"}
            </button>
          </div>
        </div>
      </form>
    </Form>
  );
}
