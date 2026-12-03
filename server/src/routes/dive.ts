import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Prisma, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { getPlaceFacts, PlaceNotFoundError } from "../lib/places/index.js";
import { RATE_LIMITS } from "../lib/rateLimits.js";
import { diveDepth, judge, type MissReason, type Verdict } from "../services/dive/game.js";
import { newYorkDate, roundById, roundOn, type Round } from "../services/dive/questions.js";
import { ConflictError, NotFoundError, ValidationError } from "../types/errors.js";

const TOP_PICKS = 5;

const PLACE_ID = z
  .string()
  .min(1)
  .max(255)
  .regex(/^[A-Za-z0-9_-]+$/);
const AnswerSchema = z.object({
  questionId: z.string().max(60),
  playerId: z.uuid(),
  placeId: PLACE_ID,
});
const ResultsParamsSchema = z.object({ questionId: z.string().max(60) });
const ResultsQuerySchema = z.object({ player: z.uuid() });

type AnswerView =
  | { status: "valid"; placeId: string; name: string; picks: number; depth: number }
  | { status: "miss"; reason: MissReason; placeId: string; name: string; reviewCount: number };

function questionView({ id, date, question }: Round) {
  const { prompt, placeNoun, topic, minReviews } = question;
  return { id, date, prompt, placeNoun, topic, minReviews };
}

function storedVerdict(verdict: Verdict): string {
  return verdict.kind === "valid" ? "valid" : verdict.reason;
}

async function recordFirstAnswer(
  db: PrismaClient,
  answer: Prisma.DiveAnswerCreateManyInput
): Promise<void> {
  await db.diveAnswer.createMany({ data: answer, skipDuplicates: true });
}

async function results(db: PrismaClient, round: Round, playerId: string) {
  const where = { questionId: round.id, verdict: "valid" };
  const [validTotal, mine] = await Promise.all([
    db.diveAnswer.count({ where }),
    db.diveAnswer.findUnique({
      where: { questionId_playerId: { questionId: round.id, playerId } },
    }),
  ]);
  if (!mine) return { question: questionView(round), validTotal, answer: null, top: [] };

  let answer: AnswerView;
  if (mine.verdict === "valid") {
    const picks = await db.diveAnswer.count({ where: { ...where, placeId: mine.placeId } });
    const depth = diveDepth({
      picks,
      validTotal,
      reviewCount: mine.reviewCount,
      minReviews: round.question.minReviews,
    });
    answer = { status: "valid", placeId: mine.placeId, name: mine.label, picks, depth };
  } else {
    answer = {
      status: "miss",
      reason: mine.verdict as MissReason,
      placeId: mine.placeId,
      name: mine.label,
      reviewCount: mine.reviewCount,
    };
  }
  const groups = await db.diveAnswer.groupBy({
    by: ["placeId", "label"],
    where,
    _count: { _all: true },
    orderBy: { _count: { placeId: "desc" } },
    take: TOP_PICKS,
  });
  const top = groups.map((group) => ({
    placeId: group.placeId,
    name: group.label,
    picks: group._count._all,
  }));
  return { question: questionView(round), validTotal, answer, top };
}

/**
 * Registers the game routes.
 *
 * Endpoints:
 * - GET /api/dive/today - Today's question in New York
 * - POST /api/dive/answers - A player's one answer to today's question
 * - GET /api/dive/:questionId/results?player= - The round's results for that player
 */
export function diveRoutes(fastify: FastifyInstance): void {
  fastify.get(
    "/api/dive/today",
    { config: RATE_LIMITS.freeEvents },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const round = roundOn(newYorkDate(new Date()));
      return reply.header("Cache-Control", "public, max-age=60").send(questionView(round));
    }
  );

  fastify.post(
    "/api/dive/answers",
    { config: RATE_LIMITS.diveAnswers },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = AnswerSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new ValidationError("questionId, a player UUID and a Google placeId are required");
      }
      const { questionId, playerId, placeId } = parsed.data;
      const round = roundOn(newYorkDate(new Date()));
      if (round.id !== questionId) {
        throw new ConflictError("That question has closed. Today's question is a new one.");
      }

      const existing = await fastify.db.diveAnswer.findUnique({
        where: { questionId_playerId: { questionId, playerId } },
        select: { id: true },
      });
      if (!existing) {
        let place;
        try {
          place = await getPlaceFacts(placeId);
        } catch (error) {
          if (error instanceof PlaceNotFoundError) {
            throw new ValidationError("That place was not found");
          }
          throw error;
        }
        await recordFirstAnswer(fastify.db, {
          questionId,
          playerId,
          placeId,
          label: place.name.slice(0, 100),
          reviewCount: place.reviewCount,
          verdict: storedVerdict(judge(round.question, place)),
        });
      }
      const body = await results(fastify.db, round, playerId);
      return reply
        .status(existing ? 200 : 201)
        .header("Cache-Control", "no-store")
        .send(body);
    }
  );

  fastify.get(
    "/api/dive/:questionId/results",
    { config: RATE_LIMITS.freeEvents },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const params = ResultsParamsSchema.safeParse(request.params);
      const query = ResultsQuerySchema.safeParse(request.query);
      if (!params.success || !query.success) {
        throw new ValidationError("A question ID and a player UUID are required");
      }
      const round = roundById(params.data.questionId);
      if (!round) throw new NotFoundError("Question");
      const body = await results(fastify.db, round, query.data.player);
      return reply.header("Cache-Control", "no-store").send(body);
    }
  );
}
