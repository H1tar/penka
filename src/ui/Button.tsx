import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "accent" | "secondary" | "ghost" | "danger";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-on-primary shadow-[var(--shadow)]",
  accent: "bg-accent text-on-accent shadow-[var(--shadow)]",
  secondary: "bg-surface text-text border-[0.5px] border-border",
  ghost: "bg-transparent text-text",
  danger: "bg-danger-soft text-danger",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "md" | "lg";
  block?: boolean;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", block, loading, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "tap tap-hover inline-flex items-center justify-center gap-2 rounded-[12px] px-6 font-semibold select-none disabled:opacity-50 disabled:cursor-not-allowed",
        size === "lg" ? "min-h-14 text-[17px]" : "min-h-11 text-[15px]",
        block && "w-full",
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {loading ? <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden /> : null}
      {children}
    </button>
  );
});
