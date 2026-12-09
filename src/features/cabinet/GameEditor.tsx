"use client";
import { useActionState, useState } from "react";
import { saveGameAction, type ActionState } from "@/app/kabinet/actions";
import type { GameSettings } from "@/domain/game";
import { Input } from "@/ui/Field";
import { FormMessage, SubmitButton } from "./FormBits";

export function GameEditor({ game }: { game: GameSettings }) {
  const [state, action] = useActionState<ActionState, FormData>(saveGameAction, {});
  const [enabled, setEnabled] = useState(game.enabled);
  const [bonus, setBonus] = useState(game.bonusEnabled);
  const f = state.fields ?? {};
  return (
    <form action={action} className="card flex flex-col gap-4 p-4">
      <label className="flex min-h-11 cursor-pointer items-center gap-4">
        <input type="checkbox" name="enabled" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="size-5 shrink-0 accent-[var(--accent)]" />
        <span className="text-[15px] font-semibold">Nabízet hru po odeslání poptávky</span>
      </label>
      <label className="flex min-h-11 cursor-pointer items-center gap-4">
        <input type="checkbox" name="bonusEnabled" checked={bonus} disabled={!enabled} onChange={(e) => setBonus(e.target.checked)} className="size-5 shrink-0 accent-[var(--accent)]" />
        <span className="text-[15px] font-semibold">Za dohranou hru dávat slevu na příští objednávku</span>
      </label>
      <fieldset disabled={!enabled || !bonus} className="grid gap-4 disabled:opacity-50 sm:grid-cols-2">
        <Input label="Výše slevy (Kč)" name="bonusAmount" inputMode="numeric" defaultValue={game.bonusAmount} error={f.bonusAmount} />
        <Input label="Platnost (dny)" name="validityDays" inputMode="numeric" defaultValue={game.validityDays} error={f.validityDays} />
        <Input label="Uplatnit lze od objednávky (Kč)" name="minOrderForRedeem" inputMode="numeric" defaultValue={game.minOrderForRedeem} error={f.minOrderForRedeem} />
        <Input label="Nejvýš bonusů na telefon za rok" name="maxPerPhonePerYear" inputMode="numeric" defaultValue={game.maxPerPhonePerYear} error={f.maxPerPhonePerYear} />
      </fieldset>
      <Input label="Kolik procent skvrn je potřeba vyčistit" name="winThreshold" inputMode="numeric" defaultValue={game.winThreshold} error={f.winThreshold} hint="Mezi 50 a 100 %." disabled={!enabled} />
      {/* zakázaná pole se neodesílají – hodnoty zachováme */}
      {(!enabled || !bonus) && (
        <>
          <input type="hidden" name="bonusAmount" value={game.bonusAmount} />
          <input type="hidden" name="validityDays" value={game.validityDays} />
          <input type="hidden" name="minOrderForRedeem" value={game.minOrderForRedeem} />
          <input type="hidden" name="maxPerPhonePerYear" value={game.maxPerPhonePerYear} />
        </>
      )}
      {!enabled && <input type="hidden" name="winThreshold" value={game.winThreshold} />}
      <FormMessage state={state} />
      <SubmitButton size="lg" block>Uložit nastavení hry</SubmitButton>
    </form>
  );
}
