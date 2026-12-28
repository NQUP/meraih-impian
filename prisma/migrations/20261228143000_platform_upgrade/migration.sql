-- CreateEnum
CREATE TYPE "QuizType" AS ENUM ('PRACTICE', 'TRYOUT');

-- AlterTable
ALTER TABLE "questions" ADD COLUMN     "curriculum" VARCHAR(80),
ADD COLUMN     "semester" INTEGER;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "daily_goal" INTEGER NOT NULL DEFAULT 20,
ADD COLUMN     "email_verified_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "quizzes" ADD COLUMN     "curriculum" VARCHAR(80),
ADD COLUMN     "semester" INTEGER,
ADD COLUMN     "type" "QuizType" NOT NULL DEFAULT 'PRACTICE';

-- AlterTable
ALTER TABLE "quiz_attempts" ADD COLUMN     "expires_at" TIMESTAMP(3),
ADD COLUMN     "snapshot" JSONB;

-- CreateTable
CREATE TABLE "auth_sessions" (
    "token_hash" VARCHAR(64) NOT NULL,
    "user_id" UUID NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("token_hash")
);

-- CreateTable
CREATE TABLE "account_tokens" (
    "token_hash" VARCHAR(64) NOT NULL,
    "user_id" UUID NOT NULL,
    "purpose" VARCHAR(20) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_tokens_pkey" PRIMARY KEY ("token_hash")
);

-- CreateTable
CREATE TABLE "rate_limits" (
    "key" VARCHAR(64) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "action" VARCHAR(80) NOT NULL,
    "resource_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "auth_sessions_user_id_idx" ON "auth_sessions"("user_id");

-- CreateIndex
CREATE INDEX "auth_sessions_expires_at_idx" ON "auth_sessions"("expires_at");

-- CreateIndex
CREATE INDEX "account_tokens_user_id_purpose_idx" ON "account_tokens"("user_id", "purpose");

-- CreateIndex
CREATE INDEX "rate_limits_expires_at_idx" ON "rate_limits"("expires_at");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "auth_sessions" ADD CONSTRAINT "auth_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_tokens" ADD CONSTRAINT "account_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Existing attempts can only be reconstructed from currently available question data.
-- New attempts capture immutable content at creation.
UPDATE quiz_attempts a
SET snapshot = jsonb_build_object(
  'title', q.title, 'slug', q.slug, 'passingScore', q.passing_score, 'type', 'PRACTICE',
  'questions', COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'id', question.id, 'content', question.content, 'imageUrl', question.image_url,
      'correctAnswer', question.correct_answer, 'explanation', question.explanation,
      'options', COALESCE((SELECT jsonb_agg(jsonb_build_object('label', o.label,'content',o.content) ORDER BY o.sort_order) FROM question_options o WHERE o.question_id=question.id), '[]'::jsonb)
    ) ORDER BY source.position, question.id)
    FROM (
      SELECT qq.question_id, qq.sort_order AS position FROM quiz_questions qq
        WHERE qq.quiz_id=q.id AND a.status='IN_PROGRESS'
      UNION ALL
      SELECT answer.question_id, 0 FROM quiz_answers answer
        WHERE answer.attempt_id=a.id AND a.status='COMPLETED'
    ) source JOIN questions question ON question.id=source.question_id
  ), '[]'::jsonb)
), expires_at = CASE WHEN a.status='IN_PROGRESS' THEN a.started_at + q.duration_minutes * interval '1 minute' ELSE NULL END
FROM quizzes q WHERE q.id=a.quiz_id;

INSERT INTO quiz_answers (id, attempt_id, question_id, selected_label, is_correct, time_spent_seconds)
SELECT gen_random_uuid(), a.id, (item->>'id')::uuid, NULL, NULL, 0
FROM quiz_attempts a CROSS JOIN LATERAL jsonb_array_elements(a.snapshot->'questions') item
WHERE a.status='IN_PROGRESS'
ON CONFLICT (attempt_id, question_id) DO NOTHING;

ALTER TABLE questions ADD CONSTRAINT questions_semester_check CHECK (semester IS NULL OR semester IN (1,2));
ALTER TABLE quizzes ADD CONSTRAINT quizzes_semester_check CHECK (semester IS NULL OR semester IN (1,2));
ALTER TABLE users ADD CONSTRAINT users_daily_goal_check CHECK (daily_goal >= 5 AND daily_goal <= 200);

CREATE TABLE "question_media" (
  "id" UUID NOT NULL,
  "mime_type" VARCHAR(32) NOT NULL,
  "data" BYTEA NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "question_media_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "site_settings" (
  "id" TEXT NOT NULL DEFAULT 'main',
  "announcement" VARCHAR(240),
  "support_email" VARCHAR(255),
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);
