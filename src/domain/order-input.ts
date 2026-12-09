import { z } from "zod";
import { CATALOG, ITEM_KINDS } from "./catalog";

export const MAX_ITEMS = 20;
export const MAX_QUANTITY = 50;
export const MAX_PHOTOS = 6;
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"] as const;

export const TIME_SLOTS = ["morning", "afternoon", "evening", "any"] as const;
export type TimeSlot = (typeof TIME_SLOTS)[number];
export const TIME_SLOT_LABELS: Record<TimeSlot, string> = {
  morning: "Dopoledne (8–12)",
  afternoon: "Odpoledne (12–17)",
  evening: "Podvečer (17–20)",
  any: "Kdykoli",
};

/** Položka objednávky tak, jak ji posílá klient. Cenu NIKDY neposílá – spočítá ji server. */
const itemObject = z.object({
    kind: z.enum(ITEM_KINDS),
    params: z.record(z.string(), z.string()).default({}),
    extras: z.array(z.string()).max(10).default([]),
    quantity: z.number().int().min(1).max(MAX_QUANTITY),
    note: z.string().trim().max(300).optional(),
});

function validateItem(requireNote: boolean) {
  return (item: z.infer<typeof itemObject>, ctx: z.RefinementCtx) => {
    const def = CATALOG[item.kind];
    for (const p of def.params) {
      const v = item.params[p.key];
      if (v !== undefined && !p.options.some((o) => o.value === v)) {
        ctx.addIssue({ code: "custom", message: `Neplatná volba: ${p.label}`, path: ["params", p.key] });
      }
    }
    for (const e of item.extras) {
      if (!def.extras.some((x) => x.key === e)) {
        ctx.addIssue({ code: "custom", message: "Neplatná doplňková služba", path: ["extras"] });
      }
    }
    if (requireNote && def.requiresNote && !item.note?.trim()) {
      ctx.addIssue({ code: "custom", message: "Napište, o jaký kus nábytku jde", path: ["note"] });
    }
  };
}

export const orderItemInputSchema = itemObject.superRefine(validateItem(true));
/** Pro náhled ceny nevadí, že popis „Jiné“ ještě chybí. */
export const quoteItemSchema = itemObject.superRefine(validateItem(false));
export type OrderItemInput = z.infer<typeof orderItemInputSchema>;

/** České číslo (9 číslic, volitelně +420) nebo mezinárodní formát. Vrací normalizovaný tvar. */
export function normalizePhone(raw: string): string | null {
  const s = raw.replace(/[\s\-().]/g, "");
  if (/^\d{9}$/.test(s)) return `+420${s}`;
  if (/^00\d{8,15}$/.test(s)) return `+${s.slice(2)}`;
  if (/^\+\d{8,15}$/.test(s)) return s;
  return null;
}

export function formatPhone(phone: string): string {
  const m = /^\+420(\d{3})(\d{3})(\d{3})$/.exec(phone);
  return m ? `+420 ${m[1]} ${m[2]} ${m[3]}` : phone;
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Neplatné datum");

export const orderInputSchema = z.object({
  idempotencyKey: z.uuid({ error: "Chybí identifikátor odeslání" }),
  items: z.array(orderItemInputSchema).min(1, { error: "Přidejte alespoň jednu položku" }).max(MAX_ITEMS),
  customer: z.object({
    name: z.string().trim().min(2, { error: "Vyplňte jméno" }).max(120),
    phone: z
      .string()
      .trim()
      .transform((v, ctx) => {
        const n = normalizePhone(v);
        if (!n) {
          ctx.addIssue({ code: "custom", message: "Zadejte telefon ve tvaru 777 123 456" });
          return z.NEVER;
        }
        return n;
      }),
    email: z
      .union([z.literal(""), z.email({ error: "Zkontrolujte e-mail" })])
      .optional()
      .transform((v) => (v ? v.toLowerCase() : undefined)),
  }),
  address: z.object({
    street: z.string().trim().min(3, { error: "Vyplňte ulici a číslo popisné" }).max(160),
    city: z.string().trim().min(2, { error: "Vyplňte obec" }).max(80),
    zip: z
      .string()
      .trim()
      .regex(/^\d{3}\s?\d{2}$/, { error: "PSČ má 5 číslic, např. 120 00" })
      .transform((v) => v.replace(/\s/g, "").replace(/^(\d{3})(\d{2})$/, "$1 $2")),
  }),
  preferredDays: z.array(isoDate).min(1, { error: "Vyberte aspoň jeden den" }).max(7),
  preferredTime: z.enum(TIME_SLOTS),
  comment: z.string().trim().max(1000).optional(),
  storageInterest: z.boolean().default(false),
  bonusCode: z
    .string()
    .trim()
    .toUpperCase()
    .max(20)
    .optional()
    .transform((v) => v || undefined),
  consent: z.literal(true, { error: "Bez souhlasu nemůžeme poptávku zpracovat" }),
});
export type OrderInput = z.infer<typeof orderInputSchema>;
export type OrderInputRaw = z.input<typeof orderInputSchema>;

/** Pro výpočet ceny stačí položky (a případně bonus). */
export const quoteInputSchema = z.object({
  items: z.array(quoteItemSchema).max(MAX_ITEMS),
  bonusCode: z.string().trim().toUpperCase().max(20).optional(),
});
export type QuoteInput = z.infer<typeof quoteInputSchema>;
