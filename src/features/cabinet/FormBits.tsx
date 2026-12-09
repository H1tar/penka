"use client";
import { AnimatePresence, motion } from "motion/react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/app/kabinet/actions";
import { Button, type ButtonProps } from "@/ui/Button";

export function SubmitButton({ children, pendingText = "Ukládám…", ...rest }: ButtonProps & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" loading={pending} {...rest}>
      {pending ? pendingText : children}
    </Button>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  return (
    <AnimatePresence mode="wait">
      {state.message ? (
        <motion.p
          key={state.message + String(state.ok)}
          role={state.ok ? "status" : "alert"}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
          className={state.ok ? "rounded-[12px] bg-success-soft px-4 py-2 text-[14px] font-medium text-success" : "rounded-[12px] bg-danger-soft px-4 py-2 text-[14px] font-medium text-danger"}
        >
          {state.message}
        </motion.p>
      ) : null}
    </AnimatePresence>
  );
}
