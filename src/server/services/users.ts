import "server-only";
import { and, asc, count, eq, ne, sql } from "drizzle-orm";
import { isDemo } from "@/config/env";
import { hashPassword, PASSWORD_MIN_LENGTH, verifyPassword } from "../auth/password";
import { destroyUserSessions, type Role } from "../auth/session-store";
import { db } from "../db/client";
import { users } from "../db/schema";

export class UserError extends Error {}

export async function authenticate(email: string, password: string) {
  const user = await db.query.users.findFirst({ where: sql`lower(${users.email}) = ${email.trim().toLowerCase()}` });
  // Ověření hesla proběhne i u neexistujícího účtu, aby se z doby odpovědi nedalo poznat, že účet existuje.
  const ok = await verifyPassword(password, user?.passwordHash ?? "scrypt$16384$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");
  if (!user || !ok || !user.active) return null;
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  return user;
}

export async function listUsers() {
  return db
    .select({ id: users.id, email: users.email, name: users.name, role: users.role, active: users.active, lastLoginAt: users.lastLoginAt, isDemo: users.isDemo })
    .from(users)
    .orderBy(asc(users.createdAt));
}

export async function createUser(p: { email: string; name: string; role: Role; password: string; isDemo?: boolean }) {
  if (p.password.length < PASSWORD_MIN_LENGTH) throw new UserError(`Heslo musí mít alespoň ${PASSWORD_MIN_LENGTH} znaků.`);
  const exists = await db.query.users.findFirst({ where: sql`lower(${users.email}) = ${p.email.trim().toLowerCase()}` });
  if (exists) throw new UserError("Uživatel s tímto e-mailem už existuje.");
  const [u] = await db
    .insert(users)
    .values({ email: p.email.trim().toLowerCase(), name: p.name.trim(), role: p.role, passwordHash: await hashPassword(p.password), isDemo: p.isDemo ?? isDemo })
    .returning();
  return u!;
}

async function ensureOwnerRemains(userId: string) {
  const [c] = await db
    .select({ n: count() })
    .from(users)
    .where(and(eq(users.role, "owner"), eq(users.active, true), ne(users.id, userId)));
  if ((c?.n ?? 0) === 0) throw new UserError("V kabinetu musí zůstat alespoň jeden aktivní majitel.");
}

export async function setUserActive(userId: string, active: boolean, actorId: string) {
  if (userId === actorId && !active) throw new UserError("Sami sebe deaktivovat nemůžete.");
  if (!active) await ensureOwnerRemains(userId);
  await db.update(users).set({ active }).where(eq(users.id, userId));
  if (!active) await destroyUserSessions(userId);
}

export async function setUserRole(userId: string, role: Role) {
  if (role !== "owner") await ensureOwnerRemains(userId);
  await db.update(users).set({ role }).where(eq(users.id, userId));
}

export async function resetPassword(userId: string, password: string) {
  if (password.length < PASSWORD_MIN_LENGTH) throw new UserError(`Heslo musí mít alespoň ${PASSWORD_MIN_LENGTH} znaků.`);
  await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, userId));
  await destroyUserSessions(userId);
}
