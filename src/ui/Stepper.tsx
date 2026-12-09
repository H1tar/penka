"use client";
import { cn } from "@/lib/cn";

interface Props {
  value: number;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
  label: string;
}
export function Stepper({ value, min = 1, max = 50, onChange, label }: Props) {
  const btn = "tap flex size-11 items-center justify-center rounded-full text-[20px] font-semibold disabled:opacity-40";
  return (
    <div className="flex items-center gap-1 rounded-full bg-surface-2 p-0" role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="Ubrat">
        −
      </button>
      <output className={cn("tabular w-8 text-center text-[17px] font-semibold")} aria-live="polite">
        {value}
      </output>
      <button type="button" className={btn} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="Přidat">
        +
      </button>
    </div>
  );
}
