import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { DiveAnswer, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { getPlaceFacts, PlaceNotFoundError } from "../lib/places/index.js";
import { RATE_LIMITS } from "../lib/rateLimits.js";
import { judge, MISS_REASONS, roundDepth, type MissReason } from "../services/dive/game.js";
import { packBySlug, PACKS } from "../services/dive/packs.js";
import {
  dailyDive,
  isOpen,
  newYorkDate,
  packRounds,
  roundById,
  type Round,
} from "../services/dive/rounds.js";
import { ConflictError, NotFoundError, ValidationError } from "../types/errors.js";

const MAX_PROGRESS_ROUNDS = 10;

const ROUND_ID = z.string().max(60);
const PLACE_ID = z
  .string()
  .min(1)
  .max(255)
  .regex(/^[A-Za-z0-9_-]+$/);
const AnswerSchema = z.object({ roundId: ROUND_ID, playerId: z.uuid(), placeId: PLACE_ID });
const ProgressQuerySchema = z.object({
  player: z.uuid(),
  rounds: z
    .string()
    .transform((ids) => ids.split(","))
    .pipe(z.array(ROUND_ID).min(1).max(MAX_PROGRESS_ROUNDS)),
});
const PackParamsSchema = z.object({ slug: z.string().max(60) });

type AnswerView =
  | { status: "valid"; placeId: string; name: string; picks: number; depth: number }
  | {
      status: "miss";
      reason: MissReason;
      placeId: string;
      name: string;
      reviewCount: number;
      rating: number | null;
      borough: string | null;
    };

interface RoundProgress {
  roundId: string;
  validTotal: number;
  answer: AnswerView | null;
}

function roundView({ id, question }: Round) {
  const { slug, prompt, placeNoun, conditions } = question;
  return { id, slug, prompt, placeNoun, conditions };
}

function missReason(verdict: string): MissReason {
  const reason = MISS_REASONS.find((candidate) => candidate === verdict);
  if (!reason) throw new Error(`Unknown dive verdict ${verdict}`);
  return reason;
}

function answerView(round: Round, mine: DiveAnswer, picks: number, validTotal: number): AnswerView {
  const { placeId, label: name, reviewCount } = mine;
  if (mine.verdict === "valid") {
    const depth = roundDepth(round.question, { picks, validTotal, reviewCount });
    return { status: "valid", placeId, name, picks, depth };
  }
  return {
    status: "miss",
    reason: missReason(mine.verdict),
    placeId,
    name,
    reviewCount,
    rating: mine.rating,
    borough: mine.borough,
  };
}

/** A player's answers and depths for a set of rounds, in three queries however many rounds. */
async function progress(
  db: PrismaClient,
  rounds: readonly Round[],
  playerId: string
): Promise<RoundProgress[]> {
  const roundIds = rounds.map((round) => round.id);
  const [mine, totals] = await Promise.all([
    db.diveAnswer.findMany({ where: { roundId: { in: roundIds }, playerId } }),
    db.diveAnswer.groupBy({
      by: ["roundId"],
      where: { roundId: { in: roundIds }, verdict: "valid" },
      _count: { _all: true },
    }),
  ]);
  const valid = mine.filter((answer) => answer.verdict === "valid");
  const samePicks =
    valid.length === 0
      ? []
      : await db.diveAnswer.groupBy({
          by: ["roundId", "placeId"],
          where: {
            verdict: "valid",
            OR: valid.map(({ roundId, placeId }) => ({ roundId, placeId })),
          },
          _count: { _all: true },
        });

  return rounds.map((round) => {
    const validTotal = totals.find((total) => total.roundId === round.id)?._count._all ?? 0;
    const answer = mine.find((candidate) => candidate.roundId === round.id);
    if (!answer) return { roundId: round.id, validTotal, answer: null };
    const picks =
      samePicks.find((group) => group.roundId === round.id && group.placeId === answer.placeId)
        ?._count._all ?? 0;
    return { roundId: round.id, validTotal, answer: answerView(round, answer, picks, validTotal) };
  });
}

async function placeFacts(placeId: string) {
  try {
    return await getPlaceFacts(placeId);
  } catch (error) {
    if (error instanceof PlaceNotFoundError) throw new ValidationError("That place was not found");
    throw error;
  }
}

/**
 * Registers the game routes.
 *
 * Endpoints:
 * - GET /api/dive/today - Today's dive in New York: its number and seven rounds
 * - GET /api/dive/packs - Every themed pack
 * - GET /api/dive/packs/:slug - One pack and its rounds
 * - POST /api/dive/answers - A player's one answer to an open round
 * - GET /api/dive/progress?player=&rounds= - That player's answers and depths for those rounds
 */
export function diveRoutes(fastify: FastifyInstance): void {
  fastify.get(
    "/api/dive/today",
    { config: RATE_LIMITS.freeEvents },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const { number, date, rounds } = dailyDive(newYorkDate(new Date()));
      return reply
        .header("Cache-Control", "public, max-age=60")
        .send({ number, date, rounds: rounds.map(roundView) });
    }
  );

  fastify.get(
    "/api/dive/packs",
    { config: RATE_LIMITS.freeEvents },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const packs = PACKS.map(({ slug, title, blurb, questions }) => ({
        slug,
        title,
        blurb,
        size: questions.length,
      }));
      return reply.header("Cache-Control", "public, max-age=300").send({ packs });
    }
  );

  fastify.get(
    "/api/dive/packs/:slug",
    { config: RATE_LIMITS.freeEvents },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const params = PackParamsSchema.safeParse(request.params);
      const pack = params.success ? packBySlug(params.data.slug) : null;
      if (!pack) throw new NotFoundError("Pack");
      const { slug, title, blurb } = pack;
      return reply
        .header("Cache-Control", "public, max-age=300")
        .send({ slug, title, blurb, rounds: packRounds(pack).map(roundView) });
    }
  );

  fastify.post(
    "/api/dive/answers",
    { config: RATE_LIMITS.diveAnswers },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = AnswerSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new ValidationError("A round ID, a player UUID and a Google placeId are required");
      }
      const { roundId, playerId, placeId } = parsed.data;
      const round = roundById(roundId);
      if (!round) throw new NotFoundError("Round");
      if (!isOpen(round, newYorkDate(new Date()))) {
        throw new ConflictError("That dive has closed. Today's dive is a new one.");
      }

      const existing = await fastify.db.diveAnswer.findUnique({
        where: { roundId_playerId: { roundId, playerId } },
        select: { id: true },
      });
      if (!existing) {
        const place = await placeFacts(placeId);
        const verdict = judge(round.question, place);
        await fastify.db.diveAnswer.createMany({
          data: {
            roundId,
            playerId,
            placeId,
            label: place.name.slice(0, 100),
            reviewCount: place.reviewCount,
            rating: place.rating,
            borough: place.borough,
            verdict: verdict.kind === "valid" ? "valid" : verdict.reason,
          },
          skipDuplicates: true,
        });
      }
      const [body] = await progress(fastify.db, [round], playerId);
      return reply
        .status(existing ? 200 : 201)
        .header("Cache-Control", "no-store")
        .send(body);
    }
  );

  fastify.get(
    "/api/dive/progress",
    { config: RATE_LIMITS.freeEvents },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = ProgressQuerySchema.safeParse(request.query);
      if (!query.success) {
        throw new ValidationError(
          `A player UUID and up to ${String(MAX_PROGRESS_ROUNDS)} round IDs are required`
        );
      }
      const rounds = query.data.rounds.map(roundById);
      if (rounds.some((round) => round === null)) throw new NotFoundError("Round");
      const body = await progress(fastify.db, rounds as Round[], query.data.player);
      return reply.header("Cache-Control", "no-store").send({ rounds: body });
    }
  );
}
