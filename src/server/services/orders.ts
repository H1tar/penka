import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { and, desc, eq, ilike, inArray, or, type SQL } from "drizzle-orm";
import { env, isDemo } from "@/config/env";
import { MAX_PHOTO_BYTES, MAX_PHOTOS, type OrderInput } from "@/domain/order-input";
import { canTransition, type OrderStatus } from "@/domain/order-status";
import { calculateQuote } from "@/domain/pricing";
import { getStorage, sniffImage } from "../adapters/storage";
import { sendMail } from "../adapters/mailer";
import { db } from "../db/client";
import { orderEvents, orderPhotos, orders } from "../db/schema";
import { getSettings } from "../repositories/settings";
import { customerOrderReceived, customerStatusChanged, ownerNewOrder } from "../templates/emails";
import { checkBonus, redeemBonus } from "./bonus";

export class OrderError extends Error {
  constructor(
    message: string,
    public field?: string,
  ) {
    super(message);
  }
}

const NUM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function orderNumber(now = new Date()) {
  const yymm = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}`;
  let s = "";
  for (let i = 0; i < 4; i++) s += NUM_ALPHABET[randomInt(NUM_ALPHABET.length)];
  return `PN-${yymm}-${s}`;
}

export function orderLink(token: string) {
  return `${env.PUBLIC_BASE_URL}/objednavka/${token}`;
}

export interface CreateOrderResult {
  order: typeof orders.$inferSelect;
  created: boolean;
}

/**
 * Uloží objednávku. Idempotentní: stejný `idempotencyKey` vrátí už uloženou objednávku
 * (dvojklik, opakované odeslání po výpadku sítě, obnovení stránky).
 */
export async function createOrder(input: OrderInput, photos: Buffer[]): Promise<CreateOrderResult> {
  const existing = await db.query.orders.findFirst({ where: eq(orders.idempotencyKey, input.idempotencyKey) });
  if (existing) return { order: existing, created: false };

  if (photos.length > MAX_PHOTOS) throw new OrderError(`Můžete přiložit nejvýš ${MAX_PHOTOS} fotek.`, "photos");
  const sniffed = photos.map((p) => {
    if (p.length > MAX_PHOTO_BYTES) throw new OrderError("Jedna z fotek je větší než 8 MB.", "photos");
    const t = sniffImage(p);
    if (!t) throw new OrderError("Fotky musí být ve formátu JPG, PNG, WEBP nebo HEIC.", "photos");
    return { data: p, ...t };
  });

  const { pricing, company } = await getSettings();
  let quote = calculateQuote(input.items, pricing);
  if (input.bonusCode) {
    const b = await checkBonus(input.bonusCode, { phone: input.customer.phone, orderTotal: quote.total });
    if (!b.ok) throw new OrderError(b.reason, "bonusCode");
    quote = calculateQuote(input.items, pricing, { bonusDiscount: b.amount });
  }

  if (quote.hasPhotoEstimate && photos.length === 0) {
    throw new OrderError("U položky, kterou oceňujeme podle fotky, přiložte prosím alespoň jednu fotku.", "photos");
  }

  const storage = getStorage();
  const stored = await Promise.all(sniffed.map(async (p) => ({ key: await storage.put(p.data, p.ext), mime: p.mime, size: p.data.length })));

  let result: CreateOrderResult;
  try {
    result = await db.transaction(async (tx) => {
      let inserted: typeof orders.$inferSelect | undefined;
      for (let attempt = 0; attempt < 5 && !inserted; attempt++) {
        const rows = await tx
          .insert(orders)
          .values({
            number: orderNumber(),
            publicToken: randomBytes(24).toString("base64url"),
            idempotencyKey: input.idempotencyKey,
            customerName: input.customer.name,
            customerPhone: input.customer.phone,
            customerEmail: input.customer.email ?? null,
            address: input.address,
            preferredDays: [...new Set(input.preferredDays)].sort(),
            preferredTime: input.preferredTime,
            comment: input.comment || null,
            storageInterest: input.storageInterest,
            items: input.items,
            estimate: quote,
            needsPhotoEstimate: quote.hasPhotoEstimate,
            bonusCode: input.bonusCode ?? null,
            isDemo,
          })
          .onConflictDoNothing()
          .returning();
        inserted = rows[0];
        if (!inserted) {
          const dup = await tx.query.orders.findFirst({ where: eq(orders.idempotencyKey, input.idempotencyKey) });
          if (dup) return { order: dup, created: false };
        }
      }
      if (!inserted) throw new OrderError("Objednávku se nepodařilo uložit. Zkuste to prosím znovu.");
      if (stored.length) {
        await tx.insert(orderPhotos).values(stored.map((s) => ({ orderId: inserted.id, storageKey: s.key, mimeType: s.mime, sizeBytes: s.size, isDemo })));
      }
      if (input.bonusCode && !(await redeemBonus(tx, input.bonusCode, inserted.id))) {
        throw new OrderError("Kód už byl mezitím použit.", "bonusCode");
      }
      await tx.insert(orderEvents).values({ orderId: inserted.id, type: "created", data: { total: quote.total, photos: stored.length } });
      return { order: inserted, created: true };
    });
  } catch (e) {
    await Promise.all(stored.map((s) => storage.remove(s.key)));
    throw e;
  }

  if (!result.created) {
    await Promise.all(stored.map((s) => storage.remove(s.key)));
    return result;
  }

  // Upozornění – chyba e-mailu nesmí ovlivnit uloženou objednávku
  const o = result.order;
  const notify = async () => {
    const ownerTo = env.OWNER_NOTIFY_EMAIL || company.email;
    if (ownerTo) {
      await sendMail({ to: ownerTo, ...toMail(ownerNewOrder({ number: o.number, name: o.customerName, phone: o.customerPhone, address: `${o.address.street}, ${o.address.zip} ${o.address.city}`, link: `${env.PUBLIC_BASE_URL}/kabinet/poptavky/${o.id}`, quote, photos: stored.length })) });
    }
    if (o.customerEmail) {
      await sendMail({ to: o.customerEmail, ...toMail(customerOrderReceived({ company, number: o.number, name: o.customerName, link: orderLink(o.publicToken), quote })) });
    }
  };
  await notify().catch((e) => console.error("Upozornění se nepodařilo odeslat", e));
  return result;
}

function toMail(m: { subject: string; text: string }) {
  return { subject: m.subject, text: m.text };
}

export async function getOrderByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const order = await db.query.orders.findFirst({ where: eq(orders.publicToken, token) });
  if (!order) return null;
  const photos = await db.select({ id: orderPhotos.id }).from(orderPhotos).where(eq(orderPhotos.orderId, order.id));
  return { order, photoIds: photos.map((p) => p.id) };
}

export async function getOrderById(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const order = await db.query.orders.findFirst({ where: eq(orders.id, id) });
  if (!order) return null;
  const [photos, events] = await Promise.all([
    db.select().from(orderPhotos).where(eq(orderPhotos.orderId, id)).orderBy(orderPhotos.createdAt),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(desc(orderEvents.createdAt)),
  ]);
  return { order, photos, events };
}

export async function listOrders(opts: { statuses?: OrderStatus[]; q?: string; limit?: number } = {}) {
  const where: SQL[] = [];
  if (opts.statuses?.length) where.push(inArray(orders.status, opts.statuses));
  if (opts.q?.trim()) {
    const q = `%${opts.q.trim()}%`;
    where.push(or(ilike(orders.customerName, q), ilike(orders.customerPhone, q.replace(/\s/g, "")), ilike(orders.number, q))!);
  }
  return db
    .select()
    .from(orders)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(opts.limit ?? 200);
}

export interface OrderUpdate {
  status: OrderStatus;
  finalPrice: number | null;
  scheduledAt: Date | null;
  agreementNote: string | null;
  internalNote: string | null;
  notifyCustomer: boolean;
}

export async function updateOrder(id: string, patch: OrderUpdate, actorUserId: string) {
  const current = await db.query.orders.findFirst({ where: eq(orders.id, id) });
  if (!current) throw new OrderError("Objednávka neexistuje.");
  if (!canTransition(current.status, patch.status)) throw new OrderError("Tuto změnu stavu nelze provést.", "status");
  if (patch.status === "confirmed" && (patch.finalPrice === null || !patch.scheduledAt)) {
    throw new OrderError("Pro potvrzení vyplňte konečnou cenu i termín.", "finalPrice");
  }
  const [updated] = await db
    .update(orders)
    .set({ ...omit(patch, "notifyCustomer"), updatedAt: new Date() })
    .where(eq(orders.id, id))
    .returning();
  const changes: Record<string, unknown> = {};
  if (current.status !== patch.status) changes.status = { from: current.status, to: patch.status };
  if (current.finalPrice !== patch.finalPrice) changes.finalPrice = patch.finalPrice;
  if (String(current.scheduledAt) !== String(patch.scheduledAt)) changes.scheduledAt = patch.scheduledAt;
  if (Object.keys(changes).length) await db.insert(orderEvents).values({ orderId: id, type: "updated", data: changes, actorUserId });

  if (patch.notifyCustomer && updated?.customerEmail && changes.status) {
    const { company } = await getSettings();
    await sendMail({
      to: updated.customerEmail,
      ...customerStatusChanged({ company, number: updated.number, status: updated.status, finalPrice: updated.finalPrice, scheduledAt: updated.scheduledAt, link: orderLink(updated.publicToken) }),
    }).catch((e) => console.error(e));
  }
  return updated!;
}

function omit<T extends object, K extends keyof T>(o: T, k: K): Omit<T, K> {
  const { [k]: _, ...rest } = o;
  return rest;
}

export async function getPhoto(photoId: string) {
  if (!/^[0-9a-f-]{36}$/.test(photoId)) return null;
  return (await db.query.orderPhotos.findFirst({ where: eq(orderPhotos.id, photoId) })) ?? null;
}
