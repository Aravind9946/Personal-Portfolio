CREATE TYPE "public"."publish_run_status" AS ENUM('started', 'succeeded', 'failed');--> statement-breakpoint
CREATE TABLE "publish_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_by_id" uuid,
	"publish_status" "publish_run_status" DEFAULT 'started' NOT NULL,
	"hosting_build_id" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "publish_history" ADD CONSTRAINT "publish_history_published_by_id_admin_users_id_fk" FOREIGN KEY ("published_by_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "publish_history_started" ON "publish_history" USING btree ("started_at");