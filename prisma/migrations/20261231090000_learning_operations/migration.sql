ALTER TABLE "auth_sessions" ADD COLUMN "device_label" VARCHAR(120);
ALTER TABLE "notifications" ADD COLUMN "dedupe_key" VARCHAR(100);
CREATE UNIQUE INDEX "notifications_dedupe_key_key" ON "notifications"("dedupe_key");

CREATE TABLE "support_tickets" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "category" VARCHAR(32) NOT NULL,
  "subject" VARCHAR(120) NOT NULL,
  "message" VARCHAR(2000) NOT NULL,
  "resolution" VARCHAR(2000),
  "resolved_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "support_tickets_resolved_at_created_at_idx" ON "support_tickets"("resolved_at","created_at");
CREATE INDEX "support_tickets_user_id_created_at_idx" ON "support_tickets"("user_id","created_at");
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
