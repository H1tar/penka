import "server-only";
import { eq } from "drizzle-orm";
import { env, isDemo } from "@/config/env";
import { db } from "../db/client";
import { outbox } from "../db/schema";

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

/**
 * Odesílání e-mailů přes frontu `outbox`.
 * - MAIL_TRANSPORT=outbox (výchozí, DEMO): zpráva se jen uloží, v kabinetu je vidět v Nastavení.
 * - MAIL_TRANSPORT=smtp: zpráva se uloží a hned odešle přes SMTP (nodemailer).
 * Chyba odeslání nikdy neshodí uložení objednávky.
 */
export async function sendMail(msg: MailMessage): Promise<void> {
  const [row] = await db
    .insert(outbox)
    .values({ to: msg.to, subject: msg.subject, body: msg.text, isDemo, status: env.MAIL_TRANSPORT === "smtp" && !isDemo ? "queued" : "skipped" })
    .returning({ id: outbox.id });
  if (!row || env.MAIL_TRANSPORT !== "smtp" || isDemo) return;
  try {
    const nodemailer = await import("nodemailer");
    const transport = nodemailer.createTransport(env.SMTP_URL!);
    await transport.sendMail({ from: env.MAIL_FROM, to: msg.to, subject: msg.subject, text: msg.text });
    await db.update(outbox).set({ status: "sent", sentAt: new Date() }).where(eq(outbox.id, row.id));
  } catch (e) {
    await db
      .update(outbox)
      .set({ status: "failed", error: e instanceof Error ? e.message : String(e) })
      .where(eq(outbox.id, row.id));
  }
}
