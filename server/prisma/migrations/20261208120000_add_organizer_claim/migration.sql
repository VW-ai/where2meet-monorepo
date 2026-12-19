-- CreateTable
CREATE TABLE "organizer_claim" (
    "code_hash" VARCHAR(64) NOT NULL,
    "event_id" VARCHAR(64) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizer_claim_pkey" PRIMARY KEY ("code_hash")
);

-- CreateIndex
CREATE INDEX "organizer_claim_event_id_idx" ON "organizer_claim"("event_id");

-- AddForeignKey
ALTER TABLE "organizer_claim" ADD CONSTRAINT "organizer_claim_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
