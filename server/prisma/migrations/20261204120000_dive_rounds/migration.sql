-- A dive answer belongs to a round: one question in a daily dive or a pack.
ALTER TABLE "dive_answer" RENAME COLUMN "question_id" TO "round_id";
ALTER INDEX "dive_answer_question_id_player_id_key" RENAME TO "dive_answer_round_id_player_id_key";
ALTER INDEX "dive_answer_question_id_verdict_place_id_idx" RENAME TO "dive_answer_round_id_verdict_place_id_idx";

ALTER TABLE "dive_answer" ADD COLUMN "rating" DOUBLE PRECISION;
ALTER TABLE "dive_answer" ADD COLUMN "borough" VARCHAR(20);

ALTER TABLE "dive_answer" DROP CONSTRAINT "dive_answer_verdict_check";
ALTER TABLE "dive_answer" ADD CONSTRAINT "dive_answer_verdict_check" CHECK ("verdict" IN ('valid', 'area', 'type', 'borough', 'reviews', 'rating'));
