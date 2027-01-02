/**
 * Participant repository module.
 *
 * Handles all database operations for Participant entities.
 * @module repositories/participant
 */

import type { PrismaClient, Participant, TravelMode } from "@prisma/client";
import { createLogger } from "../lib/logger.js";
import { CLAIMABLE_WHERE } from "../utils/claimable.js";
import { assignColor } from "../utils/colors.js";

const logger = createLogger("ParticipantRepository");

/**
 * Data for creating a new participant in the database.
 * Coordinates come from geocoding service. The repository picks the color.
 * Note: Location fields are nullable for organizer participants.
 */
export interface CreateParticipantData {
  eventId: string;
  name: string;
  address: string | null;
  formattedAddress: string | null;
  area?: string;
  lat: number | null;
  lng: number | null;
  tokenHash?: string;
  isOrganizer?: boolean;
  travelMode?: TravelMode;
}

interface StartingPoint {
  address: string;
  formattedAddress: string;
  area: string | null;
  lat: number;
  lng: number;
}

export interface UpdateParticipantData {
  name?: string;
  travelMode?: TravelMode;
  startingPoint?: StartingPoint;
}

/**
 * Repository for Participant database operations.
 */
export class ParticipantRepository {
  constructor(private readonly db: PrismaClient) {}

  /**
   * Creates a new participant with the first color nobody in the event uses.
   * @param data - Participant data including geocoded coordinates
   * @returns Created participant
   */
  async create(data: CreateParticipantData): Promise<Participant> {
    logger.debug({ eventId: data.eventId, name: data.name }, "Creating participant");

    return this.db.$transaction(async (tx) => {
      // Joins to one event take turns here, so two of them never read the same free color.
      // NO KEY UPDATE leaves votes, whose foreign key only takes KEY SHARE, unblocked.
      await tx.$queryRaw`SELECT id FROM event WHERE id = ${data.eventId} FOR NO KEY UPDATE`;
      const used = await tx.participant.findMany({
        where: { eventId: data.eventId },
        select: { color: true },
      });

      return tx.participant.create({
        data: {
          eventId: data.eventId,
          name: data.name,
          address: data.address,
          formattedAddress: data.formattedAddress,
          area: data.area,
          lat: data.lat,
          lng: data.lng,
          color: assignColor(used.map((p) => p.color)),
          tokenHash: data.tokenHash,
          isOrganizer: data.isOrganizer ?? false,
          travelMode: data.travelMode,
        },
      });
    });
  }

  /**
   * Finds a participant by its ID.
   * @param id - Participant UUID
   * @returns Participant or null if not found
   */
  async findById(id: string): Promise<Participant | null> {
    return this.db.participant.findUnique({
      where: { id },
    });
  }

  /**
   * Finds all participants for an event.
   * @param eventId - Event ID
   * @returns Array of participants ordered by creation time
   */
  async findByEventId(eventId: string): Promise<Participant[]> {
    return this.db.participant.findMany({
      where: { eventId },
      orderBy: { createdAt: "asc" },
    });
  }

  /**
   * Counts participants in an event.
   * @param eventId - Event ID
   * @returns Number of participants
   */
  async countByEventId(eventId: string): Promise<number> {
    return this.db.participant.count({
      where: { eventId },
    });
  }

  /**
   * Updates a participant.
   * @param id - Participant UUID
   * @param data - Fields to update
   * @returns Updated participant
   */
  async update(id: string, data: UpdateParticipantData): Promise<Participant> {
    logger.debug({ participantId: id }, "Updating participant");

    return this.db.participant.update({
      where: { id },
      data: { name: data.name, travelMode: data.travelMode, ...data.startingPoint },
    });
  }

  /**
   * Hands a claimable row to a new token holder. The condition lives in one
   * UPDATE so concurrent claims produce exactly one winner.
   * @param id - Participant UUID
   * @param eventId - Event the row must belong to
   * @param tokenHash - Hash of the winner's new token
   * @returns The claimed participant, or null if no claimable row matched
   */
  async claim(id: string, eventId: string, tokenHash: string): Promise<Participant | null> {
    const [claimed] = await this.db.participant.updateManyAndReturn({
      where: { id, eventId, ...CLAIMABLE_WHERE },
      data: { tokenHash },
    });
    return claimed ?? null;
  }

  /**
   * Makes a row claimable again and removes what its holder did with it.
   * Clearing the account link matters because UserEvent.participantId is unique:
   * a stale link would stop the next claimer from saving the event to their account.
   * @param id - Participant UUID
   * @returns Updated participant
   */
  async unclaim(id: string): Promise<Participant> {
    // The row update comes first: its lock makes an in-flight castVote wait and then fail the token check.
    const [participant] = await this.db.$transaction([
      this.db.participant.update({ where: { id }, data: { tokenHash: null } }),
      this.db.vote.deleteMany({ where: { participantId: id } }),
      this.db.userEvent.updateMany({ where: { participantId: id }, data: { participantId: null } }),
    ]);
    return participant;
  }

  /**
   * Deletes a participant.
   * @param id - Participant UUID
   * @returns Deleted participant
   */
  async delete(id: string): Promise<Participant> {
    logger.debug({ participantId: id }, "Deleting participant");

    return this.db.participant.delete({
      where: { id },
    });
  }

  /**
   * Checks if a participant exists.
   * @param id - Participant UUID
   * @returns True if participant exists
   */
  async exists(id: string): Promise<boolean> {
    const count = await this.db.participant.count({
      where: { id },
    });
    return count > 0;
  }

  /**
   * Checks if a participant belongs to a specific event.
   * @param id - Participant UUID
   * @param eventId - Event ID
   * @returns True if participant exists and belongs to the event
   */
  async belongsToEvent(id: string, eventId: string): Promise<boolean> {
    const count = await this.db.participant.count({
      where: { id, eventId },
    });
    return count > 0;
  }

  /**
   * Gets the tokenHash for a participant.
   * @param id - Participant UUID
   * @returns Token hash or null if participant doesn't exist or has no token
   */
  async getTokenHash(id: string): Promise<string | null> {
    const participant = await this.db.participant.findUnique({
      where: { id },
      select: { tokenHash: true },
    });
    return participant?.tokenHash ?? null;
  }

  /**
   * Finds a participant by token hash within an event.
   * Used for event-level authentication where any participant token is valid.
   * @param eventId - Event ID to search within
   * @param tokenHash - Hashed token to match
   * @returns Participant ID if found, null otherwise
   */
  async findByTokenHash(eventId: string, tokenHash: string): Promise<string | null> {
    const participant = await this.db.participant.findFirst({
      where: {
        eventId,
        tokenHash,
      },
      select: { id: true },
    });
    return participant?.id ?? null;
  }

  /**
   * Finds a participant by token hash within an event, including isOrganizer flag.
   * Used for unified authentication where authorization is based on isOrganizer.
   * @param eventId - Event ID to search within
   * @param tokenHash - Hashed token to match
   * @returns Participant ID and isOrganizer flag if found, null otherwise
   */
  async findByTokenHashWithDetails(
    eventId: string,
    tokenHash: string
  ): Promise<{ id: string; isOrganizer: boolean } | null> {
    const participant = await this.db.participant.findFirst({
      where: {
        eventId,
        tokenHash,
      },
      select: { id: true, isOrganizer: true },
    });
    return participant;
  }
}

/**
 * Creates a new ParticipantRepository instance.
 * @param db - Prisma client instance
 * @returns ParticipantRepository instance
 */
export function createParticipantRepository(db: PrismaClient): ParticipantRepository {
  return new ParticipantRepository(db);
}
