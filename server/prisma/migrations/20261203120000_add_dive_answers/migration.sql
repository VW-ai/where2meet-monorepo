-- CreateTable
CREATE TABLE "dive_answer" (
    "id" UUID NOT NULL,
    "question_id" VARCHAR(60) NOT NULL,
    "player_id" UUID NOT NULL,
    "place_id" VARCHAR(255) NOT NULL,
    "label" VARCHAR(100) NOT NULL,
    "review_count" INTEGER NOT NULL,
    "verdict" VARCHAR(10) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dive_answer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "dive_answer_question_id_player_id_key" ON "dive_answer"("question_id", "player_id");

-- CreateIndex
CREATE INDEX "dive_answer_question_id_verdict_place_id_idx" ON "dive_answer"("question_id", "verdict", "place_id");


-- The API writes only these spellings, so the database refuses any other.
ALTER TABLE "dive_answer" ADD CONSTRAINT "dive_answer_verdict_check" CHECK ("verdict" IN ('valid', 'area', 'type', 'reviews'));
