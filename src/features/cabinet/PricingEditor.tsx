"use client";
import { useActionState } from "react";
import { savePricingAction, type ActionState } from "@/app/kabinet/actions";
import { CATALOG, ITEM_KINDS } from "@/domain/catalog";
import type { PricingConfig } from "@/domain/pricing-config";
import { cn } from "@/lib/cn";
import { controlClass } from "@/ui/Field";
import { FormMessage, SubmitButton } from "./FormBits";

function Money({ name, value, label, error, disabled, className }: { name: string; value: number | null; label: string; error?: string; disabled?: boolean; className?: string }) {
  return (
    <label className={cn("flex items-center justify-between gap-4", className)}>
      <span className="text-[15px]">{label}</span>
      <span className="flex items-center gap-2">
        <input name={name} inputMode="numeric" defaultValue={value ?? 0} disabled={disabled} aria-invalid={error ? true : undefined} className={cn(controlClass, "tabular min-h-11 w-28 text-right")} />
        <span className="w-6 text-[14px] text-muted">Kč</span>
      </span>
    </label>
  );
}

export function PricingEditor({ pricing }: { pricing: PricingConfig }) {
  const [state, action] = useActionState<ActionState, FormData>(savePricingAction, {});
  const f = state.fields ?? {};
  return (
    <form action={action} className="flex flex-col gap-6">
      <section className="card flex flex-col gap-4 p-4">
        <h2 className="text-[20px]">Celá objednávka</h2>
        <Money name="minimumOrder" label="Minimální objednávka" value={pricing.minimumOrder} error={f.minimumOrder} />
        <Money name="travelFee" label="Doprava" value={pricing.travelFee} error={f.travelFee} />
        <label className="flex items-center justify-between gap-4">
          <span className="text-[15px]">Doprava zdarma od (prázdné = nikdy)</span>
          <span className="flex items-center gap-2">
            <input name="freeTravelFrom" inputMode="numeric" defaultValue={pricing.freeTravelFrom ?? ""} className={cn(controlClass, "tabular min-h-11 w-28 text-right")} />
            <span className="w-6 text-[14px] text-muted">Kč</span>
          </span>
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-4">
          <input type="checkbox" name="vatPayer" defaultChecked={pricing.vatPayer} className="size-5 shrink-0 accent-[var(--accent)]" />
          <span className="text-[15px]">Jsme plátci DPH (ceny uvádíme včetně DPH)</span>
        </label>
      </section>

      {ITEM_KINDS.map((kind) => {
        const def = CATALOG[kind];
        const t = pricing.items[kind];
        return (
          <section key={kind} className="card flex flex-col gap-4 p-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-[20px]">{def.label}</h2>
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-[14px] font-semibold">
                <input type="checkbox" name={`${kind}.enabled`} defaultChecked={t.enabled} className="size-5 shrink-0 accent-[var(--accent)]" />
                Nabízíme
              </label>
            </div>
            {kind === "other" ? (
              <p className="text-[14px] text-muted">Položku „Jiné“ vždy oceňujete podle fotky, proto nemá pevnou cenu.</p>
            ) : (
              <Money name={`${kind}.basePrice`} label="Základní cena za kus" value={t.basePrice} error={f[`${kind}.basePrice`]} />
            )}
            {def.params.map((p) => (
              <fieldset key={p.key} className="flex flex-col gap-2 border-t-[0.5px] border-border pt-4">
                <legend className="mb-2 text-[13px] font-semibold text-muted">Příplatek podle: {p.label.toLowerCase()}</legend>
                {p.options.map((o) => {
                  const v = t.options[p.key]?.[o.value] ?? 0;
                  const key = `${kind}.options.${p.key}.${o.value}`;
                  return (
                    <div key={o.value} className="flex flex-wrap items-center gap-x-4 sm:flex-nowrap">
                      <Money name={key} label={o.label} value={v} error={f[key]} className="min-w-0 flex-1" />
                      <label className="ml-auto flex min-h-11 shrink-0 cursor-pointer items-center gap-2 text-[13px] text-muted">
                        <input type="checkbox" name={`${key}.photo`} defaultChecked={v === null} className="size-4 shrink-0 accent-[var(--accent)]" />
                        jen podle fotky
                      </label>
                    </div>
                  );
                })}
              </fieldset>
            ))}
            {def.extras.length > 0 && (
              <fieldset className="flex flex-col gap-2 border-t-[0.5px] border-border pt-4">
                <legend className="mb-2 text-[13px] font-semibold text-muted">Doplňkové služby (za kus)</legend>
                {def.extras.map((e) => (
                  <Money key={e.key} name={`${kind}.extras.${e.key}`} label={e.label} value={t.extras[e.key] ?? 0} error={f[`${kind}.extras.${e.key}`]} />
                ))}
              </fieldset>
            )}
          </section>
        );
      })}
      <div className="glass sticky bottom-20 z-10 flex flex-col gap-2 rounded-[20px] p-2 lg:bottom-4">
        <FormMessage state={state} />
        <SubmitButton size="lg" block>Uložit ceník</SubmitButton>
      </div>
    </form>
  );
}
