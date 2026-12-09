import type { Metadata } from "next";
import Link from "next/link";
import { CATALOG, ITEM_KINDS } from "@/domain/catalog";
import { formatCZK } from "@/lib/format";
import { getSettings } from "@/server/repositories/settings";

export const metadata: Metadata = { title: "Služby a ceník", description: "Čištění pohovek, křesel, matrací a židlí u vás doma. Orientační ceník a uskladnění nábytku." };

export default async function ServicesPage() {
  const { pricing, company } = await getSettings();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-16 pt-8">
      <div>
        <h1 className="text-[32px] lg:text-[40px]">Služby a ceník</h1>
        <p className="mt-2 text-[17px] text-muted">Přijedeme k vám s profesionálním extraktorem. Čistíme šetrně, vhodnými prostředky pro daný materiál, a nábytek po nás jen doschne.</p>
      </div>
      {ITEM_KINDS.filter((k) => pricing.items[k].enabled && k !== "other").map((k) => {
        const def = CATALOG[k];
        const t = pricing.items[k];
        const minDelta = def.params.reduce((s, p) => s + Math.min(...Object.values(t.options[p.key] ?? { x: 0 }).map((v) => v ?? 0)), 0);
        return (
          <section key={k} className="card flex flex-col gap-2 p-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-[22px]">{def.labelPlural}</h2>
              <span className="tabular text-[17px] font-semibold">od {formatCZK(t.basePrice + minDelta)}</span>
            </div>
            <p className="text-[15px] text-muted">{def.description}.</p>
            {def.extras.length > 0 && (
              <ul className="mt-2 flex flex-col gap-1 text-[14px]">
                {def.extras.map((e) => (
                  <li key={e.key} className="flex justify-between gap-4">
                    <span>{e.label}</span>
                    <span className="tabular text-muted">+{formatCZK(t.extras[e.key] ?? 0)} za kus</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
      <section className="card flex flex-col gap-2 p-4">
        <h2 className="text-[22px]">Jiný nábytek</h2>
        <p className="text-[15px] text-muted">Taburety, čalouněné postele, autosedačky a další. Pošlete fotku a cenu vám řekneme předem.</p>
      </section>
      <section className="card flex flex-col gap-2 p-4">
        <h2 className="text-[22px]">Uskladnění nábytku</h2>
        <p className="text-[15px] text-muted">Stěhujete se nebo rekonstruujete? Nábytek vyčistíme, zabalíme a uskladníme v suchém skladu. Cenu domluvíme podle objemu a délky uskladnění.</p>
      </section>
      <section className="flex flex-col gap-2 text-[15px] text-muted">
        <p>Minimální objednávka je {formatCZK(pricing.minimumOrder)}. {pricing.travelFee > 0 ? `Doprava ${formatCZK(pricing.travelFee)}${pricing.freeTravelFrom !== null ? `, od ${formatCZK(pricing.freeTravelFrom)} zdarma` : ""}.` : "Dopravu v rámci oblasti, kde působíme, neúčtujeme."} {pricing.vatPayer ? "Ceny jsou včetně DPH." : "Nejsme plátci DPH."}</p>
        {company.serviceArea && <p>Působíme: {company.serviceArea}.</p>}
      </section>
      <Link href="/" className="tap tap-hover inline-flex min-h-12 items-center justify-center self-start rounded-[12px] bg-primary px-6 text-[15px] font-semibold text-on-primary">
        Spočítat cenu
      </Link>
    </div>
  );
}
