-- AlterTable
ALTER TABLE "free_event" ADD COLUMN "audience" VARCHAR(12) NOT NULL DEFAULT 'public';

-- University listings mix public events with ones only students may attend; the API serves
-- public ones unless asked, so the database refuses any spelling the filter would not match.
ALTER TABLE "free_event" ADD CONSTRAINT "free_event_audience_check" CHECK ("audience" IN ('public', 'affiliates'));
