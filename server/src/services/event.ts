/**
 * Event service module.
 *
 * Contains business logic for event operations.
 * Returns raw database entities - transformation to Response DTOs
 * is handled by mappers in the route handlers.
 * @module services/event
 */

import type { PrismaClient } from "@prisma/client";
import {
  createEventRepository,
  type EventRepository,
  type EventWithParticipants,
} from "../repositories/event.js";
import type { CreateEventInput, UpdateEventInput } from "../schemas/event.js";
import {
  EventNotFoundError,
  EventAlreadyPublishedError,
  EventNotPublishedError,
  ValidationError,
  ExternalServiceError,
} from "../types/errors.js";
import { PlacesApiError } from "../lib/places/index.js";
import { assertVenueFromProvider, providerForVenueId } from "../lib/providers/index.js";
import { createVenueRepository, type VenueRepository } from "../repositories/venue.js";
import { createLogger } from "../lib/logger.js";
import { generateParticipantToken } from "../utils/token.js";
import { PARTICIPANT_COLORS } from "../utils/colors.js";
import { hideStartingPoints } from "../utils/hideStartingPoints.js";
import { calculateMEC, type GeoPoint, type MECResult } from "../utils/mec.js";

const logger = createLogger("EventService");

/**
 * Result of creating an event.
 * Includes the entity, participantToken (for organizer), and organizerParticipantId.
 */
export interface CreateEventResult {
  event: EventWithParticipants;
  participantToken: string;
  organizerParticipantId: string;
}

/**
 * Service for event business logic.
 *
 * All methods return raw database entities. Transformation to
 * Response DTOs should be done in route handlers using mappers.
 */
export class EventService {
  private readonly repository: EventRepository;
  private readonly venueRepository: VenueRepository;

  constructor(db: PrismaClient) {
    this.repository = createEventRepository(db);
    this.venueRepository = createVenueRepository(db);
  }

  /**
   * Creates a new event with an auto-created organizer participant.
   * The organizer participant initially has no location; MEC calculations
   * include any participant who has valid coordinates (including the organizer
   * once they add a location).
   * Uses repository with ID collision retry logic.
   * @param input - Event creation data
   * @returns Created event entity, participantToken, and organizerParticipantId
   */
  async createEvent(input: CreateEventInput): Promise<CreateEventResult> {
    const { token: participantToken, hash: tokenHash } = generateParticipantToken();

    // Use repository method with ID collision retry logic
    const result = await this.repository.createWithOrganizerParticipant(
      {
        title: input.title,
        meetingTime: input.meetingTime,
        meetingTimeZone: input.meetingTimeZone,
        mapProvider: input.mapProvider,
        poster: input.poster,
        titleFont: input.titleFont,
      },
      {
        name: "Organizer",
        color: PARTICIPANT_COLORS[0],
        tokenHash,
      }
    );

    return {
      event: result.event,
      participantToken,
      organizerParticipantId: result.organizerParticipantId,
    };
  }

  /**
   * Gets an event by ID.
   * @param id - Event UUID
   * @returns Event entity with participants
   * @throws EventNotFoundError if event doesn't exist
   */
  async getEvent(id: string): Promise<EventWithParticipants> {
    const event = await this.repository.findById(id);

    if (!event) {
      throw new EventNotFoundError(id);
    }

    return event;
  }

  /**
   * Updates an event.
   * @param id - Event UUID
   * @param input - Fields to update
   * @returns Updated event entity
   * @throws EventNotFoundError if event doesn't exist
   */
  async updateEvent(id: string, input: UpdateEventInput): Promise<EventWithParticipants> {
    const exists = await this.repository.exists(id);
    if (!exists) {
      throw new EventNotFoundError(id);
    }

    return this.repository.update(id, input);
  }

  /**
   * Deletes an event.
   * @param id - Event UUID
   * @throws EventNotFoundError if event doesn't exist
   */
  async deleteEvent(id: string): Promise<void> {
    const exists = await this.repository.exists(id);
    if (!exists) {
      throw new EventNotFoundError(id);
    }

    await this.repository.delete(id);
  }

