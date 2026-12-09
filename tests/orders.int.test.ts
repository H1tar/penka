import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { orderInputSchema } from "@/domain/order-input";
import { demoPhoto } from "@/demo/png";

let svc: typeof import("@/server/services/orders");

beforeAll(async () => {
  await import("./setup-db");
  svc = await import("@/server/services/orders");
});

const input = (key = randomUUID(), phone = "777 000 111") =>
  orderInputSchema.parse({
    idempotencyKey: key,
    items: [
      { kind: "sofa", params: { seats: "3", material: "fabric" }, extras: ["pets"], quantity: 1 },
      { kind: "chair", params: { type: "seat" }, extras: [], quantity: 4 },
    ],
    customer: { name: "Test Testovič", phone },
    address: { street: "Testovací 1", city: "Praha", zip: "110 00" },
    preferredDays: ["2026-12-20"],
    preferredTime: "any",
    consent: true,
  });

describe("objednávky", () => {
  it("opakované odeslání se stejným klíčem nevytvoří duplicitu", async () => {
    const key = randomUUID();
    const [a, b] = await Promise.all([svc.createOrder(input(key), [demoPhoto(1)]), svc.createOrder(input(key), [demoPhoto(1)])]);
    expect(a.order.id).toBe(b.order.id);
    expect([a.created, b.created].filter(Boolean)).toHaveLength(1);
    const again = await svc.createOrder(input(key), []);
    expect(again.created).toBe(false);
    const found = await svc.getOrderByToken(a.order.publicToken);
    expect(found?.photoIds).toHaveLength(1);
  });

  it("cenu počítá server: 990+300+190 + 4×150 = 2080 Kč", async () => {
    const r = await svc.createOrder(input(), []);
    expect(r.order.estimate.total).toBe(2080);
  });

  it("odmítne soubor, který není obrázek", async () => {
    await expect(svc.createOrder(input(), [Buffer.from("<html>nope</html>")])).rejects.toThrow(/JPG, PNG/);
  });

  it("potvrzení vyžaduje cenu i termín", async () => {
    const r = await svc.createOrder(input(), []);
    await expect(svc.updateOrder(r.order.id, { status: "confirmed", finalPrice: null, scheduledAt: null, agreementNote: null, internalNote: null, notifyCustomer: false }, randomUUID())).rejects.toThrow(/konečnou cenu/);
  });

});
