import { describe, expect, it } from "vitest";
import { orderInputSchema } from "@/domain/order-input";
import { calculateQuote } from "@/domain/pricing";
import { DEFAULT_PRICING, type PricingConfig } from "@/domain/pricing-config";
import { formatCZK, plural } from "@/lib/format";

const P = DEFAULT_PRICING;

describe("calculateQuote", () => {
  it("sčítá základ, varianty, doplňky a množství", () => {
    const q = calculateQuote([{ kind: "sofa", params: { seats: "3", material: "leather" }, extras: ["pets"], quantity: 2 }], P);
    // 990 + 300 + 400 + 190 = 1880 × 2
    expect(q.lines[0]!.unitPrice).toBe(1880);
    expect(q.total).toBe(3760);
    expect(q.isComplete).toBe(true);
  });

  it("dorovná minimální objednávku", () => {
    const q = calculateQuote([{ kind: "chair", params: { type: "seat" }, extras: [], quantity: 2 }], P);
    expect(q.itemsTotal).toBe(300);
    expect(q.minimumOrderSurcharge).toBe(900);
    expect(q.total).toBe(1200);
  });

  it("„Jiné“ je vždy ocenění podle fotky a cena je „od“", () => {
    const q = calculateQuote(
      [
        { kind: "armchair", params: {}, extras: [], quantity: 1 },
        { kind: "other", params: {}, extras: [], quantity: 1, note: "Taburet" },
      ],
      P,
    );
    expect(q.lines[1]!.total).toBeNull();
    expect(q.hasPhotoEstimate).toBe(true);
    expect(q.isComplete).toBe(false);
    expect(q.minimumOrderSurcharge).toBe(0);
    expect(q.total).toBe(590);
  });

  it("varianta s cenou null přepne položku na ocenění podle fotky", () => {
    const cfg: PricingConfig = structuredClone(P);
    cfg.items.sofa.options.seats!.corner = null;
    const q = calculateQuote([{ kind: "sofa", params: { seats: "corner" }, extras: [], quantity: 1 }], cfg);
    expect(q.lines[0]!.needsPhotoEstimate).toBe(true);
  });

  it("doprava zdarma od limitu a sleva nepřesáhne cenu", () => {
    const cfg: PricingConfig = { ...structuredClone(P), travelFee: 300, freeTravelFrom: 2000 };
    const small = calculateQuote([{ kind: "mattress", params: {}, extras: [], quantity: 2 }], cfg);
    expect(small.travelFee).toBe(300);
    const big = calculateQuote([{ kind: "mattress", params: {}, extras: [], quantity: 3 }], cfg, { bonusDiscount: 99999 });
    expect(big.travelFee).toBe(0);
    expect(big.total).toBe(0);
  });
});

describe("orderInputSchema", () => {
  const base = {
    idempotencyKey: "8b0f7a52-3a0e-4c6c-9b1a-1f1b6f4a2b11",
    items: [{ kind: "sofa", params: { seats: "2" }, extras: [], quantity: 1 }],
    customer: { name: "Jana Nováková", phone: "777 123 456", email: "" },
    address: { street: "Korunní 12", city: "Praha", zip: "12000" },
    preferredDays: ["2026-12-15"],
    preferredTime: "afternoon",
    consent: true,
  };
  it("normalizuje telefon a PSČ", () => {
    const r = orderInputSchema.parse(base);
    expect(r.customer.phone).toBe("+420777123456");
    expect(r.address.zip).toBe("120 00");
    expect(r.customer.email).toBeUndefined();
  });
  it("odmítne neplatnou variantu a chybějící popis u „Jiné“", () => {
    const bad = orderInputSchema.safeParse({ ...base, items: [{ kind: "sofa", params: { seats: "9" }, extras: [], quantity: 1 }, { kind: "other", params: {}, extras: [], quantity: 1 }] });
    expect(bad.success).toBe(false);
    const msgs = bad.error!.issues.map((i) => i.message);
    expect(msgs).toContain("Neplatná volba: Velikost");
    expect(msgs).toContain("Napište, o jaký kus nábytku jde");
  });
  it("vyžaduje souhlas", () => {
    expect(orderInputSchema.safeParse({ ...base, consent: false }).success).toBe(false);
  });
});

describe("formátování", () => {
  it("koruny a množná čísla po česku", () => {
    expect(formatCZK(1290).replace(/\s/g, " ")).toBe("1 290 Kč");
    expect(plural(1, ["položka", "položky", "položek"])).toBe("položka");
    expect(plural(3, ["položka", "položky", "položek"])).toBe("položky");
    expect(plural(5, ["položka", "položky", "položek"])).toBe("položek");
  });
});
