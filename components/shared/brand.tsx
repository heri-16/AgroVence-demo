import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}

const sizes = {
  sm: { box: "size-7", text: "text-sm" },
  md: { box: "size-9", text: "text-base" },
  lg: { box: "size-11", text: "text-2xl" },
};

export function Brand({ size = "md", showTagline = false, className }: BrandProps) {
  const s = sizes[size];
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className={cn("relative shrink-0", s.box)}>
        <Image src="/logo.png" alt="AgroVence" fill priority className="object-contain" />
      </div>
      <div className="flex flex-col leading-none">
        <span className={cn("font-semibold tracking-tight", s.text)}>AgroVence</span>
        {showTagline && (
          <span className="text-xs text-muted-foreground mt-0.5">
            Control de caducidad agroquímica
          </span>
        )}
      </div>
    </div>
  );
}
