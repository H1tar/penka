"use client";
import { useActionState, useState } from "react";
import { updateOrderAction, type ActionState } from "@/app/kabinet/actions";
import { ORDER_STATUSES, STATUS_LABELS, canTransition, type OrderStatus } from "@/domain/order-status";
import { formatCZK } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Input, Textarea, controlClass } from "@/ui/Field";
import { FormMessage, SubmitButton } from "./FormBits";

interface Props {
  order: { id: string; status: OrderStatus; finalPrice: number | null; scheduledDate: string; scheduledTime: string; agreementNote: string; internalNote: string; hasEmail: boolean; suggestedPrice: number };
}

export function OrderEditor({ order }: Props) {
  const [state, action] = useActionState<ActionState, FormData>(updateOrderAction, {});
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const f = state.fields ?? {};
  return (
    <form action={action} className="card flex flex-col gap-4 p-4">
      <h2 className="text-[20px]">Dohoda se zákazníkem</h2>
      <input type="hidden" name="id" value={order.id} />
      <div className="flex flex-col gap-2">
        <label htmlFor="status" className="text-[13px] font-semibold text-muted">Stav</label>
        <select id="status" name="status" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)} className={cn(controlClass, "appearance-none")}>
          {ORDER_STATUSES.filter((s) => canTransition(order.status, s)).map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
      </div>
      <Input
        label="Konečná cena (Kč)"
        name="finalPrice"
        inputMode="numeric"
        defaultValue={order.finalPrice ?? ""}
        placeholder={String(order.suggestedPrice)}
        error={f.finalPrice}
        hint={`Odhad z ceníku: ${formatCZK(order.suggestedPrice)}`}
      />
      <div className="grid grid-cols-[1fr_120px] gap-2">
        <Input label="Datum" name="scheduledDate" type="date" defaultValue={order.scheduledDate} error={f.scheduledDate} />
        <Input label="Čas" name="scheduledTime" type="time" step={900} defaultValue={order.scheduledTime || "09:00"} />
      </div>
      <Textarea label="Domluveno (uvidí zákazník)" name="agreementNote" defaultValue={order.agreementNote} placeholder="Např. Přijedeme ve čtvrtek v 17:00, parkování ve dvoře." maxLength={1000} />
      <Textarea label="Interní poznámka (jen pro tým)" name="internalNote" defaultValue={order.internalNote} maxLength={2000} />
      {order.hasEmail && (
        <label className="flex min-h-11 cursor-pointer items-center gap-4">
          <input type="checkbox" name="notifyCustomer" defaultChecked className="size-5 shrink-0 accent-[var(--accent)]" />
          <span className="text-[15px]">Poslat zákazníkovi e-mail při změně stavu</span>
        </label>
      )}
      <FormMessage state={state} />
      <SubmitButton variant={status === "confirmed" ? "accent" : "primary"} size="lg" block>
        {status === "confirmed" && order.status !== "confirmed" ? "Potvrdit dohodu" : "Uložit"}
      </SubmitButton>
    </form>
  );
}
