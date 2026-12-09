"use client";
import { useActionState } from "react";
import { saveCompanyAction, type ActionState } from "@/app/kabinet/actions";
import type { Company } from "@/domain/company";
import { Input } from "@/ui/Field";
import { FormMessage, SubmitButton } from "./FormBits";

export function CompanyEditor({ company: c }: { company: Company }) {
  const [state, action] = useActionState<ActionState, FormData>(saveCompanyAction, {});
  const f = state.fields ?? {};
  return (
    <form action={action} className="flex flex-col gap-6">
      <section className="card grid gap-4 p-4 sm:grid-cols-2">
        <h2 className="text-[20px] sm:col-span-2">Značka</h2>
        <Input label="Název značky" name="brandName" defaultValue={c.brandName} error={f.brandName} required />
        <Input label="Akcentová barva" name="accentColor" defaultValue={c.accentColor} error={f.accentColor} hint="Barva tlačítek a zvýraznění ve světlém režimu." />
        <Input label="Podtitul" name="tagline" defaultValue={c.tagline} error={f.tagline} wrapClassName="sm:col-span-2" />
        <Input label="Co zákazníkovi slíbíte po odeslání" name="responsePromise" defaultValue={c.responsePromise} error={f.responsePromise} wrapClassName="sm:col-span-2" />
      </section>
      <section className="card grid gap-4 p-4 sm:grid-cols-2">
        <h2 className="text-[20px] sm:col-span-2">Kontakty</h2>
        <Input label="Telefon" name="phone" defaultValue={c.phone} error={f.phone} />
        <Input label="E-mail" name="email" type="email" defaultValue={c.email} error={f.email} hint="Sem chodí upozornění na nové poptávky." />
        <Input label="Kde působíte" name="serviceArea" defaultValue={c.serviceArea} error={f.serviceArea} />
        <Input label="Pracovní doba" name="openingHours" defaultValue={c.openingHours} error={f.openingHours} />
      </section>
      <section className="card grid gap-4 p-4 sm:grid-cols-2">
        <h2 className="text-[20px] sm:col-span-2">Fakturační údaje</h2>
        <Input label="Obchodní firma" name="legalName" defaultValue={c.legalName} error={f.legalName} wrapClassName="sm:col-span-2" />
        <Input label="IČO" name="ico" inputMode="numeric" defaultValue={c.ico} error={f.ico} />
        <Input label="DIČ" name="dic" defaultValue={c.dic} error={f.dic} />
        <Input label="Sídlo" name="address" defaultValue={c.address} error={f.address} wrapClassName="sm:col-span-2" />
      </section>
      <div className="glass sticky bottom-20 z-10 flex flex-col gap-2 rounded-[20px] p-2 lg:bottom-4">
        <FormMessage state={state} />
        <SubmitButton size="lg" block>Uložit údaje</SubmitButton>
      </div>
    </form>
  );
}
