CREATE TYPE "public"."steam_sync_failure" AS ENUM('unavailable', 'private');--> statement-breakpoint
ALTER TABLE "copy" ADD COLUMN "store_account_id" text;--> statement-breakpoint
ALTER TABLE "copy" ADD COLUMN "missing_since" date;--> statement-breakpoint
ALTER TABLE "store_connection" ADD COLUMN "initial_load_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "store_connection" ADD COLUMN "last_sync_failed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "store_connection" ADD COLUMN "last_sync_failure" "steam_sync_failure";--> statement-breakpoint
ALTER TABLE "store_connection" ADD COLUMN "notice_seen_at" timestamp with time zone;