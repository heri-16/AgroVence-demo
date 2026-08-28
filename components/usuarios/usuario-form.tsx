"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { z } from "zod";
import { Building2, Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { ROL_LABELS } from "@/lib/roles";
import { GRUPOS_PERMISOS, PERMISOS, PERMISOS_POR_ROL, PERMISOS_SOLO_SUPERVISOR } from "@/lib/permisos";
import { useSucursales } from "@/components/layout/sucursales-provider";
import { useSesion } from "@/components/layout/session-provider";
import type { Rol, Usuario } from "@/lib/types";

/** Estos roles solo pueden tener asignada una sucursal; solo supervisor puede tener varias. */
const ROLES_SUCURSAL_UNICA: Rol[] = ["admin", "almacenista"];

const usuarioBaseSchema = z.object({
  nombre: z.string().min(2, "Ingresa el nombre completo"),
  email: z.string().min(1, "Ingresa un correo").email("Correo inválido"),
  password: z.string().optional(),
  rol: z.enum(["admin", "supervisor", "almacenista"]),
  sucursalIds: z.array(z.string()).min(1, "Selecciona al menos una sucursal"),
  permisos: z.array(z.string()),
  activo: z.boolean(),
});

export type UsuarioFormValues = z.infer<typeof usuarioBaseSchema>;

function buildUsuarioSchema(isEdit: boolean) {
  return usuarioBaseSchema.superRefine((data, ctx) => {
    if (!isEdit && (!data.password || data.password.length < 6)) {
      ctx.addIssue({ code: "custom", message: "Mínimo 6 caracteres", path: ["password"] });
    }
    if (ROLES_SUCURSAL_UNICA.includes(data.rol) && data.sucursalIds.length > 1) {
      ctx.addIssue({
        code: "custom",
        message: "Este rol solo puede tener una sucursal asignada",
        path: ["sucursalIds"],
      });
    }
  });
}

interface UsuarioFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  usuario?: Usuario | null;
  onSubmit: (values: UsuarioFormValues) => void | Promise<void>;
}

function toDefaultValues(usuario?: Usuario | null): UsuarioFormValues {
  if (!usuario) {
    return {
      nombre: "",
      email: "",
      password: "",
      rol: "almacenista",
      sucursalIds: [],
      permisos: [...PERMISOS_POR_ROL.almacenista],
      activo: true,
    };
  }
  return {
    nombre: usuario.nombre,
    email: usuario.email,
    password: "",
    // "invitado" ya no se ofrece; si por algún caso viejo un usuario lo tuviera, el
    // <Select> simplemente no tendrá esa opción y habrá que reasignarle un rol.
    rol: usuario.rol as UsuarioFormValues["rol"],
    sucursalIds: usuario.sucursalIds,
    permisos: usuario.permisos,
    activo: usuario.activo,
  };
}

