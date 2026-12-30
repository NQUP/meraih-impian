-- AlterTable
ALTER TABLE "quiz_attempts" ADD COLUMN     "task_id" UUID;

-- CreateTable
CREATE TABLE "study_groups" (
    "id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "study_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study_group_members" (
    "group_id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,

    CONSTRAINT "study_group_members_pkey" PRIMARY KEY ("group_id","student_id")
);

-- CreateTable
CREATE TABLE "learning_tasks" (
    "id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "group_id" UUID NOT NULL,
    "quiz_id" UUID NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "instructions" VARCHAR(500) NOT NULL,
    "due_at" TIMESTAMP(3) NOT NULL,
    "snapshot" JSONB NOT NULL,
    "question_count" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelled_at" TIMESTAMP(3),

    CONSTRAINT "learning_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_recipients" (
    "task_id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,

    CONSTRAINT "task_recipients_pkey" PRIMARY KEY ("task_id","student_id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "body" VARCHAR(500) NOT NULL,
    "href" VARCHAR(220) NOT NULL,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "material_progress" (
    "user_id" UUID NOT NULL,
    "material_id" UUID NOT NULL,
    "completed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "material_progress_pkey" PRIMARY KEY ("user_id","material_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "study_groups_id_teacher_id_key" ON "study_groups"("id", "teacher_id");

-- CreateIndex
CREATE UNIQUE INDEX "study_groups_teacher_id_name_key" ON "study_groups"("teacher_id", "name");

-- CreateIndex
CREATE INDEX "study_group_members_teacher_id_student_id_idx" ON "study_group_members"("teacher_id", "student_id");

-- CreateIndex
CREATE INDEX "learning_tasks_teacher_id_created_at_idx" ON "learning_tasks"("teacher_id", "created_at");

-- CreateIndex
CREATE INDEX "learning_tasks_group_id_idx" ON "learning_tasks"("group_id");

-- CreateIndex
CREATE INDEX "learning_tasks_quiz_id_idx" ON "learning_tasks"("quiz_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_tasks_id_teacher_id_key" ON "learning_tasks"("id", "teacher_id");

-- CreateIndex
CREATE INDEX "task_recipients_student_id_idx" ON "task_recipients"("student_id");

-- CreateIndex
CREATE INDEX "task_recipients_teacher_id_student_id_idx" ON "task_recipients"("teacher_id", "student_id");

-- CreateIndex
CREATE INDEX "notifications_user_id_read_at_created_at_idx" ON "notifications"("user_id", "read_at", "created_at");

-- CreateIndex
CREATE INDEX "material_progress_material_id_idx" ON "material_progress"("material_id");

-- CreateIndex
CREATE UNIQUE INDEX "quiz_attempts_task_id_user_id_key" ON "quiz_attempts"("task_id", "user_id");

-- AddForeignKey
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "learning_tasks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_groups" ADD CONSTRAINT "study_groups_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_group_members" ADD CONSTRAINT "study_group_members_group_id_teacher_id_fkey" FOREIGN KEY ("group_id", "teacher_id") REFERENCES "study_groups"("id", "teacher_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_group_members" ADD CONSTRAINT "study_group_members_teacher_id_student_id_fkey" FOREIGN KEY ("teacher_id", "student_id") REFERENCES "teacher_assignments"("teacher_id", "student_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_tasks" ADD CONSTRAINT "learning_tasks_group_id_teacher_id_fkey" FOREIGN KEY ("group_id", "teacher_id") REFERENCES "study_groups"("id", "teacher_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_tasks" ADD CONSTRAINT "learning_tasks_quiz_id_fkey" FOREIGN KEY ("quiz_id") REFERENCES "quizzes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_recipients" ADD CONSTRAINT "task_recipients_task_id_teacher_id_fkey" FOREIGN KEY ("task_id", "teacher_id") REFERENCES "learning_tasks"("id", "teacher_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_recipients" ADD CONSTRAINT "task_recipients_teacher_id_student_id_fkey" FOREIGN KEY ("teacher_id", "student_id") REFERENCES "teacher_assignments"("teacher_id", "student_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_progress" ADD CONSTRAINT "material_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_progress" ADD CONSTRAINT "material_progress_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "learning_materials"("id") ON DELETE CASCADE ON UPDATE CASCADE;

