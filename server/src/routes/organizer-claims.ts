/**
 * Organizer claim route: turns a one-time link from an AI agent into organizer access.
 * @module routes/organizer-claims
 */

import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { RATE_LIMITS } from "../lib/rateLimits.js";
import { EventIdSchema } from "../schemas/event.js";
import { redeemOrganizerClaim } from "../services/organizerClaim.js";
import { ValidationError } from "../types/errors.js";

const ClaimBodySchema = z.object({ code: z.string().min(1).max(100) });

/**
 * Registers POST /api/events/:id/organizer-claim.
 * @param fastify - Fastify instance
 */
export function organizerClaimRoutes(fastify: FastifyInstance): void {
  fastify.post<{ Params: { id: string }; Body: unknown }>(
    "/api/events/:id/organizer-claim",
    // Codes carry 192 bits, so the limit is for scripts, not for guessing.
    { config: RATE_LIMITS.auth },
    async (request, reply) => {
      const params = EventIdSchema.safeParse(request.params);
      if (!params.success) {
        throw new ValidationError("Invalid event ID format");
      }
      const body = ClaimBodySchema.safeParse(request.body);
      if (!body.success) {
        throw body.error;
      }
      const claim = await redeemOrganizerClaim(fastify.db, params.data.id, body.data.code);
      return reply.send(claim);
    }
  );
}
