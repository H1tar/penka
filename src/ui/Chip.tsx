"use client";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}
/** Přepínací „pilulka“ – výběr kategorie, dne, času. */
export function Chip({ selected, className, children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "tap min-h-11 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap",
        selected ? "bg-primary text-on-primary" : "bg-surface text-text border-[0.5px] border-border",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
