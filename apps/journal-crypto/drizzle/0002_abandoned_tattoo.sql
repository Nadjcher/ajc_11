ALTER TABLE "trades" ADD COLUMN "fees" numeric(28, 8) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_fees_check" CHECK ("trades"."fees" >= 0);