export function UsuarioForm({ open, onOpenChange, usuario, onSubmit }: UsuarioFormProps) {
  const sucursales = useSucursales();
  const { usuario: creador, sucursalesDisponibles: sucursalesDelCreador } = useSesion();
  const [loading, setLoading] = React.useState(false);
  const [passwordVisible, setPasswordVisible] = React.useState(false);
  const isEdit = !!usuario;
  const schema = React.useMemo(() => buildUsuarioSchema(isEdit), [isEdit]);

  // Solo un supervisor puede crear otro supervisor; un administrador solo
  // ofrece administrador/almacenista. Si se está editando un usuario que ya
  // tenía un rol fuera de esa lista (caso raro), se incluye para no dejar el
  // <Select> sin opción seleccionada.
  const creadorEsSupervisor = creador.rol === "supervisor";
  const ROLES: Rol[] = React.useMemo(() => {
    const base: Rol[] = creadorEsSupervisor ? ["supervisor", "admin", "almacenista"] : ["admin", "almacenista"];
    if (usuario && !base.includes(usuario.rol)) return [...base, usuario.rol];
    return base;
  }, [creadorEsSupervisor, usuario]);

  // Un administrador solo administra su propia sucursal: el usuario que crea
  // queda fijo ahí, sin poder elegir ni ver otras. Solo el supervisor elige.
  const miSucursal = sucursalesDelCreador[0] ?? null;
  const sucursalBloqueadaPorCreador = !creadorEsSupervisor;

  const form = useForm<UsuarioFormValues>({
    resolver: zodResolver(schema) as Resolver<UsuarioFormValues>,
    values: toDefaultValues(usuario),
  });

  const rol = form.watch("rol");
  const sucursalIds = form.watch("sucursalIds");
  const permisos = form.watch("permisos");
  const sucursalUnica = ROLES_SUCURSAL_UNICA.includes(rol);
  const esSupervisor = rol === "supervisor";
  // Nadie puede desactivarse a sí mismo (ver RLS en usuarios_update).
  const editandoAUnoMismo = isEdit && usuario?.id === creador.id;

  React.useEffect(() => {
    if (!open || !sucursalBloqueadaPorCreador) return;
    form.setValue("sucursalIds", miSucursal ? [miSucursal.id] : [], { shouldValidate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, sucursalBloqueadaPorCreador, miSucursal?.id]);

  function handleRolChange(nuevoRol: UsuarioFormValues["rol"]) {
    form.setValue("rol", nuevoRol);
    if (!isEdit) {
      form.setValue("permisos", [...PERMISOS_POR_ROL[nuevoRol]], { shouldValidate: true });
    }
    if (sucursalBloqueadaPorCreador) return;
    if (ROLES_SUCURSAL_UNICA.includes(nuevoRol) && sucursalIds.length > 1) {
      form.setValue("sucursalIds", [sucursalIds[0]], { shouldValidate: true });
    }
  }

  function handleToggleSucursal(id: string, checked: boolean) {
    if (sucursalUnica) {
      // Roles de sucursal única se comportan como un radio: elegir otra
      // reemplaza la selección en vez de sumarla.
      if (checked) form.setValue("sucursalIds", [id], { shouldValidate: true });
      return;
    }
    const next = checked ? [...sucursalIds, id] : sucursalIds.filter((sid) => sid !== id);
    form.setValue("sucursalIds", next, { shouldValidate: true });
  }

  async function handleSubmit(values: UsuarioFormValues) {
    setLoading(true);
    // Autocorrige por si el usuario ya tenía permisos incompletos guardados
    // de antes (ej. de cuando se creó): supervisor siempre se guarda con
    // todos, sin importar lo que traiga el estado del form.
    const valoresFinales =
      values.rol === "supervisor"
        ? { ...values, permisos: [...PERMISOS_POR_ROL.supervisor] }
        : {
            ...values,
            permisos: values.permisos.filter(
              (p) => !(PERMISOS_SOLO_SUPERVISOR as readonly string[]).includes(p)
            ),
          };
    await onSubmit(valoresFinales);
    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar usuario" : "Nuevo usuario"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Actualiza el rol, permisos y sucursales asignadas a este usuario."
              : "Crea un nuevo usuario con su correo, contraseña, rol y permisos."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="nombre"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre completo</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej. Ana Torres" {...field} />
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
                    <Input placeholder="correo@empresa.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {!isEdit && (
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contraseña</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={passwordVisible ? "text" : "password"}
                          placeholder="Mínimo 6 caracteres"
                          className="pr-9"
                          {...field}
                        />
                        <button
                          type="button"
                          onClick={() => setPasswordVisible((v) => !v)}
                          className="absolute inset-y-0 right-0 flex items-center px-2.5 text-muted-foreground hover:text-foreground"
                          aria-label={passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                        >
                          {passwordVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                      </div>
                    </FormControl>
                    <p className="text-xs text-muted-foreground">
                      Compártela con el usuario por el medio que prefieras; deberá confirmar su
                      correo con un código la primera vez que inicie sesión.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="rol"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rol</FormLabel>
                  <Select
                    onValueChange={(v) => handleRolChange(v as UsuarioFormValues["rol"])}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ROLES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {ROL_LABELS[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="sucursalIds"
              render={() => (
                <FormItem>
                  <FormLabel>Sucursales asignadas</FormLabel>
                  {sucursalBloqueadaPorCreador ? (
                    <div className="flex h-9 items-center gap-2 rounded-md border bg-muted/40 px-3 text-sm text-muted-foreground">
                      <Building2 className="size-4" />
                      {miSucursal?.nombre ?? "Sin sucursal asignada"}
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-muted-foreground">
                        {sucursalUnica
                          ? "Este rol solo puede tener una sucursal."
                          : "Supervisor puede tener varias sucursales."}
                      </p>
                      <div className="grid grid-cols-2 gap-2 rounded-md border p-3">
                        {sucursales.map((s) => {
                          const checked = sucursalIds.includes(s.id);
                          return (
                            <label key={s.id} className="flex items-center gap-2 text-sm">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(v) => handleToggleSucursal(s.id, v === true)}
                              />
                              {s.nombre}
                            </label>
                          );
                        })}
                      </div>
                    </>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="permisos"
              render={() => (
                <FormItem>
                  <FormLabel>Permisos de acceso</FormLabel>
                  <p className="text-xs text-muted-foreground">
                    {esSupervisor
                      ? "Supervisor siempre tiene todo activado; no se puede restringir."
                      : "Qué partes de la app puede ver y usar este usuario, además de su rol."}
                  </p>
                  <div className="space-y-3 rounded-md border p-3">
                    {GRUPOS_PERMISOS.map((grupo) => {
                      const permisosDelGrupo = PERMISOS.filter(
                        (p) =>
                          p.grupo === grupo &&
                          // "Gestionar sucursales" no aplica fuera de supervisor: ni admin ni
                          // almacenista administran sucursales, así que ni se muestra.
                          (esSupervisor || !(PERMISOS_SOLO_SUPERVISOR as readonly string[]).includes(p.clave))
                      );
                      if (permisosDelGrupo.length === 0) return null;
                      return (
                        <div key={grupo} className="space-y-1.5">
                          <p className="text-xs font-medium text-muted-foreground">{grupo}</p>
                          <div className="grid grid-cols-2 gap-2">
                            {permisosDelGrupo.map((p) => {
                              const activo = esSupervisor || permisos.includes(p.clave);
                              return (
                                <label key={p.clave} className="flex items-center gap-2 text-sm">
                                  <Switch
                                    checked={activo}
                                    disabled={esSupervisor}
                                    onCheckedChange={(v) => {
                                      const next = v
                                        ? [...permisos, p.clave]
                                        : permisos.filter((clave) => clave !== p.clave);
                                      form.setValue("permisos", next, { shouldValidate: true });
                                    }}
                                  />
                                  {p.label}
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="activo"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-md border px-3 py-2">
                  <div className="space-y-0.5">
                    <FormLabel>Usuario activo</FormLabel>
                    <p className="text-xs text-muted-foreground">
                      {editandoAUnoMismo
                        ? "No puedes desactivarte a ti mismo."
                        : "Los usuarios inactivos no pueden iniciar sesión."}
                    </p>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      disabled={editandoAUnoMismo}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="animate-spin" />}
                {isEdit ? "Guardar cambios" : "Crear usuario"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
