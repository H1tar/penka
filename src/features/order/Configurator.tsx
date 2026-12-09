"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CATALOG, ITEM_KINDS, defaultParams, type ItemKind } from "@/domain/catalog";
import type { OrderItemInput } from "@/domain/order-input";
import { formatCZK, plural } from "@/lib/format";
import { cn } from "@/lib/cn";
import { FurnitureStage } from "@/features/scene/FurnitureStage";
import { BubbleBurst } from "@/ui/BubbleBurst";
import { Button } from "@/ui/Button";
import { Chip } from "@/ui/Chip";
import { Textarea } from "@/ui/Field";
import { Segmented } from "@/ui/Segmented";
import { play } from "@/ui/sounds";
import { Stepper } from "@/ui/Stepper";
import { draft as draftStore, useDraft } from "./store";
import { useQuote } from "./useQuote";
import { PriceSummary } from "./PriceSummary";

function newDraft(kind: ItemKind): OrderItemInput {
  return { kind, params: defaultParams(kind), extras: [], quantity: 1, note: "" };
}

export function Configurator({ enabledKinds }: { enabledKinds: ItemKind[] }) {
  const { items } = useDraft();
  const [current, setCurrent] = useState<OrderItemInput>(() => newDraft(enabledKinds[0] ?? "sofa"));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);
  const [noteError, setNoteError] = useState<string | null>(null);
  const def = CATALOG[current.kind];
  const { data, loading, error } = useQuote(items, current);
  const quote = data?.quote;
  const draftLine = data?.draftLine;
  const stageParams = useMemo(() => current.params, [current.params]);

  function selectKind(kind: ItemKind) {
    if (kind === current.kind) return;
    play("cvak");
    setEditingId(null);
    setNoteError(null);
    setCurrent(newDraft(kind));
  }

  function commit() {
    if (def.requiresNote && !current.note?.trim()) {
      setNoteError("Napište pár slov, o jaký kus nábytku jde.");
      play("uh");
      return;
    }
    if (editingId) {
      draftStore.updateItem(editingId, current);
      setEditingId(null);
    } else {
      draftStore.addItem(current);
    }
    play("bublinka");
    setBurst((b) => b + 1);
    setCurrent(newDraft(current.kind));
  }

  const count = items.reduce((s, i) => s + i.quantity, 0);
  return (
    <div className="mx-auto max-w-6xl px-4 pb-40 pt-4 sm:pt-6 lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-8 lg:pt-8">
      <section aria-labelledby="h-vyber" className="lg:sticky lg:top-20 lg:self-start">
        <h1 id="h-vyber" className="text-[28px] sm:text-[32px] lg:text-[40px]">
          Co vám vyčistíme?
        </h1>
        <p className="mt-2 max-w-[56ch] text-[15px] text-muted sm:text-[17px]">Vyberte nábytek a hned uvidíte předběžnou cenu. Konečnou domluvíme po telefonu.</p>
        <FurnitureStage kind={current.kind} params={stageParams} className="mt-4 h-[300px] sm:mt-6 sm:h-[400px] lg:h-[520px]" />
      </section>

      <section aria-label="Nastavení položky" className="mt-6 flex flex-col gap-4 lg:mt-0">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Druh nábytku">
          {ITEM_KINDS.filter((k) => enabledKinds.includes(k)).map((k) => (
            <Chip key={k} role="tab" aria-selected={current.kind === k} selected={current.kind === k} onClick={() => selectKind(k)}>
              {CATALOG[k].label}
            </Chip>
          ))}
        </div>

        <div className="card flex flex-col gap-4 p-4">
          <p className="text-[15px] text-muted">{def.description}</p>
          {def.params.map((p) => (
            <div key={p.key} className="flex flex-col gap-2">
              <span className="text-[13px] font-semibold text-muted">{p.label}</span>
              <Segmented
                label={p.label}
                value={current.params[p.key] ?? p.defaultValue}
                options={p.options}
                onChange={(v) => {
                  play("cvak");
                  setCurrent((c) => ({ ...c, params: { ...c.params, [p.key]: v } }));
                }}
              />
            </div>
          ))}

          {def.extras.length > 0 && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-[13px] font-semibold text-muted">Navíc</legend>
              {def.extras.map((e) => {
                const on = current.extras.includes(e.key);
                return (
                  <label key={e.key} className="tap flex min-h-11 cursor-pointer items-center gap-4 rounded-[12px] px-2 hover:bg-surface-2">
                    <input
                      type="checkbox"
                      className="size-5 shrink-0 accent-[var(--accent)]"
                      checked={on}
                      onChange={() => {
                        play("cvak");
                        setCurrent((c) => ({ ...c, extras: on ? c.extras.filter((x) => x !== e.key) : [...c.extras, e.key] }));
                      }}
                    />
                    <span className="flex flex-col">
                      <span className="text-[15px] font-medium">{e.label}</span>
                      {e.hint && <span className="text-[13px] text-muted">{e.hint}</span>}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          )}

          {def.requiresNote && (
            <Textarea
              label="Co to je?"
              placeholder="Např. kožený taburet, dětská autosedačka, čalouněná postel"
              value={current.note ?? ""}
              maxLength={300}
              error={noteError ?? undefined}
              hint="Cenu určíme podle fotky, kterou přiložíte v dalším kroku."
              onChange={(e) => {
                setNoteError(null);
                setCurrent((c) => ({ ...c, note: e.target.value }));
              }}
            />
          )}

          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-[15px] font-semibold">Počet kusů</span>
              <span className="tabular text-[13px] text-muted" aria-live="polite">
                {draftLine ? (draftLine.unitPrice === null ? "Ocenění podle fotky" : `${formatCZK(draftLine.unitPrice)} za kus`) : " "}
              </span>
            </div>
            <Stepper label="Počet kusů" value={current.quantity} onChange={(q) => setCurrent((c) => ({ ...c, quantity: q }))} />
          </div>

          <div className="relative">
            <Button variant="accent" size="lg" block onClick={commit}>
              {editingId ? "Uložit změny" : "Přidat do objednávky"}
            </Button>
            <BubbleBurst burst={burst} />
          </div>
          {editingId && (
            <Button variant="ghost" onClick={() => { setEditingId(null); setCurrent(newDraft(current.kind)); }}>
              Zrušit úpravy
            </Button>
          )}
        </div>

        <div className="card p-4" aria-live="polite">
          <h2 className="text-[20px]">Vaše objednávka</h2>
          {items.length === 0 ? (
            <p className="mt-2 text-[15px] text-muted">Zatím je prázdná. Nastavte první kus nábytku a přidejte ho.</p>
          ) : (
            <ul className="mt-2 flex flex-col">
              <AnimatePresence initial={false}>
                {items.map((it, idx) => {
                  const line = quote?.lines[idx];
                  return (
                    <motion.li
                      key={it.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
                      className={cn("flex items-start justify-between gap-4 border-b-[0.5px] border-border py-4 last:border-0", editingId === it.id && "opacity-60")}
                    >
                      <div className="flex min-w-0 flex-col">
                        <span className="text-[15px] font-semibold">
                          {CATALOG[it.kind].label}
                          {it.quantity > 1 ? `, ${it.quantity} ks` : ""}
                        </span>
                        <span className="truncate text-[13px] text-muted">{[...(line?.details ?? []), it.note].filter(Boolean).join(", ")}</span>
                        <span className="mt-1 flex gap-4">
                          <button type="button" className="min-h-11 text-[14px] font-semibold text-accent" onClick={() => { setEditingId(it.id); setCurrent({ kind: it.kind, params: it.params, extras: it.extras, quantity: it.quantity, note: it.note }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                            Upravit
                          </button>
                          <button type="button" className="min-h-11 text-[14px] font-semibold text-danger" onClick={() => { draftStore.removeItem(it.id); play("cvak"); }}>
                            Odebrat
                          </button>
                        </span>
                      </div>
                      <span className="tabular shrink-0 text-[15px] font-semibold">{line ? (line.total === null ? "podle fotky" : formatCZK(line.total)) : "…"}</span>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
          {quote && items.length > 0 && <PriceSummary quote={quote} minimumOrder={data!.minimumOrder} vatPayer={data!.vatPayer} className="mt-2" />}
          {error && <p className="mt-2 text-[13px] text-danger">{error}</p>}
        </div>
      </section>

      {/* Na počítači lícuje s pravým sloupcem, aby nepřekrývala 3D scénu ani text uprostřed */}
      <div className="fixed inset-x-0 bottom-0 z-[900] px-4 pb-[max(16px,env(safe-area-inset-bottom))] lg:left-auto lg:right-[max(0px,calc((100vw-1152px)/2))] lg:w-[calc((min(100vw,1152px)-64px)/2.15+32px)]">
        <div className="glass mx-auto flex max-w-xl lg:max-w-none items-center justify-between gap-4 rounded-[20px] p-2 pl-4 shadow-[0_8px_32px_rgba(0,0,0,0.18)]">
          <div className="flex flex-col" aria-live="polite">
            <span className="text-[12px] font-semibold text-muted">
              {items.length ? `Předběžná cena za ${count} ${plural(count, ["kus", "kusy", "kusů"])}` : "Předběžná cena"}
            </span>
            <span className={cn("tabular display text-[22px] font-bold transition-opacity", loading && "opacity-60")}>
              {quote && items.length ? `${quote.hasPhotoEstimate ? "od " : ""}${formatCZK(quote.total)}` : formatCZK(0)}
            </span>
          </div>
          {items.length ? (
            <Link href="/objednat" className="tap tap-hover inline-flex min-h-12 items-center rounded-[12px] bg-primary px-6 text-[15px] font-semibold text-on-primary shadow-[var(--shadow)]">
              Pokračovat
            </Link>
          ) : (
            <Button disabled>Pokračovat</Button>
          )}
        </div>
      </div>
    </div>
  );
}
