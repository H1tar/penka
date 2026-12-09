"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/** Mikroefekt značky: z tlačítka vyletí pár bublinek pěny. */
export function BubbleBurst({ burst }: { burst: number }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <span className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden>
      <AnimatePresence>
        {burst > 0 &&
          Array.from({ length: 7 }, (_, i) => {
            const x = (i - 3) * 14 + ((burst * 7 + i * 13) % 9) - 4;
            const size = 8 + ((burst + i * 5) % 4) * 4;
            return (
              <motion.span
                key={`${burst}-${i}`}
                className="absolute left-1/2 top-1/2 rounded-full border border-white/70 bg-[color-mix(in_srgb,var(--accent)_35%,white)]"
                style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }}
                initial={{ x: 0, y: 0, opacity: 0.9, scale: 0.4 }}
                animate={{ x, y: -48 - i * 8, opacity: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7 + i * 0.05, ease: [0.25, 0.1, 0.25, 1] }}
              />
            );
          })}
      </AnimatePresence>
    </span>
  );
}
