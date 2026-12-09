"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/kabinet/actions";
import { cn } from "@/lib/cn";
import { Logo } from "@/ui/Logo";
import { ThemeToggle } from "@/ui/Preferences";

const ITEMS = [
  { href: "/kabinet/poptavky", label: "Poptávky", short: "Poptávky", icon: "M4 6h16M4 12h16M4 18h10" },
  { href: "/kabinet/tarify", label: "Ceník", short: "Ceník", icon: "M3 12.5 12.5 3H20v7.5L10.5 20zM16 7.5h.01", owner: true },
  { href: "/kabinet/firma", label: "Firma", short: "Firma", icon: "M4 20V8l8-4 8 4v12M9 20v-6h6v6", owner: true },
  { href: "/kabinet/hra", label: "Hra a bonusy", short: "Hra", icon: "M9 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM17.5 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z", owner: true },
  { href: "/kabinet/pristupy", label: "Přístupy", short: "Přístupy", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20a8 8 0 0 1 16 0", owner: true },
  { href: "/kabinet/system", label: "Systém", short: "Systém", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19 12h2M3 12h2M12 3v2M12 19v2", owner: true },
];

export function CabinetNav({ brand, user, demo }: { brand: string; user: { name: string; role: "owner" | "manager" }; demo: boolean }) {
  const path = usePathname();
  const items = ITEMS.filter((i) => !i.owner || user.role === "owner");
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-2 border-r-[0.5px] border-border bg-surface p-4 lg:flex">
        <div className="flex items-center justify-between pb-4">
          <Logo name={brand} />
          <ThemeToggle />
        </div>
        <nav className="flex flex-col gap-1" aria-label="Kabinet">
          {items.map((i) => {
            const active = path.startsWith(i.href);
            return (
              <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined} className={cn("tap flex min-h-11 items-center gap-4 rounded-[12px] px-4 text-[15px]", active ? "bg-accent-soft font-semibold text-text" : "text-muted hover:bg-surface-2")}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d={i.icon} />
                </svg>
                {i.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-2">
          {demo && (
            <div className="rounded-[12px] bg-warning-soft p-4 text-[13px] text-warning">
              <p className="font-semibold">Ukázkový režim</p>
              <p>Data jsou smyšlená, e-maily se neodesílají.</p>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 px-2">
            <span className="min-w-0 truncate text-[14px]">
              <span className="font-semibold">{user.name}</span>
              <span className="block text-[12px] text-muted">{user.role === "owner" ? "Majitel" : "Dispečer"}</span>
            </span>
            <form action={logoutAction}>
              <button className="tap min-h-11 rounded-[12px] px-2 text-[14px] font-semibold text-accent">Odhlásit</button>
            </form>
          </div>
        </div>
      </aside>

      <header className="glass sticky top-0 z-[1000] flex h-14 items-center justify-between border-x-0 border-t-0 px-4 lg:hidden">
        <Logo name={brand} />
        <div className="flex items-center gap-1">
          {demo && <span className="rounded-[8px] bg-warning-soft px-2 py-1 text-[12px] font-semibold text-warning">Ukázka</span>}
          <ThemeToggle />
          <form action={logoutAction}>
            <button className="tap min-h-11 rounded-[12px] px-2 text-[14px] font-semibold text-accent">Odhlásit</button>
          </form>
        </div>
      </header>
      <nav className="glass fixed inset-x-0 bottom-0 z-[1000] flex justify-around border-x-0 border-b-0 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 lg:hidden" aria-label="Kabinet">
        {items.map((i) => {
          const active = path.startsWith(i.href);
          return (
            <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined} className={cn("tap flex min-h-11 min-w-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-[12px] text-[11px] font-semibold", active ? "text-accent" : "text-muted")}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={i.icon} />
              </svg>
              {i.short}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
