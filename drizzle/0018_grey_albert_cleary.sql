CREATE TABLE "chat_mode_sessions" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"chat_id" varchar(191) NOT NULL,
	"model_used" varchar(256),
	"injected_memory_ids" jsonb DEFAULT '[]'::jsonb,
	"memories_injected_count" integer DEFAULT 0,
	"pending_follow_ups_count" integer DEFAULT 0,
	"session_started_at" timestamp DEFAULT now() NOT NULL,
	"session_ended_at" timestamp,
	"message_count" integer DEFAULT 0,
	"summary_generated" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "chat_mode_sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "follow_up_tasks" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"source_summary_id" varchar(191),
	"goal_id" varchar(191),
	"task_text" text NOT NULL,
	"follow_up_prompt" text,
	"category" varchar(256) DEFAULT 'action',
	"status" varchar(256) DEFAULT 'pending' NOT NULL,
	"due_date" timestamp,
	"completed_at" timestamp,
	"completion_notes" text,
	"priority" integer DEFAULT 5 NOT NULL,
	"followed_up_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "follow_up_tasks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "session_summaries" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"chat_id" varchar(191) NOT NULL,
	"summary" text NOT NULL,
	"topics" jsonb DEFAULT '[]'::jsonb,
	"emotional_tone" varchar(256),
	"action_items" jsonb DEFAULT '[]'::jsonb,
	"goals_referenced" jsonb DEFAULT '[]'::jsonb,
	"memories_extracted" integer DEFAULT 0,
	"chat_mode" varchar(256) DEFAULT 'chat',
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "session_summaries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "user_memories" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"memory_type" varchar(256) DEFAULT 'fact' NOT NULL,
	"content" text NOT NULL,
	"metadata" jsonb,
	"importance_score" integer DEFAULT 5 NOT NULL,
	"source_type" varchar(256) DEFAULT 'chat' NOT NULL,
	"source_chat_id" varchar(191),
	"last_accessed_at" timestamp DEFAULT now(),
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "user_memories" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "chat_mode_sessions" ADD CONSTRAINT "chat_mode_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_mode_sessions" ADD CONSTRAINT "chat_mode_sessions_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follow_up_tasks" ADD CONSTRAINT "follow_up_tasks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follow_up_tasks" ADD CONSTRAINT "follow_up_tasks_source_summary_id_session_summaries_id_fk" FOREIGN KEY ("source_summary_id") REFERENCES "public"."session_summaries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follow_up_tasks" ADD CONSTRAINT "follow_up_tasks_goal_id_therapy_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."therapy_goals"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_summaries" ADD CONSTRAINT "session_summaries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_summaries" ADD CONSTRAINT "session_summaries_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_memories" ADD CONSTRAINT "user_memories_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_memories" ADD CONSTRAINT "user_memories_source_chat_id_chats_id_fk" FOREIGN KEY ("source_chat_id") REFERENCES "public"."chats"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chat_mode_sessions_user_id_idx" ON "chat_mode_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "chat_mode_sessions_chat_id_idx" ON "chat_mode_sessions" USING btree ("chat_id");--> statement-breakpoint
CREATE INDEX "chat_mode_sessions_started_at_idx" ON "chat_mode_sessions" USING btree ("session_started_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "follow_up_tasks_user_id_idx" ON "follow_up_tasks" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "follow_up_tasks_status_idx" ON "follow_up_tasks" USING btree ("status");--> statement-breakpoint
CREATE INDEX "follow_up_tasks_due_date_idx" ON "follow_up_tasks" USING btree ("due_date");--> statement-breakpoint
CREATE INDEX "follow_up_tasks_priority_idx" ON "follow_up_tasks" USING btree ("priority");--> statement-breakpoint
CREATE INDEX "session_summaries_user_id_idx" ON "session_summaries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_summaries_chat_id_idx" ON "session_summaries" USING btree ("chat_id");--> statement-breakpoint
CREATE INDEX "session_summaries_created_at_idx" ON "session_summaries" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "user_memories_user_id_idx" ON "user_memories" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_memories_type_idx" ON "user_memories" USING btree ("memory_type");--> statement-breakpoint
CREATE INDEX "user_memories_importance_idx" ON "user_memories" USING btree ("importance_score");--> statement-breakpoint
CREATE INDEX "user_memories_active_idx" ON "user_memories" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "user_memories_created_at_idx" ON "user_memories" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE POLICY "users_manage_own_chat_mode_sessions" ON "chat_mode_sessions" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_follow_up_tasks" ON "follow_up_tasks" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_summaries" ON "session_summaries" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_memories" ON "user_memories" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));