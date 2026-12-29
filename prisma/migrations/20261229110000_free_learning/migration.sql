-- AlterTable
ALTER TABLE "questions" ADD COLUMN     "review_note" VARCHAR(500);

-- CreateTable
CREATE TABLE "learning_materials" (
    "id" UUID NOT NULL,
    "topic_id" UUID NOT NULL,
    "author_id" UUID,
    "title" VARCHAR(160) NOT NULL,
    "summary" VARCHAR(500) NOT NULL,
    "content" TEXT NOT NULL,
    "example" TEXT NOT NULL,
    "status" "QuestionStatus" NOT NULL DEFAULT 'REVIEW',
    "review_note" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_materials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_reports" (
    "id" UUID NOT NULL,
    "attempt_id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "reason" VARCHAR(32) NOT NULL,
    "detail" VARCHAR(500) NOT NULL,
    "resolved_at" TIMESTAMP(3),
    "resolution" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "question_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "learning_materials_topic_id_key" ON "learning_materials"("topic_id");

-- CreateIndex
CREATE INDEX "learning_materials_status_updated_at_idx" ON "learning_materials"("status", "updated_at");

-- CreateIndex
CREATE INDEX "learning_materials_author_id_idx" ON "learning_materials"("author_id");

-- CreateIndex
CREATE INDEX "question_reports_resolved_at_created_at_idx" ON "question_reports"("resolved_at", "created_at");

-- CreateIndex
CREATE INDEX "question_reports_question_id_idx" ON "question_reports"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "question_reports_attempt_id_question_id_key" ON "question_reports"("attempt_id", "question_id");

-- AddForeignKey
ALTER TABLE "learning_materials" ADD CONSTRAINT "learning_materials_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_materials" ADD CONSTRAINT "learning_materials_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_reports" ADD CONSTRAINT "question_reports_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "quiz_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_reports" ADD CONSTRAINT "question_reports_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Free access for all existing packages; old voucher records are retained.
UPDATE "quizzes" SET "premium" = false WHERE "premium" = true;
