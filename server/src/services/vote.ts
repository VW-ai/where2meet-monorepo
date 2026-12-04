/**
 * Vote service module.
 *
 * Contains business logic for voting operations.
 * All voting operations use transactions to ensure atomicity and consistency.
 * @module services/vote
 */

import type { PrismaClient, Vote } from "@prisma/client";
import { createEventRepository, type EventRepository } from "../repositories/event.js";
import { createVoteRepository, type VoteRepository, type VoteStats } from "../repositories/vote.js";
import type { VenueData } from "../repositories/venue.js";
import { EventNotFoundError, ForbiddenError, EventAlreadyPublishedError } from "../types/errors.js";
import { createLogger } from "../lib/logger.js";
import { assertVenueFromProvider } from "../lib/providers/index.js";

const logger = createLogger("VoteService");

/**
 * Service for vote business logic.
 * Implements transactional voting to ensure data consistency.
 */
export class VoteService {
  private readonly eventRepository: EventRepository;
  private readonly voteRepository: VoteRepository;
  private readonly db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
    this.eventRepository = createEventRepository(db);
    this.voteRepository = createVoteRepository(db);
  }

  /**
   * Casts a vote for a venue in an event. Casting the same vote again returns the stored one.
   *
   * The venue table is shared by every event, so venue data sent with a vote only
   * fills a row nobody has stored yet. Existing rows change only through the
   * server's own provider fetches.
   * @param eventId - Event ID
   * @param participantId - Participant ID
   * @param venueId - Google Place ID, or "amap:<POI id>"
   * @param venueData - Venue data the client got from the provider
   * @param tokenHash - Hash of the token the caller authenticated with
   * @returns Created or existing vote
   * @throws EventNotFoundError if event doesn't exist
   * @throws EventAlreadyPublishedError if event is published
   * @throws ValidationError if the venue comes from another provider than the event
   * @throws ForbiddenError if the participant no longer holds that token
   */
  async castVote(
    eventId: string,
    participantId: string,
    venueId: string,
    venueData: VenueData,
    tokenHash: string
  ): Promise<Vote> {
    logger.info({ eventId, participantId, venueId }, "Casting vote");

    return await this.db.$transaction(async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: eventId },
        select: { publishedAt: true, mapProvider: true },
      });
      if (!event) {
        throw new EventNotFoundError(eventId);
      }
      if (event.publishedAt) {
        throw new EventAlreadyPublishedError();
      }
      assertVenueFromProvider(venueId, event.mapProvider);

      // FOR SHARE waits for an unclaim or account deletion that is rewriting this row,
      // then rechecks the token, so a vote that passed auth before either can't land.
      const holders = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM participant
        WHERE id = ${participantId}::uuid AND event_id = ${eventId} AND token_hash = ${tokenHash}
        FOR SHARE`;
      if (holders.length === 0) {
        throw new ForbiddenError("Invalid token");
      }

      await tx.venue.createMany({ data: [{ ...venueData, id: venueId }], skipDuplicates: true });

      // ON CONFLICT DO NOTHING makes concurrent identical votes converge on one row.
      await tx.vote.createMany({
        data: [{ eventId, participantId, venueId }],
        skipDuplicates: true,
      });
      return tx.vote.findUniqueOrThrow({
        where: { eventId_participantId_venueId: { eventId, participantId, venueId } },
      });
    });
  }

  /**
   * Removes a vote for a venue in an event.
   * Uses deleteMany for idempotency (no error if vote doesn't exist).
   * @param eventId - Event ID
   * @param participantId - Participant ID
   * @param venueId - Venue ID
   * @returns true if vote was deleted, false if it didn't exist
   * @throws EventNotFoundError if event doesn't exist
   * @throws EventAlreadyPublishedError if event is published
   */
  async removeVote(eventId: string, participantId: string, venueId: string): Promise<boolean> {
    const status = await this.eventRepository.getStatus(eventId);
    if (!status) {
      throw new EventNotFoundError(eventId);
    }
    if (status.publishedAt) {
      throw new EventAlreadyPublishedError();
    }

    const count = await this.voteRepository.deleteByEventParticipantVenue(
      eventId,
      participantId,
      venueId
    );

    logger.info({ eventId, participantId, venueId, deleted: count > 0 }, "Vote removal completed");

    return count > 0;
  }

  /**
   * Gets vote statistics for an event.
   * Returns aggregated vote counts and voter lists per venue.
   * @param eventId - Event ID
   * @returns Vote statistics with venue details
   * @throws EventNotFoundError if event doesn't exist
   */
  async getVoteStatistics(eventId: string): Promise<VoteStats[]> {
    logger.debug({ eventId }, "Getting vote statistics");

    // Verify event exists
    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new EventNotFoundError(eventId);
    }

    // Get aggregated vote statistics
    const stats = await this.voteRepository.getVoteStatistics(eventId);

    logger.info(
      {
        eventId,
        venueCount: stats.length,
        totalVotes: stats.reduce((sum, s) => sum + s.voteCount, 0),
      },
      "Vote statistics retrieved"
    );

    return stats;
  }
}

/**
 * Creates a new VoteService instance.
 * @param db - Prisma client instance
 * @returns VoteService instance
 */
export function createVoteService(db: PrismaClient): VoteService {
  return new VoteService(db);
}
