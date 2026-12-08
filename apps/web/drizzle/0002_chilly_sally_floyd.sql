ALTER TABLE "logs" ADD COLUMN "spoiler_ai" text;--> statement-breakpoint
ALTER TABLE "logs" ADD COLUMN "spoiler_ai_reason" text;--> statement-breakpoint
ALTER TABLE "logs" ADD COLUMN "spoiler_ai_by" text;--> statement-breakpoint
ALTER TABLE "logs" ADD COLUMN "spoiler_ai_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "logs" ADD COLUMN "spoiler_ai_tries" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX "logs_spoiler_ai_idx" ON "logs" USING btree ("spoiler_ai");