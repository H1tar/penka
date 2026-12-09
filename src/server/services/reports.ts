import "server-only";
import { count, desc, eq, gte, isNotNull, sql, sum } from "drizzle-orm";
import { db } from "../db/client";
import { bonuses, orders, outbox } from "../db/schema";

export async function bonusOverview() {
  const [issued, redeemed, list] = await Promise.all([
    db.select({ n: count(), total: sum(bonuses.amount) }).from(bonuses),
    db.select({ n: count(), total: sum(bonuses.amount) }).from(bonuses).where(isNotNull(bonuses.redeemedOrderId)),
    db.select().from(bonuses).orderBy(desc(bonuses.createdAt)).limit(20),
  ]);
  return { issued: issued[0], redeemed: redeemed[0], list };
}

export async function systemOverview() {
  const since = new Date(Date.now() - 30 * 86400_000);
  const [byStatus, last30, mail, demoRows] = await Promise.all([
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
    db.select({ n: count() }).from(orders).where(gte(orders.createdAt, since)),
    db.select().from(outbox).orderBy(desc(outbox.createdAt)).limit(15),
    db.select({ n: count() }).from(orders).where(eq(orders.isDemo, true)),
  ]);
  const dbInfo = await db.execute<{ v: string }>(sql`select version() as v`);
  return { byStatus, last30: last30[0]?.n ?? 0, mail, demoOrders: demoRows[0]?.n ?? 0, dbVersion: String(dbInfo[0]?.v ?? "").split(" on ")[0] };
}
