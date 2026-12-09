import { z } from "zod";
import { CATALOG, ITEM_KINDS, type ItemKind } from "./catalog";

/** Cena v celých korunách (Kč). `null` = tato varianta se oceňuje podle fotky. */
const price = z.number().int().min(0).max(1_000_000);
const optionalPrice = price.nullable();

export const itemTariffSchema = z.object({
  enabled: z.boolean(),
  basePrice: price,
  /** Příplatek za variantu parametru: options[paramKey][value] */
  options: z.record(z.string(), z.record(z.string(), optionalPrice)),
  /** Cena doplňkové služby za kus */
  extras: z.record(z.string(), price),
});
export type ItemTariff = z.infer<typeof itemTariffSchema>;

export const pricingConfigSchema = z.object({
  items: z.object(Object.fromEntries(ITEM_KINDS.map((k) => [k, itemTariffSchema])) as Record<ItemKind, typeof itemTariffSchema>),
  minimumOrder: price,
  travelFee: price,
  /** Od jaké částky je doprava zdarma (null = nikdy) */
  freeTravelFrom: price.nullable(),
  /** Plátce DPH – jen pro text „ceny jsou uvedeny s DPH“ */
  vatPayer: z.boolean(),
});
export type PricingConfig = z.infer<typeof pricingConfigSchema>;

/** Výchozí ceník nové instance. Firma si ho upraví v kabinetu. */
export const DEFAULT_PRICING: PricingConfig = {
  items: {
    sofa: {
      enabled: true,
      basePrice: 990,
      options: {
        seats: { "2": 0, "3": 300, "4": 600, corner: 1100 },
        material: { fabric: 0, microfiber: 0, velvet: 200, leather: 400 },
      },
      extras: { pets: 190, stains: 290, odor: 390, protection: 450 },
    },
    armchair: {
      enabled: true,
      basePrice: 590,
      options: {
        type: { classic: 0, wing: 100, recliner: 200 },
        material: { fabric: 0, microfiber: 0, velvet: 100, leather: 250 },
      },
      extras: { pets: 120, stains: 190, odor: 250, protection: 250 },
    },
    mattress: {
      enabled: true,
      basePrice: 790,
      options: {
        size: { "90": 0, "140": 300, "160": 400, "180": 500 },
        sides: { one: 0, both: 450 },
      },
      extras: { mites: 290, stains: 290, odor: 390 },
    },
    chair: {
      enabled: true,
      basePrice: 150,
      options: { type: { seat: 0, seatBack: 90, office: 120 } },
      extras: { stains: 60 },
    },
    other: { enabled: true, basePrice: 0, options: {}, extras: {} },
  },
  minimumOrder: 1200,
  travelFee: 0,
  freeTravelFrom: null,
  vatPayer: false,
};

/** Doplní chybějící klíče z katalogu (např. po přidání nové varianty do katalogu). */
export function normalizePricing(cfg: PricingConfig): PricingConfig {
  const items = { ...cfg.items };
  for (const kind of ITEM_KINDS) {
    const def = CATALOG[kind];
    const t = items[kind] ?? DEFAULT_PRICING.items[kind];
    const options: ItemTariff["options"] = {};
    for (const p of def.params) {
      options[p.key] = {};
      for (const o of p.options) {
        const v = t.options[p.key]?.[o.value];
        options[p.key]![o.value] = v === undefined ? (DEFAULT_PRICING.items[kind].options[p.key]?.[o.value] ?? 0) : v;
      }
    }
    const extras: ItemTariff["extras"] = {};
    for (const e of def.extras) extras[e.key] = t.extras[e.key] ?? DEFAULT_PRICING.items[kind].extras[e.key] ?? 0;
    items[kind] = { ...t, options, extras };
  }
  return { ...cfg, items };
}
