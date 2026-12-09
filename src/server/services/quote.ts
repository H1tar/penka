import "server-only";
import type { OrderItemInput } from "@/domain/order-input";
import { calculateQuote, type Quote } from "@/domain/pricing";
import { getSettings } from "../repositories/settings";
import { checkBonus } from "./bonus";

export interface QuoteResult {
  quote: Quote;
  bonus?: { code: string; amount: number } | { error: string };
  minimumOrder: number;
  vatPayer: boolean;
}

/** Serverový výpočet ceny – jediný zdroj pravdy pro všechny částky. */
export async function quoteItems(items: OrderItemInput[], bonusCode?: string, phone?: string): Promise<QuoteResult> {
  const { pricing } = await getSettings();
  let quote = calculateQuote(items, pricing);
  let bonus: QuoteResult["bonus"];
  if (bonusCode) {
    const res = await checkBonus(bonusCode, { phone, orderTotal: quote.total });
    if (res.ok) {
      bonus = { code: res.code, amount: res.amount };
      quote = calculateQuote(items, pricing, { bonusDiscount: res.amount });
    } else bonus = { error: res.reason };
  }
  return { quote, bonus, minimumOrder: pricing.minimumOrder, vatPayer: pricing.vatPayer };
}
