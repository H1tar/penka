"use client";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

export function PhotoGallery({ ids }: { ids: string[] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {ids.map((id) => (
          <button key={id} type="button" onClick={() => setOpen(id)} className="tap aspect-[4/3] overflow-hidden rounded-[12px] bg-surface-2" aria-label="Zvětšit fotku">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/photos/${id}`} alt="Fotka od zákazníka" className="size-full object-cover" loading="lazy" />
          </button>
        ))}
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/80 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Fotka"
          >
            <motion.img
              src={`/api/photos/${open}`}
              alt="Fotka od zákazníka"
              className="max-h-full max-w-full rounded-[20px]"
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            />
            <button type="button" className="glass absolute right-4 top-4 flex size-11 items-center justify-center rounded-full text-[20px] text-text" aria-label="Zavřít">
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
