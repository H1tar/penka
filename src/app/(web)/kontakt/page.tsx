import type { Metadata } from "next";
import { getSettings } from "@/server/repositories/settings";

export const metadata: Metadata = { title: "Kontakt" };

export default async function ContactPage() {
  const { company: c } = await getSettings();
  const rows: [string, React.ReactNode][] = [];
  if (c.phone) rows.push(["Telefon", <a key="p" className="font-semibold text-accent" href={`tel:${c.phone.replace(/\s/g, "")}`}>{c.phone}</a>]);
  if (c.email) rows.push(["E-mail", <a key="e" className="font-semibold text-accent" href={`mailto:${c.email}`}>{c.email}</a>]);
  if (c.openingHours) rows.push(["Pracovní doba", c.openingHours]);
  if (c.serviceArea) rows.push(["Kde působíme", c.serviceArea]);
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pb-16 pt-8">
      <h1 className="text-[32px] lg:text-[40px]">Kontakt</h1>
      <dl className="card divide-y-[0.5px] divide-border">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-col gap-1 p-4 sm:flex-row sm:justify-between">
            <dt className="text-[15px] text-muted">{k}</dt>
            <dd className="text-[17px]">{v}</dd>
          </div>
        ))}
      </dl>
      {(c.legalName || c.ico) && (
        <section className="flex flex-col gap-1 text-[15px] text-muted">
          <h2 className="text-[20px] text-text">Provozovatel</h2>
          {c.legalName && <p>{c.legalName}</p>}
          {c.address && <p>{c.address}</p>}
          {c.ico && <p>IČO {c.ico}{c.dic ? `, DIČ ${c.dic}` : ""}</p>}
        </section>
      )}
    </div>
  );
}
