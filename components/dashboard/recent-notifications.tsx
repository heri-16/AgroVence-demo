import Link from "next/link";
import { Bell } from "lucide-react";
import { formatDistanceToNow, parseISO } from "date-fns";
import { es } from "date-fns/locale";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { AlertDot } from "@/components/shared/alert-badge";
import type { Notificacion } from "@/lib/types";
import { cn } from "@/lib/utils";

interface RecentNotificationsProps {
  notificaciones: Notificacion[];
}

export function RecentNotifications({ notificaciones }: RecentNotificationsProps) {
  const sinLeer = notificaciones.filter((n) => !n.leida).length;

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Bell className="size-4" />
            {sinLeer > 0 && (
              <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground ring-2 ring-card">
                {sinLeer}
              </span>
            )}
          </div>
          <CardTitle className="text-base">Notificaciones recientes</CardTitle>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/notificaciones">Ver todo</Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-1">
        {notificaciones.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="Sin notificaciones"
            description="Los cambios de estado de tus lotes aparecerán aquí."
          />
        ) : (
          notificaciones.map((n) => (
            <div
              key={n.id}
              className={cn(
                "flex items-start gap-3 rounded-lg px-2 py-2 -mx-2 transition-colors hover:bg-muted/50",
                !n.leida && "bg-muted/40"
              )}
            >
              <AlertDot color={n.colorNuevo} className="mt-1.5" />
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-snug">{n.mensaje}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatDistanceToNow(parseISO(n.fecha), { addSuffix: true, locale: es })}
                </p>
              </div>
              {!n.leida && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
