CREATE TABLE "doctors" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"name" varchar(256) NOT NULL,
	"specialty" varchar(256) NOT NULL,
	"clinic_name" varchar(256),
	"city" varchar(256) NOT NULL,
	"country" varchar(256) NOT NULL,
	"address" text,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"contact_number" varchar(256),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "doctors" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "personality_profiles" (
	"user_id" varchar(255) PRIMARY KEY NOT NULL,
	"strengths" text,
	"weaknesses" text,
	"secret_powers" text,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "personality_profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "user_profiles" (
	"user_id" varchar(255) PRIMARY KEY NOT NULL,
	"age_group" varchar(256),
	"gender" varchar(256),
	"country" varchar(256),
	"city" varchar(256),
	"demographic_group" varchar(256),
	"onboarded" boolean DEFAULT false NOT NULL,
	"interests" jsonb DEFAULT '[]'::jsonb,
	"focus_areas" jsonb DEFAULT '[]'::jsonb,
	"hobbies" jsonb DEFAULT '[]'::jsonb,
	"location_permission" boolean DEFAULT false NOT NULL,
	"latitude" double precision,
	"longitude" double precision,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "user_profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "personality_profiles" ADD CONSTRAINT "personality_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "doctors_location_idx" ON "doctors" USING btree ("latitude","longitude");--> statement-breakpoint
CREATE INDEX "doctors_city_country_idx" ON "doctors" USING btree ("city","country");--> statement-breakpoint
CREATE POLICY "anyone_can_read_doctors" ON "doctors" AS PERMISSIVE FOR SELECT TO public USING (true);--> statement-breakpoint
CREATE POLICY "users_manage_own_personality" ON "personality_profiles" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_profile" ON "user_profiles" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));