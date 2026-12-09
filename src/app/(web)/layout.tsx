import Link from "next/link";
import type { ReactNode } from "react";
import { isDemo } from "@/config/env";
import { getSettings } from "@/server/repositories/settings";
import { Logo } from "@/ui/Logo";
import { SoundToggle, ThemeToggle } from "@/ui/Preferences";
import { RegisterServiceWorker } from "@/features/pwa/RegisterServiceWorker";

export default async function WebLayout({ children }: { children: ReactNode }) {
  const { company } = await getSettings();
  return (
    <div className="flex min-h-dvh flex-col">
      {isDemo && (
        <div className="bg-warning-soft px-4 py-2 text-center text-[13px] font-medium text-warning">Ukázková verze. Poptávky se ukládají jen do ukázkové databáze a nikomu se neodesílají.</div>
      )}
      <header className="glass sticky top-0 z-[1000] border-x-0 border-t-0">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4">
          <Link href="/" className="tap rounded-[12px]" aria-label={`${company.brandName}, úvod`}>
            <Logo name={company.brandName} />
          </Link>
          <nav className="flex items-center gap-1" aria-label="Hlavní navigace">
            <Link href="/sluzby" className="tap hidden min-h-11 items-center rounded-[12px] px-4 text-[15px] font-medium hover:bg-surface-2 sm:flex">
              Služby a ceník
            </Link>
            <Link href="/kontakt" className="tap hidden min-h-11 items-center rounded-[12px] px-4 text-[15px] font-medium hover:bg-surface-2 sm:flex">
              Kontakt
            </Link>
            <SoundToggle />
            <ThemeToggle />
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t-[0.5px] border-border">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-[14px] text-muted sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <span className="font-semibold text-text">{company.brandName}</span>
            {company.legalName && <span>{company.legalName}</span>}
            {company.ico && <span>IČO {company.ico}{company.dic ? `, DIČ ${company.dic}` : ""}</span>}
            {company.address && <span>{company.address}</span>}
          </div>
          <div className="flex flex-col gap-1">
            {company.phone && (
              <a className="hover:text-text" href={`tel:${company.phone.replace(/\s/g, "")}`}>
                {company.phone}
              </a>
            )}
            {company.email && (
              <a className="hover:text-text" href={`mailto:${company.email}`}>
                {company.email}
              </a>
            )}
            {company.openingHours && <span>{company.openingHours}</span>}
          </div>
          <nav className="flex flex-col gap-1" aria-label="Dokumenty">
            <Link className="hover:text-text sm:hidden" href="/sluzby">Služby a ceník</Link>
            <Link className="hover:text-text sm:hidden" href="/kontakt">Kontakt</Link>
            <Link className="hover:text-text" href="/dokumenty/obchodni-podminky">Obchodní podmínky</Link>
            <Link className="hover:text-text" href="/dokumenty/ochrana-osobnich-udaju">Ochrana osobních údajů</Link>
            <Link className="hover:text-text" href="/kabinet">Pro firmu</Link>
          </nav>
        </div>
      </footer>
      <RegisterServiceWorker />
    </div>
  );
}
