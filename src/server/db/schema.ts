import { sql } from "drizzle-orm";
import { boolean, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import type { Company } from "@/domain/company";
import type { GameSettings } from "@/domain/game";
import type { OrderItemInput } from "@/domain/order-input";
import type { OrderStatus } from "@/domain/order-status";
import type { Quote } from "@/domain/pricing";
import type { PricingConfig } from "@/domain/pricing-config";

const ts = (name: string) => timestamp(name, { withTimezone: true });

/**
 * Každá instance = jedna firma = jedna databáze. Nastavení firmy je proto v tabulce s jediným řádkem.
 * Sloupec `is_demo` označuje ukázková data, aby šla jedním příkazem smazat (npm run demo:purge).
 */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  company: jsonb("company").$type<Company>().notNull(),
  pricing: jsonb("pricing").$type<PricingConfig>().notNull(),
  game: jsonb("game").$type<GameSettings>().notNull(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    role: text("role").$type<"owner" | "manager">().notNull(),
    passwordHash: text("password_hash").notNull(),
    active: boolean("active").notNull().default(true),
    isDemo: boolean("is_demo").notNull().default(false),
    lastLoginAt: ts("last_login_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_email_uq").on(sql`lower(${t.email})`)],
);

export const sessions = pgTable(
  "sessions",
  {
    /** SHA-256 hash tokenu z cookie – samotný token v databázi není */
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: ts("expires_at").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export interface OrderAddress {
  street: string;
  city: string;
  zip: string;
}

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Čitelné číslo pro zákazníka, např. PN-2612-0042 */
    number: text("number").notNull(),
    /** Neuhodnutelný token pro osobní odkaz zákazníka */
    publicToken: text("public_token").notNull(),
    /** Klíč z formuláře – opakované odeslání nevytvoří duplicitu */
    idempotencyKey: uuid("idempotency_key").notNull(),
    status: text("status").$type<OrderStatus>().notNull().default("new"),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    customerEmail: text("customer_email"),
    address: jsonb("address").$type<OrderAddress>().notNull(),
    preferredDays: jsonb("preferred_days").$type<string[]>().notNull(),
    preferredTime: text("preferred_time").notNull(),
    comment: text("comment"),
    storageInterest: boolean("storage_interest").notNull().default(false),
    items: jsonb("items").$type<OrderItemInput[]>().notNull(),
    /** Snímek výpočtu v okamžiku odeslání (ceník se může později změnit) */
    estimate: jsonb("estimate").$type<Quote>().notNull(),
    needsPhotoEstimate: boolean("needs_photo_estimate").notNull().default(false),
    bonusCode: text("bonus_code"),
    /** Dohoda po telefonu */
    finalPrice: integer("final_price"),
    scheduledAt: ts("scheduled_at"),
    /** Text dohody, který vidí zákazník */
    agreementNote: text("agreement_note"),
    /** Interní poznámka – zákazník ji nevidí */
    internalNote: text("internal_note"),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("orders_idem_uq").on(t.idempotencyKey),
    uniqueIndex("orders_token_uq").on(t.publicToken),
    uniqueIndex("orders_number_uq").on(t.number),
    index("orders_status_idx").on(t.status, t.createdAt),
  ],
);

export const orderPhotos = pgTable(
  "order_photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    storageKey: text("storage_key").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("order_photos_order_idx").on(t.orderId)],
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId, t.createdAt)],
);

export const bonuses = pgTable(
  "bonuses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull(),
    amount: integer("amount").notNull(),
    /** Objednávka, za kterou byl bonus získán (jeden bonus na objednávku) */
    sourceOrderId: uuid("source_order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    phone: text("phone").notNull(),
    expiresAt: ts("expires_at").notNull(),
    minOrder: integer("min_order").notNull().default(0),
    redeemedOrderId: uuid("redeemed_order_id").references(() => orders.id, { onDelete: "set null" }),
    redeemedAt: ts("redeemed_at"),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("bonuses_code_uq").on(t.code), uniqueIndex("bonuses_source_uq").on(t.sourceOrderId), index("bonuses_phone_idx").on(t.phone)],
);

/** Fronta odchozích zpráv (e-maily). V DEMO režimu se jen ukládají sem a nic se neodesílá. */
export const outbox = pgTable("outbox", {
  id: uuid("id").primaryKey().defaultRandom(),
  channel: text("channel").notNull().default("email"),
  to: text("to").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  status: text("status").$type<"queued" | "sent" | "failed" | "skipped">().notNull().default("queued"),
  error: text("error"),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: ts("created_at").notNull().defaultNow(),
  sentAt: ts("sent_at"),
});