  /**
   * Gets the Minimum Enclosing Circle (MEC) for an event's participants.
   * Includes all participants with valid coordinates. The organizer is included
   * if they have a location; when organizer lat/lng are null they are naturally
   * excluded.
   * @param eventId - Event ID
   * @param joined - False computes from areas, as one person's circle is centered on them
   * @returns MEC result with center and radius, or null values if no participants have locations
   * @throws EventNotFoundError if event doesn't exist
   */
  async getMEC(eventId: string, joined: boolean): Promise<MECResult | null> {
    const found = await this.getEvent(eventId);
    const event = joined ? found : hideStartingPoints(found);

    // Filter participants with valid coordinates. Organizer is included only if
    // they have non-null lat/lng (initially organizer has no location).
    const participantsWithLocation = event.participants.filter(
      (p): p is typeof p & { lat: NonNullable<typeof p.lat>; lng: NonNullable<typeof p.lng> } =>
        p.lat !== null && p.lng !== null
    );

    if (participantsWithLocation.length === 0) {
      return null;
    }

    // Convert to GeoPoint array
    const points: GeoPoint[] = participantsWithLocation.map((p) => ({
      lat: Number(p.lat),
      lng: Number(p.lng),
    }));

    return calculateMEC(points);
  }

  /**
   * Publishes an event with the selected venue.
   *
   * Validates the venue via Google Places API before publishing.
   * If venue is valid, upserts it to the database for caching.
   * @param eventId - Event ID
   * @param venueId - Google Place ID of the selected venue
   * @returns Updated event with publishedVenueId and publishedAt
   * @throws EventNotFoundError if event doesn't exist
   * @throws EventAlreadyPublishedError if event is already published
   * @throws ValidationError if venue ID is invalid or from another provider than the event
   * @throws ExternalServiceError if Google Places API fails
   */
  async publishEvent(eventId: string, venueId: string): Promise<EventWithParticipants> {
    // Verify event exists
    const event = await this.repository.findById(eventId);
    if (!event) {
      throw new EventNotFoundError(eventId);
    }

    // Check if already published
    if (event.publishedAt !== null) {
      throw new EventAlreadyPublishedError();
    }

    assertVenueFromProvider(venueId, event.mapProvider);
    const provider = providerForVenueId(venueId);
    try {
      const details = await provider.getDetails(venueId);

      // Upsert venue to database for caching (non-blocking)
      this.venueRepository
        .upsert({
          id: details.placeId,
          name: details.name,
          address: details.address,
          lat: details.location.lat,
          lng: details.location.lng,
          category: details.types.length > 0 ? (details.types[0] ?? null) : null,
          rating: details.rating,
          priceLevel: details.priceLevel,
          photoUrl: details.photoReference ? provider.photoUrl(details.photoReference) : null,
        })
        .catch((error: unknown) => {
          logger.error({ err: error, venueId }, "Failed to upsert venue to database");
        });
    } catch (error) {
      if (error instanceof PlacesApiError) {
        // INVALID_REQUEST or NOT_FOUND indicates invalid venue ID
        if (error.status === "INVALID_REQUEST" || error.status === "NOT_FOUND") {
          throw new ValidationError(`Invalid venue ID: ${venueId}`);
        }
        throw new ExternalServiceError(provider.displayName, error.message);
      }
      throw error;
    }

    logger.info({ eventId, venueId }, "Publishing event");
    return this.repository.publish(eventId, venueId);
  }

  /**
   * Unpublishes an event, clearing the published venue.
   * @param eventId - Event ID
   * @returns Updated event with publishedVenueId and publishedAt set to null
   * @throws EventNotFoundError if event doesn't exist
   * @throws EventNotPublishedError if event is not published
   */
  async unpublishEvent(eventId: string): Promise<EventWithParticipants> {
    // Verify event exists
    const event = await this.repository.findById(eventId);
    if (!event) {
      throw new EventNotFoundError(eventId);
    }

    // Check if published
    if (event.publishedAt === null) {
      throw new EventNotPublishedError();
    }

    logger.info({ eventId }, "Unpublishing event");
    return this.repository.unpublish(eventId);
  }
}

/**
 * Creates a new EventService instance.
 * @param db - Prisma client instance
 * @returns EventService instance
 */
export function createEventService(db: PrismaClient): EventService {
  return new EventService(db);
}
