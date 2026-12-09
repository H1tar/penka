"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATALOG } from "@/domain/catalog";
import { useIsClient } from "@/features/scene/device";
import { MAX_PHOTOS, TIME_SLOTS, TIME_SLOT_LABELS } from "@/domain/order-input";
import { addDaysIso, formatCZK, formatDayShort, todayIso } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Button } from "@/ui/Button";
import { Chip } from "@/ui/Chip";
import { Input, Textarea } from "@/ui/Field";
import { play } from "@/ui/sounds";
import { PriceSummary } from "./PriceSummary";
import { downscale } from "./photos";
import { draft, useDraft } from "./store";
import { useQuote } from "./useQuote";

interface Photo {
  id: string;
  file: File;
  url: string;
}

export function OrderForm({ responsePromise }: { responsePromise: string }) {
  const router = useRouter();
  const state = useDraft();
  const { items, contact, idempotencyKey } = state;
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showBonus, setShowBonus] = useState(Boolean(contact.bonusCode));
  const [consent, setConsent] = useState(false);
  const hydrated = useIsClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const { data } = useQuote(items, null, showBonus ? contact.bonusCode : undefined);
  const quote = data?.quote;
  const needsPhoto = Boolean(quote?.hasPhotoEstimate) || items.some((i) => CATALOG[i.kind].alwaysPhotoEstimate);

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const days = useMemo(() => {
    const today = todayIso();
    return Array.from({ length: 14 }, (_, i) => addDaysIso(today, i + 1)).filter((d) => new Date(`${d}T12:00:00Z`).getUTCDay() !== 0);
  }, []);

  if (hydrated && items.length === 0) {
    return (
      <div className="card mx-auto mt-8 flex max-w-xl flex-col items-start gap-4 p-6">
        <h1 className="text-[28px]">Objednávka je prázdná</h1>
        <p className="text-muted">Nejdřív vyberte, co vám máme vyčistit.</p>
        <Link href="/" className="tap inline-flex min-h-11 items-center rounded-[12px] bg-primary px-6 font-semibold text-on-primary">
          Vybrat nábytek
        </Link>
      </div>
    );
  }

  const set = (patch: Partial<typeof contact>) => {
    draft.setContact(patch);
    const keys = Object.keys(patch);
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !keys.some((x) => k.endsWith(x)))));
  };

  async function addFiles(list: FileList | null) {
    if (!list) return;
    const room = MAX_PHOTOS - photos.length;
    const picked = Array.from(list).slice(0, room);
    const prepared = await Promise.all(picked.map(downscale));
    setPhotos((p) => [...p, ...prepared.map((file) => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) }))]);
    setErrors((e) => ({ ...e, photos: "" }));
    if (list.length > room) setErrors((e) => ({ ...e, photos: `Přiložit můžete nejvýš ${MAX_PHOTOS} fotek.` }));
    if (fileRef.current) fileRef.current.value = "";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    if (needsPhoto && photos.length === 0) {
      setErrors((x) => ({ ...x, photos: "U položky, kterou oceňujeme podle fotky, přiložte prosím alespoň jednu fotku." }));
      play("uh");
      document.getElementById("fotky")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSubmitting(true);
    const payload = {
      idempotencyKey,
      items: items.map(({ kind, params, extras, quantity, note }) => ({ kind, params, extras, quantity, note: note || undefined })),
      customer: { name: contact.name, phone: contact.phone, email: contact.email },
      address: { street: contact.street, city: contact.city, zip: contact.zip },
      preferredDays: contact.preferredDays.filter((d) => days.includes(d)),
      preferredTime: contact.preferredTime,
      comment: contact.comment || undefined,
      storageInterest: contact.storageInterest,
      bonusCode: showBonus && contact.bonusCode ? contact.bonusCode : undefined,
      consent,
    };
    const fd = new FormData();
    fd.set("data", JSON.stringify(payload));
    photos.forEach((p) => fd.append("photos", p.file));
    try {
      const res = await fetch("/api/orders", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(json.fields ?? {});
        setFormError(json.error ?? "Poptávku se nepodařilo odeslat.");
        play("uh");
        const first = Object.keys(json.fields ?? {})[0];
        if (first) document.querySelector(`[data-field="${first}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        setSubmitting(false);
        return;
      }
      play("splouch");
      draft.completed();
      router.replace(`/objednavka/${json.token}?odeslano=1`);
    } catch {
      setFormError(navigator.onLine ? "Spojení se přerušilo. Zkuste poptávku odeslat znovu. Neuloží se dvakrát." : "Jste offline. Až se připojíte, odešlete poptávku znovu. Neuloží se dvakrát.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 pb-40 pt-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8 lg:pt-8">
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-2">
          <Link href="/" className="tap flex size-11 items-center justify-center rounded-full bg-surface" aria-label="Zpět na výběr nábytku">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>
          <h1 className="text-[28px] lg:text-[32px]">Kontaktní údaje</h1>
        </div>

        <fieldset className="card grid gap-4 p-4 sm:grid-cols-2">
          <legend className="sr-only">Kontakt</legend>
          <div data-field="customer.name" className="sm:col-span-2">
            <Input label="Jméno a příjmení" autoComplete="name" value={contact.name} onChange={(e) => set({ name: e.target.value })} error={errors["customer.name"]} required />
          </div>
          <div data-field="customer.phone">
            <Input label="Telefon" type="tel" inputMode="tel" autoComplete="tel" placeholder="777 123 456" value={contact.phone} onChange={(e) => set({ phone: e.target.value })} error={errors["customer.phone"]} required />
          </div>
          <div data-field="customer.email">
            <Input label="E-mail (nepovinný)" type="email" inputMode="email" autoComplete="email" value={contact.email} onChange={(e) => set({ email: e.target.value })} error={errors["customer.email"]} hint="Pošleme vám potvrzení a odkaz na objednávku." />
          </div>
        </fieldset>

        <fieldset className="card grid gap-4 p-4 sm:grid-cols-[1fr_1fr_160px]">
          <legend className="sr-only">Adresa</legend>
          <div data-field="address.street" className="sm:col-span-3">
            <Input label="Ulice a číslo popisné" autoComplete="street-address" value={contact.street} onChange={(e) => set({ street: e.target.value })} error={errors["address.street"]} required />
          </div>
          <div data-field="address.city" className="sm:col-span-2">
            <Input label="Obec" autoComplete="address-level2" value={contact.city} onChange={(e) => set({ city: e.target.value })} error={errors["address.city"]} required />
          </div>
          <div data-field="address.zip">
            <Input label="PSČ" inputMode="numeric" autoComplete="postal-code" placeholder="120 00" value={contact.zip} onChange={(e) => set({ zip: e.target.value })} error={errors["address.zip"]} required />
          </div>
        </fieldset>

        <fieldset className="card flex flex-col gap-4 p-4" data-field="preferredDays">
          <legend className="sr-only">Termín</legend>
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold text-muted">Kdy se vám to hodí? Vyberte jeden nebo více dní.</span>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
              {days.map((d) => {
                const on = contact.preferredDays.includes(d);
                return (
                  <Chip key={d} selected={on} onClick={() => { play("cvak"); set({ preferredDays: on ? contact.preferredDays.filter((x) => x !== d) : [...contact.preferredDays, d].slice(-7) }); }}>
                    {formatDayShort(d)}
                  </Chip>
                );
              })}
            </div>
            {errors.preferredDays && <p role="alert" className="text-[13px] font-medium text-danger">{errors.preferredDays}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold text-muted">Denní doba</span>
            <div className="flex flex-wrap gap-2">
              {TIME_SLOTS.map((t) => (
                <Chip key={t} selected={contact.preferredTime === t} onClick={() => { play("cvak"); set({ preferredTime: t }); }}>
                  {TIME_SLOT_LABELS[t]}
                </Chip>
              ))}
            </div>
          </div>
        </fieldset>

        <fieldset id="fotky" className="card flex flex-col gap-2 p-4" data-field="photos">
          <legend className="sr-only">Fotky</legend>
          <span className="text-[13px] font-semibold text-muted">
            Fotky {needsPhoto ? "(potřebujeme aspoň jednu)" : "(nepovinné)"}, nejvýš {MAX_PHOTOS}
          </span>
          <p className="text-[13px] text-muted">Vyfoťte celý kus a detail skvrn. Pomůže nám to s přesnější cenou.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {photos.map((p) => (
              <div key={p.id} className="relative size-20 overflow-hidden rounded-[12px] bg-surface-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="Přiložená fotka" className="size-full object-cover" />
                <button
                  type="button"
                  onClick={() => { URL.revokeObjectURL(p.url); setPhotos((x) => x.filter((y) => y.id !== p.id)); }}
                  className="glass absolute right-1 top-1 flex size-8 items-center justify-center rounded-full text-[16px] font-semibold"
                  aria-label="Odebrat fotku"
                >
                  ×
                </button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <label className="tap flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed border-border bg-surface text-muted hover:bg-surface-2">
                <span className="text-[24px] leading-none">+</span>
                <span className="text-[12px] font-semibold">Přidat</span>
                <input ref={fileRef} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addFiles(e.target.files)} />
              </label>
            )}
          </div>
          {errors.photos && <p role="alert" className="text-[13px] font-medium text-danger">{errors.photos}</p>}
          {photos.length === 0 && hydrated && state.items.length > 0 && <p className="text-[12px] text-muted">Po obnovení stránky se fotky nezachovají, ostatní údaje ano.</p>}
        </fieldset>

        <div className="card flex flex-col gap-4 p-4">
          <Textarea label="Poznámka (nepovinná)" placeholder="Např. zvonek nefunguje, parkování ve dvoře, pes doma" maxLength={1000} value={contact.comment} onChange={(e) => set({ comment: e.target.value })} />
          <label className="flex min-h-11 cursor-pointer items-center gap-4">
            <input type="checkbox" className="size-5 shrink-0 accent-[var(--accent)]" checked={contact.storageInterest} onChange={(e) => set({ storageInterest: e.target.checked })} />
            <span className="text-[15px]">Zajímá mě i uskladnění nábytku (domluvíme individuálně)</span>
          </label>
          {!showBonus ? (
            <button type="button" className="min-h-11 self-start text-[15px] font-semibold text-accent" onClick={() => setShowBonus(true)}>
              Mám bonusový kód
            </button>
          ) : (
            <div data-field="bonusCode">
              <Input
                label="Bonusový kód"
                placeholder="PENA-XXXXXX"
                autoCapitalize="characters"
                value={contact.bonusCode}
                onChange={(e) => set({ bonusCode: e.target.value.toUpperCase() })}
                error={errors.bonusCode || (data?.bonus && "error" in data.bonus ? data.bonus.error : undefined)}
                hint={data?.bonus && "amount" in data.bonus ? `Sleva ${formatCZK(data.bonus.amount)} se odečte.` : "Kód platí pro telefon, na který byl vydán."}
              />
            </div>
          )}
        </div>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
        <div className="card p-4">
          <h2 className="text-[20px]">Shrnutí</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {items.map((it, i) => {
              const line = quote?.lines[i];
              return (
                <li key={it.id} className="flex justify-between gap-4 text-[15px]">
                  <span className="min-w-0">
                    <span className="font-semibold">{CATALOG[it.kind].label}{it.quantity > 1 ? `, ${it.quantity} ks` : ""}</span>
                    <span className="block truncate text-[13px] text-muted">{[...(line?.details ?? []), it.note].filter(Boolean).join(", ")}</span>
                  </span>
                  <span className="tabular shrink-0 font-semibold">{line ? (line.total === null ? "podle fotky" : formatCZK(line.total)) : "…"}</span>
                </li>
              );
            })}
          </ul>
          {quote && <PriceSummary quote={quote} minimumOrder={data!.minimumOrder} vatPayer={data!.vatPayer} className="mt-4" />}
        </div>
        <label className="flex cursor-pointer items-start gap-4 px-2" data-field="consent">
          <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--accent)]" checked={consent} onChange={(e) => { setConsent(e.target.checked); setErrors((x) => ({ ...x, consent: "" })); }} />
          <span className="text-[14px] text-muted">
            Souhlasím se zpracováním údajů pro vyřízení poptávky podle{" "}
            <Link href="/dokumenty/ochrana-osobnich-udaju" className="font-semibold text-accent underline-offset-2 hover:underline" target="_blank">
              zásad ochrany osobních údajů
            </Link>
            .
            {errors.consent && <span role="alert" className="mt-1 block font-medium text-danger">{errors.consent}</span>}
          </span>
        </label>
        {formError && <p role="alert" className="rounded-[12px] bg-danger-soft p-4 text-[14px] font-medium text-danger">{formError}</p>}
        <div className={cn("fixed inset-x-0 bottom-0 z-[900] px-4 pb-[max(16px,env(safe-area-inset-bottom))] lg:static lg:p-0")}>
          <div className="glass mx-auto max-w-xl rounded-[20px] p-2 shadow-[0_8px_32px_rgba(0,0,0,0.18)] lg:max-w-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-filter-none">
            <Button type="submit" size="lg" block loading={submitting}>
              {submitting ? "Odesíláme…" : "Odeslat poptávku"}
            </Button>
          </div>
        </div>
        <p className="px-2 text-[13px] text-muted">{responsePromise}</p>
      </aside>
    </form>
  );
}
