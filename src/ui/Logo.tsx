import { cn } from "@/lib/cn";

/** Značka Pěnky: tři bublinky pěny různé velikosti. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden>
      <circle cx="13" cy="18" r="9" fill="var(--accent)" />
      <circle cx="23.5" cy="10.5" r="5.5" fill="var(--accent)" opacity="0.55" />
      <circle cx="25" cy="23" r="3" fill="var(--accent)" opacity="0.3" />
      <circle cx="10" cy="15" r="2.4" fill="#fff" opacity="0.7" />
    </svg>
  );
}

export function Logo({ name, suffix }: { name: string; suffix?: string }) {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="display text-[20px] font-bold tracking-[-0.022em]">{name}</span>
      {suffix ? <span className="text-[15px] font-medium text-muted">{suffix}</span> : null}
    </span>
  );
}
