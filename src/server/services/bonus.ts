import "server-only";
import { randomInt } from "node:crypto";
import { and, count, eq, gt, isNull } from "drizzle-orm";
import { isDemo } from "@/config/env";
import { db } from "../db/client";
import { bonuses, orders } from "../db/schema";
import { getSettings } from "../repositories/settings";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newCode() {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `PENA-${s}`;
}

export type BonusCheck =
  | { ok: true; amount: number; code: string }
  | { ok: false; reason: string };

/** Ověří bonusový kód. Telefon se kontroluje až při odeslání objednávky. */
export async function checkBonus(code: string, opts: { phone?: string; orderTotal: number }): Promise<BonusCheck> {
  const row = await db.query.bonuses.findFirst({ where: eq(bonuses.code, code.toUpperCase()) });
  if (!row) return { ok: false, reason: "Tento kód neznáme. Zkontrolujte, jestli je opsaný správně." };
  if (row.redeemedOrderId) return { ok: false, reason: "Kód už byl použit." };
  if (row.expiresAt < new Date()) return { ok: false, reason: "Platnost kódu už vypršela." };
  if (opts.orderTotal < row.minOrder) return { ok: false, reason: `Kód platí pro objednávky od ${row.minOrder} Kč.` };
  if (opts.phone && opts.phone !== row.phone) return { ok: false, reason: "Kód platí jen pro telefonní číslo, na které byl vydán." };
  return { ok: true, amount: row.amount, code: row.code };
}

export type ClaimResult =
  | { ok: true; code: string; amount: number; expiresAt: Date; alreadyClaimed: boolean }
  | { ok: false; reason: string };

/** Vydá bonus za dohranou hru. Jeden bonus na objednávku, limit na telefon za rok. */
export async function claimGameBonus(publicToken: string): Promise<ClaimResult> {
  const { game } = await getSettings();
  if (!game.enabled || !game.bonusEnabled || game.bonusAmount <= 0) return { ok: false, reason: "Bonusy za hru jsou teď vypnuté." };

  const order = await db.query.orders.findFirst({ where: eq(orders.publicToken, publicToken) });
  if (!order) return { ok: false, reason: "Objednávku jsme nenašli." };
  if (order.status === "cancelled") return { ok: false, reason: "Ke zrušené objednávce bonus nedáváme." };

  const existing = await db.query.bonuses.findFirst({ where: eq(bonuses.sourceOrderId, order.id) });
  if (existing) return { ok: true, code: existing.code, amount: existing.amount, expiresAt: existing.expiresAt, alreadyClaimed: true };

  const yearAgo = new Date(Date.now() - 365 * 86400_000);
  const [c] = await db.select({ n: count() }).from(bonuses).where(and(eq(bonuses.phone, order.customerPhone), gt(bonuses.createdAt, yearAgo)));
  if ((c?.n ?? 0) >= game.maxPerPhonePerYear) return { ok: false, reason: "Na tohle číslo už jsme letos bonusy vydali. Děkujeme za věrnost!" };

  const expiresAt = new Date(Date.now() + game.validityDays * 86400_000);
  for (let attempt = 0; attempt < 5; attempt++) {
    const [row] = await db
      .insert(bonuses)
      .values({ code: newCode(), amount: game.bonusAmount, sourceOrderId: order.id, phone: order.customerPhone, expiresAt, minOrder: game.minOrderForRedeem, isDemo: order.isDemo || isDemo })
      .onConflictDoNothing()
      .returning();
    if (row) return { ok: true, code: row.code, amount: row.amount, expiresAt: row.expiresAt, alreadyClaimed: false };
    const again = await db.query.bonuses.findFirst({ where: eq(bonuses.sourceOrderId, order.id) });
    if (again) return { ok: true, code: again.code, amount: again.amount, expiresAt: again.expiresAt, alreadyClaimed: true };
  }
  return { ok: false, reason: "Bonus se nepodařilo vytvořit. Zkuste to prosím znovu." };
}

/** Atomicky označí bonus jako použitý (jen pokud ještě použitý nebyl). */
export async function redeemBonus(tx: Pick<typeof db, "update">, code: string, orderId: string): Promise<boolean> {
  const rows = await tx
    .update(bonuses)
    .set({ redeemedOrderId: orderId, redeemedAt: new Date() })
    .where(and(eq(bonuses.code, code), isNull(bonuses.redeemedOrderId), gt(bonuses.expiresAt, new Date())))
    .returning({ id: bonuses.id });
  return rows.length === 1;
}
