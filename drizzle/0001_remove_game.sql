DROP TABLE "bonuses" CASCADE;--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN "bonus_code";--> statement-breakpoint
ALTER TABLE "settings" DROP COLUMN "game";