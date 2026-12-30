CREATE TYPE "QuestionType" AS ENUM ('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER');
ALTER TABLE "questions" ADD COLUMN "question_type" "QuestionType" NOT NULL DEFAULT 'SINGLE_CHOICE',
  ALTER COLUMN "correct_answer" TYPE TEXT;
ALTER TABLE "quiz_answers" ALTER COLUMN "selected_label" TYPE TEXT;
ALTER TABLE "quizzes" ADD COLUMN "generated_practice" BOOLEAN NOT NULL DEFAULT false;
