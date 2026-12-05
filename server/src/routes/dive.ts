import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { DiveAnswer, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { countryCentroid } from "../lib/geo/centroids.js";
import type { LatLng } from "../lib/geo/coords.js";
import { COUNTRY_CODES, countryName, isCountryCode } from "../lib/geo/countries.js";
import { getPlaceFacts, PlaceNotFoundError } from "../lib/places/index.js";
import { RATE_LIMITS } from "../lib/rateLimits.js";
import {
  judge,
  judgeCountry,
  MISS_REASONS,
  needFor,
  roundDepth,
  type MissReason,
  type Verdict,
} from "../services/dive/game.js";
import { packBySlug, PACKS, type Pack } from "../services/dive/packs.js";
import {
  dailyDive,
  isOpen,
  newYorkDate,
  packRounds,
  QUESTIONS_PER_DIVE,
  roundById,
  type Round,
} from "../services/dive/rounds.js";
import { WORLD_WALK } from "../services/dive/walks.js";
import { ConflictError, NotFoundError, ValidationError } from "../types/errors.js";

const MAX_PROGRESS_ROUNDS = 10;

const ROUND_ID = z.string().max(60);
const PLACE_ID = z
  .string()
  .min(1)
  .max(255)
  .regex(/^[A-Za-z0-9_-]+$/);
const COUNTRY_CODE = z.string().refine(isCountryCode);
const AnswerSchema = z.union([
  z.object({ roundId: ROUND_ID, playerId: z.uuid(), placeId: PLACE_ID }),
  z.object({ roundId: ROUND_ID, playerId: z.uuid(), countryCode: COUNTRY_CODE }),
]);
const ProgressQuerySchema = z.object({
  player: z.uuid(),
  rounds: z
    .string()
    .transform((ids) => ids.split(","))
    .pipe(z.array(ROUND_ID).min(1).max(MAX_PROGRESS_ROUNDS)),
});
const PackParamsSchema = z.object({ slug: z.string().max(60) });

/** Where the answer is on a map: the place itself, or a country's centroid. */
interface Located {
  location: LatLng | null;
}

type AnswerView = Located &
  (
    | { status: "valid"; placeId: string; name: string; picks: number; depth: number }
    | {
        status: "miss";
        reason: MissReason;
        need: string;
        placeId: string;
        name: string;
        reviewCount: number;
        rating: number | null;
        borough: string | null;
      }
  );

interface RoundProgress {
  roundId: string;
  validTotal: number;
  answer: AnswerView | null;
  /** Shown with the answer, so it is sent only once there is one. */
  funFact: string | null;
}

/** A country round offers every country, so the choices give away nothing about the answers. */
function roundView({ id, question }: Round) {
  const { slug, prompt, placeNoun, answerKind } = question;
  if (answerKind === "country") {
    return { id, slug, prompt, placeNoun, answerKind, choices: COUNTRY_CODES, conditions: {} };
  }
  const { area, conditions } = question;
  return { id, slug, prompt, placeNoun, answerKind, area, conditions };
}

function packBody(pack: Pack, today: string) {
  const { slug, title, blurb } = pack;
  if (pack.kind === "set") return { slug, title, blurb, rounds: packRounds(pack).map(roundView) };
  const { number, date, rounds } = dailyDive(pack.walk, today);
  return { slug, title, blurb, number, date, rounds: rounds.map(roundView) };
}

function missReason(verdict: string): MissReason {
  const reason = MISS_REASONS.find((candidate) => candidate === verdict);
  if (!reason) throw new Error(`Unknown dive verdict ${verdict}`);
  return reason;
}

/**
 * Coordinates are not stored with an answer, because Google allows caching them for 30 days at
 * most. They come from the cached place facts, or a fresh lookup when the cache has expired. A
 * failed lookup leaves the pin off instead of failing the answer.
 */
async function answerLocation(round: Round, answer: DiveAnswer): Promise<LatLng | null> {
  if (round.question.answerKind === "country") return countryCentroid(answer.placeId);
  try {
    return (await getPlaceFacts(answer.placeId)).location;
  } catch {
    return null;
  }
}

function answerView(
  round: Round,
  mine: DiveAnswer,
  picks: number,
  validTotal: number,
  location: LatLng | null
): AnswerView {
  const { placeId, label: name, reviewCount } = mine;
  if (mine.verdict === "valid") {
    const depth = roundDepth(round.question, { picks, validTotal, reviewCount });
    return { status: "valid", placeId, name, picks, depth, location };
  }
  const reason = missReason(mine.verdict);
  return {
    status: "miss",
    reason,
    need: needFor(round.question, reason),
    placeId,
    name,
    reviewCount,
    rating: mine.rating,
    borough: mine.borough,
    location,
  };
}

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
  const [samePicks, locations] = await Promise.all([
    valid.length === 0
      ? []
      : db.diveAnswer.groupBy({
          by: ["roundId", "placeId"],
          where: {
            verdict: "valid",
            OR: valid.map(({ roundId, placeId }) => ({ roundId, placeId })),
          },
          _count: { _all: true },
        }),
    Promise.all(
      mine.map(async (answer) => {
        const round = rounds.find((candidate) => candidate.id === answer.roundId);
        return [answer.id, round ? await answerLocation(round, answer) : null] as const;
      })
    ),
  ]);
  const locationOf = new Map(locations);

  return rounds.map((round) => {
    const validTotal = totals.find((total) => total.roundId === round.id)?._count._all ?? 0;
    const answer = mine.find((candidate) => candidate.roundId === round.id);
    if (!answer) return { roundId: round.id, validTotal, answer: null, funFact: null };
    const picks =
      samePicks.find((group) => group.roundId === round.id && group.placeId === answer.placeId)
        ?._count._all ?? 0;
    return {
      roundId: round.id,
      validTotal,
      answer: answerView(round, answer, picks, validTotal, locationOf.get(answer.id) ?? null),
      funFact: round.question.funFact ?? null,
    };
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

interface ScoredAnswer {
  placeId: string;
  label: string;
  reviewCount: number;
  rating: number | null;
  borough: string | null;
  verdict: Verdict;
}

/** A country answer is stored under its ISO code, so picks count the same way as places. */
async function scoreAnswer(
  { question }: Round,
  answer: z.infer<typeof AnswerSchema>
): Promise<ScoredAnswer> {
  if (question.answerKind === "country") {
    if (!("countryCode" in answer)) throw new ValidationError("This round takes a country code");
    const code = answer.countryCode;
    const verdict = judgeCountry(question, code);
    const label = countryName(code);
    return { placeId: code, label, reviewCount: 0, rating: null, borough: null, verdict };
  }
  if (!("placeId" in answer)) throw new ValidationError("This round takes a Google placeId");
  const place = await placeFacts(answer.placeId);
  return {
    placeId: answer.placeId,
    label: place.name,
    reviewCount: place.reviewCount,
    rating: place.rating,
    borough: place.borough,
    verdict: judge(question, place),
  };
}

/**
 * Registers the game routes.
 *
 * Endpoints:
 * - GET /api/dive/today - Today's world walk: its number and seven rounds. The day turns at
 *   midnight in New York.
 * - GET /api/dive/packs - Every themed pack
 * - GET /api/dive/packs/:slug - One pack and its rounds; a daily pack also sends today's number
 *   and date
 * - POST /api/dive/answers - A player's one answer to an open round: a placeId, or a countryCode
 *   for a round that takes a country
 * - GET /api/dive/progress?player=&rounds= - That player's answers and depths for those rounds
 */
export function diveRoutes(fastify: FastifyInstance): void {
  fastify.get(
    "/api/dive/today",
    { config: RATE_LIMITS.freeEvents },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const { number, date, rounds } = dailyDive(WORLD_WALK, newYorkDate(new Date()));
      return reply
        .header("Cache-Control", "public, max-age=60")
        .send({ number, date, rounds: rounds.map(roundView) });
    }
  );

  fastify.get(
    "/api/dive/packs",
    { config: RATE_LIMITS.freeEvents },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const packs = PACKS.map((pack) => ({
        slug: pack.slug,
        title: pack.title,
        blurb: pack.blurb,
        size: pack.kind === "set" ? pack.questions.length : QUESTIONS_PER_DIVE,
        daily: pack.kind === "daily",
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
      return reply
        .header("Cache-Control", `public, max-age=${pack.kind === "set" ? "300" : "60"}`)
        .send(packBody(pack, newYorkDate(new Date())));
    }
  );

  fastify.post(
    "/api/dive/answers",
    { config: RATE_LIMITS.diveAnswers },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = AnswerSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new ValidationError(
          "A round ID, a player UUID and a Google placeId or ISO country code are required"
        );
      }
      const { roundId, playerId } = parsed.data;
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
        const { verdict, label, ...scored } = await scoreAnswer(round, parsed.data);
        await fastify.db.diveAnswer.createMany({
          data: {
            roundId,
            playerId,
            ...scored,
            label: label.slice(0, 100),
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
