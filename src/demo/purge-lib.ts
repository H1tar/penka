import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { bonuses, orderPhotos, orders, outbox, users } from "@/server/db/schema";
import { getStorage } from "@/server/adapters/storage";

/** Smaže všechna data označená jako ukázková (is_demo = true) včetně souborů. */
export async function purgeDemo() {
  const photos = await db.select({ key: orderPhotos.storageKey }).from(orderPhotos).where(eq(orderPhotos.isDemo, true));
  const storage = getStorage();
  await Promise.all(photos.map((p) => storage.remove(p.key)));
  await db.delete(bonuses).where(eq(bonuses.isDemo, true));
  await db.delete(orders).where(eq(orders.isDemo, true));
  await db.delete(outbox).where(eq(outbox.isDemo, true));
  await db.delete(users).where(eq(users.isDemo, true));
  return { photos: photos.length };
}
