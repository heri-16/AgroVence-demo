import type { Rol } from "@/lib/types";

export const ROL_LABELS: Record<Rol, string> = {
  admin: "Administrador",
  supervisor: "Supervisor",
  almacenista: "Almacenista",
  invitado: "Invitado",
};

export const ROL_BADGE_CLASSES: Record<Rol, string> = {
  admin:
    "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-400 dark:border-violet-500/30",
  supervisor:
    "bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-400 dark:border-sky-500/30",
  almacenista:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-500/15 dark:text-slate-400 dark:border-slate-500/30",
  invitado:
    "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30",
};

/** Punto sólido del mismo tono que ROL_BADGE_CLASSES, para el badge de rol y el avatar. */
export const ROL_DOT_CLASSES: Record<Rol, string> = {
  admin: "bg-violet-500",
  supervisor: "bg-sky-500",
  almacenista: "bg-slate-400",
  invitado: "bg-amber-500",
};

/** Fondo degradado por rol, mismo tono que ROL_BADGE_CLASSES/ROL_DOT_CLASSES — usado en el avatar. */
export const ROL_AVATAR_GRADIENT: Record<Rol, string> = {
  admin: "bg-gradient-to-br from-violet-500 to-purple-600",
  supervisor: "bg-gradient-to-br from-sky-500 to-blue-600",
  almacenista: "bg-gradient-to-br from-slate-400 to-slate-600",
  invitado: "bg-gradient-to-br from-amber-400 to-orange-500",
};
