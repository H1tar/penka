import "server-only";
import { z } from "zod";

/**
 * Jediné místo, kde se čte konfigurace z prostředí. Zbytek aplikace používá `env`.
 * Přepnutí DEMO → PRODUCTION = změna APP_MODE (+ vyplnění produkčních hodnot).
 */
const schema = z
  .object({
    APP_MODE: z.enum(["demo", "production"]).default("demo"),
    DATABASE_URL: z.string().min(1),
    PUBLIC_BASE_URL: z.url().default("http://localhost:3000"),
    SESSION_SECRET: z.string().min(32, { error: "SESSION_SECRET musí mít alespoň 32 znaků" }),
    UPLOAD_DIR: z.string().default("./data/uploads"),
    MAIL_TRANSPORT: z.enum(["outbox", "smtp"]).default("outbox"),
    SMTP_URL: z.string().optional(),
    MAIL_FROM: z.string().default("Pěnka <objednavky@example.cz>"),
    OWNER_NOTIFY_EMAIL: z.union([z.literal(""), z.email()]).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.APP_MODE === "production") {
      if (/change-me/.test(v.SESSION_SECRET)) ctx.addIssue({ code: "custom", path: ["SESSION_SECRET"], message: "V produkci nastavte vlastní SESSION_SECRET" });
      if (v.MAIL_TRANSPORT === "smtp" && !v.SMTP_URL) ctx.addIssue({ code: "custom", path: ["SMTP_URL"], message: "Pro MAIL_TRANSPORT=smtp vyplňte SMTP_URL" });
    }
  });

function load() {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Neplatná konfigurace prostředí:\n${msg}`);
  }
  return parsed.data;
}

export const env = load();
export const isDemo = env.APP_MODE === "demo";
