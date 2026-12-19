/**
 * Event mapper module.
 *
 * Transforms database entities to Response DTOs with runtime validation.
 * Centralizes all transformation logic for Event and Participant entities.
 * @module mappers/event
 */

import type { Participant } from "@prisma/client";
import type { EventWithParticipants } from "../repositories/event.js";
import {
  EventResponseSchema,
  CreateEventResponseSchema,
  ParticipantResponseSchema,
  CreateParticipantResponseSchema,
  GetMECResponseSchema,
  type EventResponse,
  type CreateEventResponse,
  type ParticipantResponse,
  type CreateParticipantResponse,
  type MECResponse,
  type GetMECResponse,
  type EventSettingsResponse,
  type PublicParticipant,
} from "../dto/index.js";
import type { MECResult } from "../utils/mec.js";
import { isClaimable } from "../utils/claimable.js";

export function toPublicParticipant(entity: Participant): PublicParticipant {
  return {
    id: entity.id,
    name: entity.name,
    address: entity.address,
    lat: entity.lat === null ? null : Number(entity.lat),
    lng: entity.lng === null ? null : Number(entity.lng),
    color: entity.color,
    // The shipped iOS app decodes fuzzyLocation as a required field.
    fuzzyLocation: false,
    isOrganizer: entity.isOrganizer,
    travelMode: entity.travelMode,
    claimable: isClaimable(entity),
  };
}

/**
 * Transforms a Participant entity to ParticipantResponse DTO.
 * Validates output at runtime to ensure contract compliance.
 * Handles null lat/lng for organizer participants.
 */
export function toParticipantResponse(entity: Participant): ParticipantResponse {
  const { lat, lng, ...participant } = toPublicParticipant(entity);

  return ParticipantResponseSchema.parse({
    ...participant,
    location: lat !== null && lng !== null ? { lat, lng } : null,
  });
}

/**
 * Transforms a Participant entity to CreateParticipantResponse DTO.
 * Includes optional participantToken for self-registration.
 * Validates output at runtime to ensure contract compliance.
 */
export function toCreateParticipantResponse(
  entity: Participant,
  participantToken?: string
): CreateParticipantResponse {
  return CreateParticipantResponseSchema.parse({
    ...toParticipantResponse(entity),
    participantToken,
  });
}

/**
 * Transforms MEC data from event entity to MECResponse DTO.
 * Returns null if no MEC data exists.
 */
export function toMECResponse(_entity: EventWithParticipants): MECResponse | null {
  // MEC fields will be added in Milestone 3
  // For now, return null since Event doesn't have MEC fields yet
  return null;
}

/**
 * Transforms MEC calculation result to GetMECResponse DTO.
 * Returns null center and radiusMeters if no MEC result.
 * @param mecResult - MEC calculation result from EventService.getMEC()
 */
export function toGetMECResponse(mecResult: MECResult | null): GetMECResponse {
  if (!mecResult) {
    return GetMECResponseSchema.parse({
      center: null,
      radiusMeters: null,
    });
  }

  return GetMECResponseSchema.parse({
    center: {
      lat: mecResult.center.lat,
      lng: mecResult.center.lng,
    },
    radiusMeters: mecResult.radiusMeters,
  });
}

/**
 * Transforms event settings to EventSettingsResponse DTO.
 * Currently uses default values; will be configurable in future.
 */
export function toEventSettingsResponse(): EventSettingsResponse {
  return {
    allowParticipantsAfterPublish: false,
  };
}

/**
 * Transforms an Event entity to EventResponse DTO.
 * Validates output at runtime to ensure contract compliance.
 * Does NOT include tokens.
 */
export function toEventResponse(entity: EventWithParticipants): EventResponse {
  const response = {
    id: entity.id,
    title: entity.title,
    meetingTime: entity.meetingTime?.toISOString() ?? null,
    meetingTimeZone: entity.meetingTimeZone,
    mapProvider: entity.mapProvider,
    poster: entity.poster,
    titleFont: entity.titleFont,
    participants: entity.participants.map(toParticipantResponse),
    mec: toMECResponse(entity),
    publishedVenueId: entity.publishedVenueId,
    publishedAt: entity.publishedAt?.toISOString() ?? null,
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
    settings: toEventSettingsResponse(),
  };

  return EventResponseSchema.parse(response);
}

/**
 * Transforms an Event entity to CreateEventResponse DTO.
 * Validates output at runtime to ensure contract compliance.
 * Includes participantToken (for organizer) and organizerParticipantId (only used after creation).
 */
export function toCreateEventResponse(
  entity: EventWithParticipants,
  participantToken: string,
  organizerParticipantId: string
): CreateEventResponse {
  const response = {
    id: entity.id,
    title: entity.title,
    meetingTime: entity.meetingTime?.toISOString() ?? null,
    meetingTimeZone: entity.meetingTimeZone,
    mapProvider: entity.mapProvider,
    poster: entity.poster,
    titleFont: entity.titleFont,
    participants: entity.participants.map(toParticipantResponse),
    mec: toMECResponse(entity),
    publishedVenueId: entity.publishedVenueId,
    publishedAt: entity.publishedAt?.toISOString() ?? null,
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
    settings: toEventSettingsResponse(),
    participantToken,
    organizerParticipantId,
  };

  return CreateEventResponseSchema.parse(response);
}
