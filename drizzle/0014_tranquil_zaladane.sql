CREATE TABLE "activity_entries" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"activity_type" varchar(256) NOT NULL,
	"duration_minutes" integer NOT NULL,
	"intensity_level" integer NOT NULL,
	"mood_before" integer,
	"mood_after" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activity_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "clinical_assessments" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"assessment_type" varchar(256) NOT NULL,
	"responses" jsonb NOT NULL,
	"total_score" integer NOT NULL,
	"severity_level" varchar(256) NOT NULL,
	"subscale_scores" jsonb,
	"administered_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clinical_assessments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "drug_interactions" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"drug_a" varchar(256) NOT NULL,
	"drug_b" varchar(256) NOT NULL,
	"severity_level" varchar(256) NOT NULL,
	"mechanism" text,
	"clinical_effect" text,
	"management_advice" text,
	"sources" jsonb DEFAULT '[]'::jsonb,
	"last_verified_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "drug_interactions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "environment_entries" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"weather_condition" varchar(256),
	"temp_celsius" double precision,
	"humidity_percent" double precision,
	"uv_index" double precision,
	"air_quality_pm25" double precision,
	"noise_level" integer,
	"location_city" varchar(256),
	"light_exposure_hours" double precision,
	"seasonal_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "environment_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "local_facilities" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"zip_code" varchar(20) NOT NULL,
	"facility_name" varchar(256) NOT NULL,
	"service_type" varchar(256),
	"address" text,
	"phone" varchar(50),
	"distance_miles" double precision,
	"location_coordinates" jsonb,
	"last_checked_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "local_facilities" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "mental_health_scores" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"composite_score" integer NOT NULL,
	"depression_score" integer,
	"anxiety_score" integer,
	"stress_score" integer,
	"mood_trend_score" integer,
	"sleep_score" integer,
	"social_score" integer,
	"activity_score" integer,
	"coping_score" integer,
	"risk_level" varchar(256) NOT NULL,
	"contributing_factors" jsonb DEFAULT '[]'::jsonb,
	"ai_analysis" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mental_health_scores" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "mood_entries" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"mood_score" integer NOT NULL,
	"emotion_tags" jsonb DEFAULT '[]'::jsonb,
	"energy_level" integer NOT NULL,
	"notes" text,
	"triggers" jsonb DEFAULT '[]'::jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mood_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "nutrition_entries" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"food_name" text NOT NULL,
	"calories_kcal" double precision NOT NULL,
	"protein_grams" double precision DEFAULT 0,
	"carbs_grams" double precision DEFAULT 0,
	"fats_grams" double precision DEFAULT 0,
	"sugar_grams" double precision DEFAULT 0,
	"sodium_mg" double precision DEFAULT 0,
	"barcode" varchar(256),
	"fdc_id" varchar(256),
	"meal_quality" integer,
	"hydration_liters" double precision DEFAULT 0,
	"caffeine_intake_mg" integer DEFAULT 0,
	"alcohol_intake_units" double precision DEFAULT 0,
	"source" varchar(256) DEFAULT 'manual',
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "nutrition_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "personality_assessments" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"assessment_type" varchar(256) NOT NULL,
	"responses" jsonb NOT NULL,
	"dimension_scores" jsonb NOT NULL,
	"result_summary" text,
	"administered_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "personality_assessments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "preventive_recommendations" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"age" integer NOT NULL,
	"sex" varchar(256) NOT NULL,
	"recommendation_id" varchar(256) NOT NULL,
	"title" text NOT NULL,
	"short_description" text,
	"url" text,
	"category" varchar(256),
	"last_updated" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "preventive_recommendations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sleep_entries" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"duration_hours" double precision NOT NULL,
	"quality_rating" integer NOT NULL,
	"disturbances" jsonb DEFAULT '[]'::jsonb,
	"bedtime" timestamp,
	"wake_time" timestamp,
	"dreams" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sleep_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "social_entries" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"interaction_count" integer NOT NULL,
	"isolation_score" integer NOT NULL,
	"relationship_quality" integer NOT NULL,
	"event_type" varchar(256),
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "social_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "stress_events" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"stressor_type" varchar(256) NOT NULL,
	"severity" integer NOT NULL,
	"coping_response" text,
	"outcome" varchar(256),
	"notes" text,
	"duration_minutes" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "stress_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "substance_entries" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"substance_type" varchar(256),
	"amount" varchar(256),
	"frequency" varchar(256),
	"medication_adherence" boolean DEFAULT true,
	"withdrawal_symptoms" jsonb DEFAULT '[]'::jsonb,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "substance_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "therapy_goals" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"title" varchar(256) NOT NULL,
	"description" text,
	"category" varchar(256),
	"target_date" timestamp,
	"status" varchar(256) DEFAULT 'pending',
	"progress_percent" integer DEFAULT 0,
	"milestones" jsonb DEFAULT '[]'::jsonb,
	"streak_days" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "therapy_goals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "thought_records" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"situation" text NOT NULL,
	"automatic_thought" text NOT NULL,
	"emotion" text NOT NULL,
	"emotion_intensity" integer NOT NULL,
	"cognitive_distortion" varchar(256),
	"rational_response" text NOT NULL,
	"new_emotion_intensity" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "thought_records" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "user_medications" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"medication_name" varchar(256) NOT NULL,
	"rxcui" varchar(256),
	"fda_ndc" varchar(256),
	"dosage" varchar(256),
	"frequency" varchar(256),
	"prescribed_for" varchar(256),
	"start_date" timestamp,
	"end_date" timestamp,
	"is_active" boolean DEFAULT true NOT NULL,
	"side_effects" jsonb DEFAULT '[]'::jsonb,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "user_medications" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "activity_entries" ADD CONSTRAINT "activity_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinical_assessments" ADD CONSTRAINT "clinical_assessments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "environment_entries" ADD CONSTRAINT "environment_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "local_facilities" ADD CONSTRAINT "local_facilities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mental_health_scores" ADD CONSTRAINT "mental_health_scores_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mood_entries" ADD CONSTRAINT "mood_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nutrition_entries" ADD CONSTRAINT "nutrition_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personality_assessments" ADD CONSTRAINT "personality_assessments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preventive_recommendations" ADD CONSTRAINT "preventive_recommendations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sleep_entries" ADD CONSTRAINT "sleep_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_entries" ADD CONSTRAINT "social_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stress_events" ADD CONSTRAINT "stress_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "substance_entries" ADD CONSTRAINT "substance_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "therapy_goals" ADD CONSTRAINT "therapy_goals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thought_records" ADD CONSTRAINT "thought_records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_medications" ADD CONSTRAINT "user_medications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_entries_user_id_idx" ON "activity_entries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "activity_entries_date_idx" ON "activity_entries" USING btree ("date");--> statement-breakpoint
