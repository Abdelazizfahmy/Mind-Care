CREATE TABLE "medical_reports" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"title" text NOT NULL,
	"report_type" varchar(256) NOT NULL,
	"file_url" text NOT NULL,
	"file_type" varchar(256) NOT NULL,
	"notes" text,
	"analysis_result" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "medical_reports" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "has_previous_diagnosis" varchar(256);--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "previous_diagnoses" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "current_therapy" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "relationship_status" varchar(256);--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "primary_stressors" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "sleep_habits" varchar(256);--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "dietary_preferences" varchar(256);--> statement-breakpoint
ALTER TABLE "medical_reports" ADD CONSTRAINT "medical_reports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "medical_reports_user_id_idx" ON "medical_reports" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "users_manage_own_medical_reports" ON "medical_reports" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));