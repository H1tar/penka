import { CATALOG, extraLabel, optionLabel, type ItemKind } from "./catalog";
import type { OrderItemInput } from "./order-input";
import type { PricingConfig } from "./pricing-config";

export interface QuoteLine {
  kind: ItemKind;
  title: string;
  details: string[];
  quantity: number;
  /** null = oceníme podle fotky */
  unitPrice: number | null;
  total: number | null;
  needsPhotoEstimate: boolean;
  note?: string;
}

export interface Quote {
  lines: QuoteLine[];
  /** Součet položek se známou cenou */
  itemsTotal: number;
  minimumOrderSurcharge: number;
  travelFee: number;
  discount: number;
  /** Výsledná předběžná cena (bez položek oceňovaných podle fotky) */
  total: number;
  /** Alespoň jedna položka čeká na ocenění podle fotky → cena je „od“ */
  hasPhotoEstimate: boolean;
  /** Vše je naceněno, cena je kompletní */
  isComplete: boolean;
}

export interface QuoteOptions {
  /** Sleva z bonusu (Kč), už ověřená serverem */
  bonusDiscount?: number;
}

/**
 * Čistá funkce: z položek a ceníku spočítá předběžnou cenu.
 * Používá ji server při náhledu i při uložení objednávky – klient ceny nikdy neposílá.
 */
export function calculateQuote(items: OrderItemInput[], pricing: PricingConfig, opts: QuoteOptions = {}): Quote {
  const lines: QuoteLine[] = items.map((item) => priceLine(item, pricing));
  const priced = lines.filter((l) => l.total !== null);
  const itemsTotal = priced.reduce((s, l) => s + (l.total ?? 0), 0);
  const hasPhotoEstimate = lines.some((l) => l.needsPhotoEstimate);

  // Minimální objednávka se dorovnává jen tehdy, když je co dorovnat (alespoň jedna naceněná položka)
  // a když neexistuje položka „podle fotky“, která může minimum stejně překročit.
  const minimumOrderSurcharge =
    itemsTotal > 0 && !hasPhotoEstimate && itemsTotal < pricing.minimumOrder ? pricing.minimumOrder - itemsTotal : 0;

  const travelFree = pricing.freeTravelFrom !== null && itemsTotal >= pricing.freeTravelFrom;
  const travelFee = lines.length > 0 && !travelFree ? pricing.travelFee : 0;

  const beforeDiscount = itemsTotal + minimumOrderSurcharge + travelFee;
  const discount = Math.min(Math.max(0, Math.round(opts.bonusDiscount ?? 0)), beforeDiscount);

  return {
    lines,
    itemsTotal,
    minimumOrderSurcharge,
    travelFee,
    discount,
    total: beforeDiscount - discount,
    hasPhotoEstimate,
    isComplete: lines.length > 0 && !hasPhotoEstimate,
  };
}

function priceLine(item: OrderItemInput, pricing: PricingConfig): QuoteLine {
  const def = CATALOG[item.kind];
  const tariff = pricing.items[item.kind];
  const details: string[] = [];
  let unit: number | null = tariff.basePrice;
  let needsPhotoEstimate = Boolean(def.alwaysPhotoEstimate) || !tariff.enabled;

  for (const p of def.params) {
    const value = item.params[p.key] ?? p.defaultValue;
    details.push(optionLabel(item.kind, p.key, value));
    const delta = tariff.options[p.key]?.[value];
    if (delta === null) needsPhotoEstimate = true;
    else if (unit !== null) unit += delta ?? 0;
  }
  for (const e of item.extras) {
    details.push(extraLabel(item.kind, e));
    if (unit !== null) unit += tariff.extras[e] ?? 0;
  }
  if (needsPhotoEstimate) unit = null;

  return {
    kind: item.kind,
    title: def.label,
    details,
    quantity: item.quantity,
    unitPrice: unit,
    total: unit === null ? null : unit * item.quantity,
    needsPhotoEstimate,
    note: item.note,
  };
}