CREATE INDEX "clinical_assessments_user_id_idx" ON "clinical_assessments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "clinical_assessments_type_idx" ON "clinical_assessments" USING btree ("assessment_type");--> statement-breakpoint
CREATE INDEX "drug_interactions_pair_idx" ON "drug_interactions" USING btree ("drug_a","drug_b");--> statement-breakpoint
CREATE INDEX "environment_entries_user_id_idx" ON "environment_entries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "environment_entries_date_idx" ON "environment_entries" USING btree ("date");--> statement-breakpoint
CREATE INDEX "local_facilities_user_id_idx" ON "local_facilities" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "mental_health_scores_user_id_idx" ON "mental_health_scores" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "mental_health_scores_date_idx" ON "mental_health_scores" USING btree ("date");--> statement-breakpoint
CREATE INDEX "mood_entries_user_id_idx" ON "mood_entries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "mood_entries_date_idx" ON "mood_entries" USING btree ("date");--> statement-breakpoint
CREATE INDEX "nutrition_entries_user_id_idx" ON "nutrition_entries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "nutrition_entries_date_idx" ON "nutrition_entries" USING btree ("date");--> statement-breakpoint
CREATE INDEX "personality_assessments_user_id_idx" ON "personality_assessments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "personality_assessments_type_idx" ON "personality_assessments" USING btree ("assessment_type");--> statement-breakpoint
CREATE INDEX "preventive_recommendations_user_id_idx" ON "preventive_recommendations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sleep_entries_user_id_idx" ON "sleep_entries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sleep_entries_date_idx" ON "sleep_entries" USING btree ("date");--> statement-breakpoint
CREATE INDEX "social_entries_user_id_idx" ON "social_entries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "social_entries_date_idx" ON "social_entries" USING btree ("date");--> statement-breakpoint
CREATE INDEX "stress_events_user_id_idx" ON "stress_events" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "stress_events_date_idx" ON "stress_events" USING btree ("date");--> statement-breakpoint
CREATE INDEX "substance_entries_user_id_idx" ON "substance_entries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "substance_entries_date_idx" ON "substance_entries" USING btree ("date");--> statement-breakpoint
CREATE INDEX "therapy_goals_user_id_idx" ON "therapy_goals" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "thought_records_user_id_idx" ON "thought_records" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "thought_records_date_idx" ON "thought_records" USING btree ("date");--> statement-breakpoint
CREATE INDEX "user_medications_user_id_idx" ON "user_medications" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "users_manage_own_activity_entries" ON "activity_entries" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_clinical_assessments" ON "clinical_assessments" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "anyone_can_read_interactions" ON "drug_interactions" AS PERMISSIVE FOR SELECT TO public USING (true);--> statement-breakpoint
CREATE POLICY "users_manage_own_environment_entries" ON "environment_entries" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_facilities" ON "local_facilities" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_mhs" ON "mental_health_scores" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_mood_entries" ON "mood_entries" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_nutrition_entries" ON "nutrition_entries" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_personality_assessments" ON "personality_assessments" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_recommendations" ON "preventive_recommendations" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_sleep_entries" ON "sleep_entries" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_social_entries" ON "social_entries" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_stress_events" ON "stress_events" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_substance_entries" ON "substance_entries" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_goals" ON "therapy_goals" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_thought_records" ON "thought_records" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_medications" ON "user_medications" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));