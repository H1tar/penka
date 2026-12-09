import "server-only";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { sessions } from "../db/schema";

export type Role = "owner" | "manager";

/** Odhlásí uživatele ze všech zařízení (po změně hesla nebo deaktivaci). */
export async function destroyUserSessions(userId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}
