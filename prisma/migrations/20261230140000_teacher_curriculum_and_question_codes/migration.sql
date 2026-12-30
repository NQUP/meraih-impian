ALTER TABLE "users" ADD COLUMN "teacher_all_curriculum" BOOLEAN NOT NULL DEFAULT false;
-- Existing teachers retain their existing curriculum access; new accounts require an admin selection.
UPDATE "users" SET "teacher_all_curriculum" = true WHERE "role" = 'TEACHER';
CREATE TABLE "teacher_curriculum" (
  "teacher_id" UUID NOT NULL,
  "subject_id" UUID NOT NULL,
  CONSTRAINT "teacher_curriculum_pkey" PRIMARY KEY ("teacher_id", "subject_id"),
  CONSTRAINT "teacher_curriculum_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "teacher_curriculum_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "teacher_curriculum_subject_id_idx" ON "teacher_curriculum"("subject_id");
CREATE SEQUENCE "question_code_seq" AS BIGINT;
-- Preserve every existing code and reserve numbers already in the new format.
SELECT setval('question_code_seq', GREATEST(1, COALESCE(MAX(substring(code from '[0-9]+$')::bigint), 0) + 1), false)
FROM questions WHERE code ~ '^MI-[A-Z0-9]+-[0-9]{1,15}$';
-- No automatic publication of previously unapproved questions.
UPDATE "questions" SET "status" = 'DRAFT', "updated_at" = CURRENT_TIMESTAMP WHERE "status" = 'REVIEW';
