import type { Metadata } from "next";
import { Download, Mail, Monitor, Smartphone } from "lucide-react";
import { Brand } from "@/components/shared/brand";

export const metadata: Metadata = { title: "Descarga la app — AgroVence" };

const CORREO_SOPORTE = "agrovencesistema@gmail.com";

function BotonDescarga({ href, label }: { href?: string; label: string }) {
  if (!href) {
    return (
      <span className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white/50">
        Próximamente
      </span>
    );
  }

  return (
    <a
      href={href}
      download
      className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-[#123821] transition-transform hover:scale-[1.04]"
    >
      <Download className="size-3.5" /> {label}
    </a>
  );
}

export default function DescargaAppPage() {
  const exeUrl = process.env.DOWNLOAD_EXE_URL;
  const apkUrl = process.env.DOWNLOAD_APK_URL;

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center gap-8 bg-[#123821] px-4 py-10 text-white">
      <Brand size="lg" className="[&_span]:text-white [&_span.text-muted-foreground]:text-white/70" />

      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-black/25 p-6 text-center backdrop-blur-sm">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-white/10">
          <Download className="size-6" />
        </div>
        <h1 className="text-xl font-bold tracking-tight">Descarga la app de AgroVence</h1>
        <p className="mt-2 text-sm text-white/70">
          Por seguridad, AgroVence solo se usa desde la aplicación de escritorio o móvil — no está
          disponible en el navegador.
        </p>

        <div className="mt-6 flex flex-col gap-3 text-left">
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-4 py-3">
            <Monitor className="size-5 shrink-0 text-white/70" />
            <div className="flex-1">
              <p className="text-sm font-medium">Windows</p>
              <p className="text-xs text-white/60">Instalador de escritorio (.exe)</p>
            </div>
            <BotonDescarga href={exeUrl} label="Descargar" />
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-4 py-3">
            <Smartphone className="size-5 shrink-0 text-white/70" />
            <div className="flex-1">
              <p className="text-sm font-medium">Android</p>
              <p className="text-xs text-white/60">Aplicación móvil (.apk)</p>
            </div>
            <BotonDescarga href={apkUrl} label="Descargar" />
          </div>
        </div>

        <a
          href={`mailto:${CORREO_SOPORTE}`}
          className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white/80 transition-colors hover:bg-white/5"
        >
          <Mail className="size-4" /> ¿Problemas para descargar? Escríbenos
        </a>
      </div>
    </div>
  );
}
