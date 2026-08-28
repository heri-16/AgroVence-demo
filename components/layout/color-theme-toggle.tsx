"use client";

import * as React from "react";
import { Check, Palette } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useColorTheme } from "@/hooks/use-color-theme";
import { COLOR_THEMES } from "@/lib/color-theme";

export function ColorThemeToggle() {
  const { colorTheme, setColorTheme } = useColorTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Cambiar paleta de color">
          <Palette className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel>Paleta de color</DropdownMenuLabel>
        {COLOR_THEMES.map((t) => (
          <DropdownMenuItem key={t.id} onClick={() => setColorTheme(t.id)}>
            <span
              className="size-3.5 shrink-0 rounded-full border border-black/10"
              style={{ backgroundColor: t.swatch }}
            />
            {t.label}
            {colorTheme === t.id && <Check className="ml-auto size-3.5" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
