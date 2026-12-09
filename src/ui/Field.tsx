import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const control =
  "w-full min-h-12 rounded-[12px] bg-surface border-[0.5px] border-border px-4 text-[16px] text-text placeholder:text-muted transition-[box-shadow,border-color] duration-300 ease-[var(--ease)] focus:outline-none focus:border-accent focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_30%,transparent)] aria-[invalid=true]:border-danger";

interface WrapProps {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: (id: string, describedBy?: string) => ReactNode;
  className?: string;
}
export function FieldWrap({ label, hint, error, children, className }: WrapProps) {
  const id = useId();
  const hintId = hint || error ? `${id}-msg` : undefined;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="text-[13px] font-semibold text-muted">
        {label}
      </label>
      {children(id, hintId)}
      {error ? (
        <p id={hintId} role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; error?: string; wrapClassName?: string };
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, hint, error, wrapClassName, className, ...rest }, ref) {
  return (
    <FieldWrap label={label} hint={hint} error={error} className={wrapClassName}>
      {(id, d) => <input ref={ref} id={id} aria-describedby={d} aria-invalid={error ? true : undefined} className={cn(control, className)} {...rest} />}
    </FieldWrap>
  );
});

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: ReactNode; error?: string; wrapClassName?: string };
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ label, hint, error, wrapClassName, className, ...rest }, ref) {
  return (
    <FieldWrap label={label} hint={hint} error={error} className={wrapClassName}>
      {(id, d) => <textarea ref={ref} id={id} aria-describedby={d} aria-invalid={error ? true : undefined} className={cn(control, "py-3 min-h-24 resize-y", className)} {...rest} />}
    </FieldWrap>
  );
});

export const controlClass = control;
