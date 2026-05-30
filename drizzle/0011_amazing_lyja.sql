CREATE TABLE "bookmarks" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"url" text NOT NULL,
	"title" text NOT NULL,
	"snippet" text,
	"favicon" text,
	"tags" json DEFAULT '[]'::json,
	"chat_id" varchar(191),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bookmarks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "knowledge_items" (
	"id" varchar(191) PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"url" text NOT NULL,
	"title" text NOT NULL,
	"content_markdown" text NOT NULL,
	"content_summary" text,
	"tags" json DEFAULT '[]'::json,
	"source_type" varchar(256) DEFAULT 'manual' NOT NULL,
	"crawl_job_id" varchar(191),
	"chat_id" varchar(191),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "knowledge_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"email" varchar(256) NOT NULL,
	"role" varchar(256) DEFAULT 'user' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "parts" ADD COLUMN "tool_scrape_input" json;--> statement-breakpoint
ALTER TABLE "parts" ADD COLUMN "tool_scrape_output" json;--> statement-breakpoint
ALTER TABLE "parts" ADD COLUMN "tool_crawl_input" json;--> statement-breakpoint
ALTER TABLE "parts" ADD COLUMN "tool_crawl_output" json;--> statement-breakpoint
ALTER TABLE "parts" ADD COLUMN "tool_map_input" json;--> statement-breakpoint
ALTER TABLE "parts" ADD COLUMN "tool_map_output" json;--> statement-breakpoint
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "knowledge_items" ADD CONSTRAINT "knowledge_items_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bookmarks_user_id_idx" ON "bookmarks" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "bookmarks_url_idx" ON "bookmarks" USING btree ("url");--> statement-breakpoint
CREATE INDEX "bookmarks_created_at_idx" ON "bookmarks" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "knowledge_items_user_id_idx" ON "knowledge_items" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "knowledge_items_url_idx" ON "knowledge_items" USING btree ("url");--> statement-breakpoint
CREATE INDEX "knowledge_items_source_type_idx" ON "knowledge_items" USING btree ("source_type");--> statement-breakpoint
CREATE INDEX "knowledge_items_created_at_idx" ON "knowledge_items" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "users_email_idx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE POLICY "users_manage_own_bookmarks" ON "bookmarks" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own_knowledge" ON "knowledge_items" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id', true)) WITH CHECK (user_id = current_setting('app.current_user_id', true));--> statement-breakpoint
CREATE POLICY "users_manage_own" ON "users" AS PERMISSIVE FOR ALL TO public USING (id = current_setting('app.current_user_id', true) OR (SELECT role FROM users WHERE id = current_setting('app.current_user_id', true)) = 'admin') WITH CHECK (id = current_setting('app.current_user_id', true) OR (SELECT role FROM users WHERE id = current_setting('app.current_user_id', true)) = 'admin');