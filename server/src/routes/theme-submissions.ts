/**
 * Places visitors suggest for the /nyc theme maps. A suggestion shows on its theme's map
 * only after an admin approves it.
 * @module routes/theme-submissions
 */

import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { createRequireSession } from "../hooks/sessionAuth.js";
import { config } from "../lib/config.js";
import { getPlaceDetails, PlaceNotFoundError, type GeoPoint } from "../lib/places/index.js";
import { RATE_LIMITS } from "../lib/rateLimits.js";
import {
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
  ValidationError,
} from "../types/errors.js";

/**
 * A box around the five boroughs. It also covers Jersey City and Newark, so a place must
 * have a New York State address too.
 */
const NYC_BOUNDS = { south: 40.49, north: 40.92, west: -74.26, east: -73.7 };
const NY_ADDRESS = /,\s*NY\s+\d{5}\b/;
/** A real visitor suggests a few places; more than this a day is a script. */
const DAILY_LIMIT = 5;
const DAY_MS = 86_400_000;
/** Approvals reach the map within the client's own five-minute revalidation. */
const CACHE_CONTROL = "public, max-age=300";

const SLUG = z
  .string()
  .max(40)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const PLACE_ID = z
  .string()
  .min(1)
  .max(255)
  .regex(/^[A-Za-z0-9_-]+$/);

const SuggestSchema = z.object({
  themeSlug: SLUG,
  placeId: PLACE_ID,
  note: z.string().trim().min(1).max(280),
});
const ListQuerySchema = z.object({ theme: SLUG });
const ReviewSchema = z.object({ decision: z.enum(["approved", "rejected"]) });
const ReviewParamsSchema = z.object({ id: z.uuid() });

function inNyc({ lat, lng }: GeoPoint, address: string): boolean {
  return (
    NY_ADDRESS.test(address) &&
    lat >= NYC_BOUNDS.south &&
    lat <= NYC_BOUNDS.north &&
    lng >= NYC_BOUNDS.west &&
    lng <= NYC_BOUNDS.east
  );
}

/** The signed-in account, which `requireSession` attached before the handler runs. */
function sessionUser(request: FastifyRequest) {
  if (!request.userAuth) throw new UnauthorizedError("Session required");
  return request.userAuth;
}

function isAdmin(email: string): boolean {
  return config.ADMIN_EMAILS.split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

/**
 * Registers the suggestion routes.
 *
 * Endpoints:
 * - POST /api/theme-submissions - A signed-in visitor suggests a place for a theme
 * - GET /api/theme-submissions?theme= - A theme's approved places, newest first
 * - GET /api/admin/theme-submissions - Suggestions waiting for review, oldest first
 * - POST /api/admin/theme-submissions/:id/review - Approve or reject one
 */
export function themeSubmissionRoutes(fastify: FastifyInstance): void {
  const requireSession = createRequireSession();
  const requireAdmin = (
    request: FastifyRequest,
    _reply: FastifyReply,
    done: (error?: Error) => void
  ) => {
    done(
      isAdmin(request.userAuth?.user.email ?? "") ? undefined : new ForbiddenError("Admins only")
    );
  };

  fastify.post(
    "/api/theme-submissions",
    { preHandler: [requireSession], config: RATE_LIMITS.suggestions },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = SuggestSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new ValidationError(
          "themeSlug, a Google placeId and a note of 1 to 280 characters are required"
        );
      }
      const { themeSlug, placeId, note } = parsed.data;
      const { userId } = sessionUser(request);

      const recent = await fastify.db.themePlaceSubmission.count({
        where: { userId, createdAt: { gte: new Date(Date.now() - DAY_MS) } },
      });
      if (recent >= DAILY_LIMIT) {
        throw new ValidationError(
          `You can suggest ${String(DAILY_LIMIT)} places a day. Try again tomorrow.`
        );
      }
      const taken = await fastify.db.themePlaceSubmission.findUnique({
        where: { themeSlug_placeId: { themeSlug, placeId } },
        select: { id: true },
      });
      if (taken) throw new ConflictError("Someone already suggested this place for this map");

      let place;
      try {
        place = await getPlaceDetails(placeId);
      } catch (error) {
        if (error instanceof PlaceNotFoundError)
          throw new ValidationError("That place was not found");
        throw error;
      }
      if (!inNyc(place.location, place.address))
        throw new ValidationError("That place is not in New York City");

      const row = await fastify.db.themePlaceSubmission.create({
        data: { themeSlug, placeId, label: place.name.slice(0, 100), note, userId },
      });
      return reply.status(201).send({ id: row.id, label: row.label, status: row.status });
    }
  );

  fastify.get(
    "/api/theme-submissions",
    { config: RATE_LIMITS.freeEvents },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = ListQuerySchema.safeParse(request.query);
      if (!parsed.success) throw new ValidationError("theme must be a theme slug");
      const rows = await fastify.db.themePlaceSubmission.findMany({
        where: { themeSlug: parsed.data.theme, status: "approved" },
        orderBy: { reviewedAt: "desc" },
        select: { placeId: true, label: true, note: true },
      });
      return reply.header("Cache-Control", CACHE_CONTROL).send({ places: rows });
    }
  );

  fastify.get(
    "/api/admin/theme-submissions",
    { preHandler: [requireSession, requireAdmin] },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const rows = await fastify.db.themePlaceSubmission.findMany({
        where: { status: "pending" },
        orderBy: { createdAt: "asc" },
        include: { user: { select: { email: true, name: true } } },
      });
      const submissions = rows.map((row) => ({
        id: row.id,
        themeSlug: row.themeSlug,
        placeId: row.placeId,
        label: row.label,
        note: row.note,
        createdAt: row.createdAt.toISOString(),
        submitter: row.user.name ?? row.user.email,
      }));
      return reply.header("Cache-Control", "no-store").send({ submissions });
    }
  );

  fastify.post(
    "/api/admin/theme-submissions/:id/review",
    { preHandler: [requireSession, requireAdmin] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const params = ReviewParamsSchema.safeParse(request.params);
      const body = ReviewSchema.safeParse(request.body);
      if (!params.success || !body.success) {
        throw new ValidationError("decision must be approved or rejected");
      }
      const { count } = await fastify.db.themePlaceSubmission.updateMany({
        where: { id: params.data.id, status: "pending" },
        data: { status: body.data.decision, reviewedAt: new Date() },
      });
      if (count === 0) throw new ConflictError("That suggestion is not waiting for review");
      return reply.send({ id: params.data.id, status: body.data.decision });
    }
  );
}
