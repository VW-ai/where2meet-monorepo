-- CreateTable
CREATE TABLE "theme_place_submission" (
    "id" UUID NOT NULL,
    "theme_slug" VARCHAR(40) NOT NULL,
    "place_id" VARCHAR(255) NOT NULL,
    "label" VARCHAR(100) NOT NULL,
    "note" VARCHAR(280) NOT NULL,
    "status" VARCHAR(10) NOT NULL DEFAULT 'pending',
    "user_id" VARCHAR(64) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMP(3),

    CONSTRAINT "theme_place_submission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "theme_place_submission_theme_slug_status_idx" ON "theme_place_submission"("theme_slug", "status");

-- CreateIndex
CREATE INDEX "theme_place_submission_status_created_at_idx" ON "theme_place_submission"("status", "created_at");

-- CreateIndex
CREATE INDEX "theme_place_submission_user_id_created_at_idx" ON "theme_place_submission"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "theme_place_submission_theme_slug_place_id_key" ON "theme_place_submission"("theme_slug", "place_id");

-- AddForeignKey
ALTER TABLE "theme_place_submission" ADD CONSTRAINT "theme_place_submission_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- The API writes only these spellings, so the database refuses any other.
ALTER TABLE "theme_place_submission" ADD CONSTRAINT "theme_place_submission_status_check" CHECK ("status" IN ('pending', 'approved', 'rejected'));
