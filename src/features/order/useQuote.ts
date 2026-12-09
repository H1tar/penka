"use client";
import { useEffect, useRef, useState } from "react";
import type { OrderItemInput } from "@/domain/order-input";
import type { Quote, QuoteLine } from "@/domain/pricing";

export interface QuoteResponse {
  quote: Quote;
  draftLine: QuoteLine | null;
  bonus?: { code: string; amount: number } | { error: string };
  minimumOrder: number;
  vatPayer: boolean;
}

function strip(items: OrderItemInput[]) {
  return items.map(({ kind, params, extras, quantity, note }) => ({ kind, params, extras, quantity, note: note || undefined }));
}

/** Cena se vždy ptá serveru (s krátkým zpožděním, staré požadavky ruší). */
export function useQuote(items: OrderItemInput[], draft?: OrderItemInput | null, bonusCode?: string) {
  const [data, setData] = useState<QuoteResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const body = JSON.stringify({ items: strip(items), draft: draft ? strip([draft])[0] : undefined, bonusCode: bonusCode || undefined });
  const ctrl = useRef<AbortController | null>(null);

  useEffect(() => {
    const t = setTimeout(async () => {
      ctrl.current?.abort();
      const c = new AbortController();
      ctrl.current = c;
      setLoading(true);
      try {
        const res = await fetch("/api/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body, signal: c.signal });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Cenu se nepodařilo spočítat.");
        setData(json);
        setError(null);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError(navigator.onLine ? "Cenu se teď nepodařilo spočítat." : "Jste offline. Cenu spočítáme, až se připojíte.");
      } finally {
        if (ctrl.current === c) setLoading(false);
      }
    }, 180);
    return () => clearTimeout(t);
  }, [body]);

  return { data, loading, error };
}
