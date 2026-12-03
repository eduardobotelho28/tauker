CREATE TYPE "public"."message_role" AS ENUM('assistant', 'user');--> statement-breakpoint
CREATE TYPE "public"."moderation_reason" AS ENUM('too_short', 'too_long', 'repetition', 'spam', 'wrong_language', 'gibberish', 'injection', 'abusive');--> statement-breakpoint
CREATE TYPE "public"."practice_level" AS ENUM('beginner', 'intermediate', 'advanced');--> statement-breakpoint
CREATE TYPE "public"."practice_session_status" AS ENUM('active', 'evaluating', 'completed', 'evaluation_failed', 'expired', 'terminated');--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"role" "message_role" NOT NULL,
	"content" text NOT NULL,
	"turn" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "moderation_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"reason" "moderation_reason" NOT NULL,
	"content_excerpt" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practice_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text,
	"anon_id" text,
	"ip_hash" text NOT NULL,
	"level" "practice_level" NOT NULL,
	"topic_id" text NOT NULL,
	"local_date" date NOT NULL,
	"timezone" text NOT NULL,
	"status" "practice_session_status" DEFAULT 'active' NOT NULL,
	"user_turns" integer DEFAULT 0 NOT NULL,
	"rejected_count" integer DEFAULT 0 NOT NULL,
	"prompt_version" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "practice_sessions_owner_check" CHECK (("practice_sessions"."user_id" is null) <> ("practice_sessions"."anon_id" is null))
);
--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_session_id_practice_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."practice_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_events" ADD CONSTRAINT "moderation_events_session_id_practice_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."practice_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_sessions" ADD CONSTRAINT "practice_sessions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "messages_session_idx" ON "messages" USING btree ("session_id","created_at");--> statement-breakpoint
CREATE INDEX "moderation_events_session_idx" ON "moderation_events" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "practice_sessions_user_date_idx" ON "practice_sessions" USING btree ("user_id","local_date");--> statement-breakpoint
CREATE INDEX "practice_sessions_anon_date_idx" ON "practice_sessions" USING btree ("anon_id","local_date");--> statement-breakpoint
CREATE INDEX "practice_sessions_ip_date_idx" ON "practice_sessions" USING btree ("ip_hash","local_date");