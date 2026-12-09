import { z } from "zod";

export const gameSettingsSchema = z.object({
  /** Hru po odeslání objednávky vůbec nabízet */
  enabled: z.boolean(),
  /** Dávat za dohrání bonus na příští objednávku */
  bonusEnabled: z.boolean(),
  bonusAmount: z.number().int().min(0).max(5000),
  /** Platnost bonusu ve dnech */
  validityDays: z.number().int().min(1).max(730),
  /** Bonus lze uplatnit jen na objednávku alespoň za… */
  minOrderForRedeem: z.number().int().min(0).max(100000),
  /** Kolik bonusů může jedno telefonní číslo získat za 365 dní */
  maxPerPhonePerYear: z.number().int().min(1).max(50),
  /** Kolik procent skvrn je potřeba vyčistit */
  winThreshold: z.number().int().min(50).max(100),
});
export type GameSettings = z.infer<typeof gameSettingsSchema>;

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  enabled: true,
  bonusEnabled: true,
  bonusAmount: 100,
  validityDays: 180,
  minOrderForRedeem: 1000,
  maxPerPhonePerYear: 2,
  winThreshold: 85,
};
