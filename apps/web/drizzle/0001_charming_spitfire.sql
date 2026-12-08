CREATE TABLE "mission_claims" (
	"user_id" uuid NOT NULL,
	"week" text NOT NULL,
	"mission" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mission_claims_user_id_week_mission_pk" PRIMARY KEY("user_id","week","mission")
);
--> statement-breakpoint
ALTER TABLE "mission_claims" ADD CONSTRAINT "mission_claims_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mission_claims_created_idx" ON "mission_claims" USING btree ("created_at");