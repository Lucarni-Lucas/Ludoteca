ALTER TYPE "public"."journal_entry_kind" ADD VALUE 'log';--> statement-breakpoint
CREATE TABLE "journal_entry_reason" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"journal_entry_id" uuid NOT NULL,
	"reason_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "journal_entry_reason_entry_reason_unique" UNIQUE("journal_entry_id","reason_id")
);
--> statement-breakpoint
ALTER TABLE "journal_entry_reason" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "reason" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"position" integer NOT NULL,
	"system_key" text,
	"removed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reason_user_system_key_unique" UNIQUE("user_id","system_key")
);
--> statement-breakpoint
ALTER TABLE "reason" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP INDEX "journal_entry_library_game_id_idx";--> statement-breakpoint
ALTER TABLE "journal_entry" ALTER COLUMN "from_status_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "journal_entry" ALTER COLUMN "to_status_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "show_score_label" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "library_game" ADD COLUMN "review" text;--> statement-breakpoint
ALTER TABLE "library_game" ADD COLUMN "tags" text[];--> statement-breakpoint
ALTER TABLE "journal_entry" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "journal_entry" ADD COLUMN "duration_minutes" integer;--> statement-breakpoint
ALTER TABLE "journal_entry" ADD COLUMN "played_minutes" integer;--> statement-breakpoint
ALTER TABLE "status" ADD COLUMN "active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "status" ADD COLUMN "removed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "journal_entry_reason" ADD CONSTRAINT "journal_entry_reason_journal_entry_id_journal_entry_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entry"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_entry_reason" ADD CONSTRAINT "journal_entry_reason_reason_id_reason_id_fk" FOREIGN KEY ("reason_id") REFERENCES "public"."reason"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "journal_entry_reason_user_id_idx" ON "journal_entry_reason" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "journal_entry_reason_reason_id_idx" ON "journal_entry_reason" USING btree ("reason_id");--> statement-breakpoint
CREATE INDEX "journal_entry_library_game_occurred_on_idx" ON "journal_entry" USING btree ("library_game_id","occurred_on");