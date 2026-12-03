CREATE TABLE "evaluations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"grammar" integer NOT NULL,
	"vocabulary" integer NOT NULL,
	"coherence" integer NOT NULL,
	"engagement" integer NOT NULL,
	"spelling" integer NOT NULL,
	"overall" numeric(3, 1) NOT NULL,
	"feedback" jsonb NOT NULL,
	"judge_model" text NOT NULL,
	"prompt_version" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "evaluations_session_id_unique" UNIQUE("session_id"),
	CONSTRAINT "evaluations_scores_check" CHECK ("evaluations"."grammar" between 0 and 10 and "evaluations"."vocabulary" between 0 and 10 and "evaluations"."coherence" between 0 and 10 and "evaluations"."engagement" between 0 and 10 and "evaluations"."spelling" between 0 and 10)
);
--> statement-breakpoint
ALTER TABLE "evaluations" ADD CONSTRAINT "evaluations_session_id_practice_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."practice_sessions"("id") ON DELETE cascade ON UPDATE no action;