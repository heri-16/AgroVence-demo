import Link from "next/link";
import { Sprout } from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { FieldScene } from "@/components/auth/field-scene";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[#123821]">
        <FieldScene />
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute top-6 left-6 hidden items-center gap-2 rounded-full border border-white/15 bg-black/20 px-4 py-2 text-xs font-medium text-white/85 backdrop-blur-sm sm:flex"
      >
        <Sprout className="size-3.5" />
        Control de caducidad agroquímica en campo
      </div>

      <Link href="/login" className="relative z-10 mb-8">
        <Brand size="lg" showTagline className="[&_span]:text-white [&_span.text-muted-foreground]:text-white/70" />
      </Link>
      <div className="relative z-10 w-full max-w-sm">{children}</div>
      <p className="relative z-10 mt-8 text-center text-xs text-white/70">
        © {new Date().getFullYear()} AgroVence. Todos los derechos reservados.
      </p>
    </div>
  );
}
