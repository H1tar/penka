import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { EMPTY_COMPANY, type Company } from "@/domain/company";
import { DEFAULT_GAME_SETTINGS, type GameSettings } from "@/domain/game";
import { DEFAULT_PRICING, normalizePricing, type PricingConfig } from "@/domain/pricing-config";
import { db } from "../db/client";
import { settings } from "../db/schema";

export interface AppSettings {
  company: Company;
  pricing: PricingConfig;
  game: GameSettings;
}

/** Načte nastavení; když chybí (čistá instance), založí výchozí. */
export async function loadSettings(): Promise<AppSettings> {
  const row = await db.query.settings.findFirst({ where: eq(settings.id, 1) });
  if (row) {
    return {
      company: { ...EMPTY_COMPANY, ...row.company },
      pricing: normalizePricing(row.pricing),
      game: { ...DEFAULT_GAME_SETTINGS, ...row.game },
    };
  }
  const initial = { company: EMPTY_COMPANY, pricing: DEFAULT_PRICING, game: DEFAULT_GAME_SETTINGS };
  await db.insert(settings).values({ id: 1, ...initial }).onConflictDoNothing();
  return initial;
}

/** V rámci jednoho požadavku se nastavení načte jen jednou. */
export const getSettings = cache(loadSettings);

export async function saveSettings(patch: Partial<AppSettings>): Promise<void> {
  await loadSettings();
  await db
    .update(settings)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(settings.id, 1));
}
