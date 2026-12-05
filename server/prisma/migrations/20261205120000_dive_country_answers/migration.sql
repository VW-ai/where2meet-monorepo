-- A round can take a country as the answer, and a country off the round's list misses as 'country'.
ALTER TABLE "dive_answer" DROP CONSTRAINT "dive_answer_verdict_check";
ALTER TABLE "dive_answer" ADD CONSTRAINT "dive_answer_verdict_check" CHECK ("verdict" IN ('valid', 'area', 'type', 'borough', 'reviews', 'rating', 'country'));
