import "server-only";
import type { OrderItemInput } from "@/domain/order-input";
import { calculateQuote, type Quote } from "@/domain/pricing";
import { getSettings } from "../repositories/settings";

export interface QuoteResult {
  quote: Quote;
  minimumOrder: number;
  vatPayer: boolean;
}

/** Serverový výpočet ceny – jediný zdroj pravdy pro všechny částky. */
export async function quoteItems(items: OrderItemInput[]): Promise<QuoteResult> {
  const { pricing } = await getSettings();
  return { quote: calculateQuote(items, pricing), minimumOrder: pricing.minimumOrder, vatPayer: pricing.vatPayer };
}
