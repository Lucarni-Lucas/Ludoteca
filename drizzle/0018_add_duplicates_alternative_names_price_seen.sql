CREATE TABLE "price_seen" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"library_game_id" uuid NOT NULL,
	"store_id" uuid NOT NULL,
	"url" text,
	"price" numeric(14, 2),
	"currency" text,
	"seen_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "price_seen" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "catalog_game" ADD COLUMN "alternative_names" text[];--> statement-breakpoint
ALTER TABLE "library_game" ADD COLUMN "warn_duplicate" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "price_seen" ADD CONSTRAINT "price_seen_library_game_id_library_game_id_fk" FOREIGN KEY ("library_game_id") REFERENCES "public"."library_game"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_seen" ADD CONSTRAINT "price_seen_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "price_seen_user_id_idx" ON "price_seen" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "price_seen_library_game_id_idx" ON "price_seen" USING btree ("library_game_id");