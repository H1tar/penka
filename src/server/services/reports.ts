import "server-only";
import { count, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "../db/client";
import { orders, outbox } from "../db/schema";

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
