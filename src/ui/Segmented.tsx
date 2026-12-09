"use client";
import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/cn";

interface Props<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}
/** Segmentový přepínač ve stylu iOS s plynulým „jezdcem“. */
export function Segmented<T extends string>({ label, value, options, onChange }: Props<T>) {
  const layoutId = useId();
  return (
    <div role="radiogroup" aria-label={label} className="flex w-full gap-1 rounded-[12px] bg-surface-2 p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn("relative min-h-10 flex-1 rounded-[8px] px-2 text-[14px] font-semibold transition-colors duration-300", active ? "text-text" : "text-muted")}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-[8px] bg-surface shadow-[0_2px_8px_rgba(0,0,0,0.12)]"
                transition={{ type: "spring", stiffness: 500, damping: 36 }}
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
