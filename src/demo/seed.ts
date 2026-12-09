/**
 * Vloží ukázková data. Spouštějte: npm run demo:seed
 * Opakované spuštění nejdřív smaže předchozí ukázková data (is_demo = true).
 */
import { assertDemoMode } from "./guard";
assertDemoMode();

const { randomBytes, randomUUID } = await import("node:crypto");
const { eq } = await import("drizzle-orm");
const { db, rawSql } = await import("@/server/db/client");
const { orderEvents, orderPhotos, orders, settings } = await import("@/server/db/schema");
const { loadSettings, saveSettings } = await import("@/server/repositories/settings");
const { createUser } = await import("@/server/services/users");
const { getStorage } = await import("@/server/adapters/storage");
const { calculateQuote } = await import("@/domain/pricing");
const { addDaysIso, todayIso } = await import("@/lib/format");
const { purgeDemo } = await import("./purge-lib");
const { DEMO_COMPANY, DEMO_ORDERS, DEMO_USERS } = await import("./data");
const { demoPhoto } = await import("./png");

await purgeDemo();
const current = await loadSettings();
await saveSettings({ company: DEMO_COMPANY, pricing: current.pricing, game: current.game });

for (const u of DEMO_USERS) await createUser({ ...u, isDemo: true });

const storage = getStorage();
const { pricing } = await loadSettings();
let i = 0;
for (const d of DEMO_ORDERS) {
  i++;
  const created = new Date(Date.now() - d.daysAgo * 86400_000 - (d.hoursAgo ?? 0) * 3600_000);
  const quote = calculateQuote(d.items, pricing);
  const day0 = addDaysIso(todayIso(created), 1);
  const scheduledAt = d.scheduledInDays !== undefined ? new Date(`${addDaysIso(todayIso(), d.scheduledInDays)}T${d.preferredTime === "evening" ? "17" : d.preferredTime === "morning" ? "09" : "14"}:00:00+01:00`) : null;
  const [o] = await db
    .insert(orders)
    .values({
      number: `PN-${String(created.getFullYear()).slice(2)}${String(created.getMonth() + 1).padStart(2, "0")}-D${String(i).padStart(3, "0")}`,
      publicToken: randomBytes(24).toString("base64url"),
      idempotencyKey: randomUUID(),
      status: d.status,
      customerName: d.name,
      customerPhone: d.phone,
      customerEmail: d.email ?? null,
      address: { street: d.street, city: d.city, zip: d.zip },
      preferredDays: [day0, addDaysIso(day0, 2)],
      preferredTime: d.preferredTime,
      comment: d.comment ?? null,
      storageInterest: d.storageInterest ?? false,
      items: d.items,
      estimate: quote,
      needsPhotoEstimate: quote.hasPhotoEstimate,
      finalPrice: d.finalPrice ?? null,
      scheduledAt,
      agreementNote: d.agreementNote ?? null,
      isDemo: true,
      createdAt: created,
      updatedAt: created,
    })
    .returning();
  for (let p = 0; p < d.photos; p++) {
    const data = demoPhoto(i * 10 + p);
    const key = await storage.put(data, "png");
    await db.insert(orderPhotos).values({ orderId: o!.id, storageKey: key, mimeType: "image/png", sizeBytes: data.length, isDemo: true });
  }
  await db.insert(orderEvents).values({ orderId: o!.id, type: "created", data: { total: quote.total, photos: d.photos }, createdAt: created });
}

const s = await db.query.settings.findFirst({ where: eq(settings.id, 1) });
console.log(`Ukázková data vložena: ${DEMO_ORDERS.length} objednávek, ${DEMO_USERS.length} uživatelé, firma „${s?.company.brandName}“.`);
console.log("Přihlášení do kabinetu:");
for (const u of DEMO_USERS) console.log(`  ${u.email} / ${u.password}`);
await rawSql.end();
