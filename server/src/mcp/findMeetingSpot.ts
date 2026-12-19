/**
 * The find_meeting_spot tool: the middle of a group and the venues around it that are easiest for everyone.
 * @module mcp/findMeetingSpot
 */

import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { AddressNotFoundError } from "../lib/maps.js";
import { providerFor } from "../lib/providers/index.js";
import type { GeoPoint, PlaceResult } from "../lib/places/index.js";
import { createVenueService } from "../services/venue.js";
import { calculateMEC, haversineDistance } from "../utils/mec.js";

export const MAX_ORIGINS = 10;
const MIN_SEARCH_RADIUS_M = 800;
const MAX_SEARCH_RADIUS_M = 5000;

const OriginSchema = z
  .object({
    name: z.string().min(1).max(50).optional().describe("Who starts here, e.g. Alice"),
    address: z
      .string()
      .min(1)
      .max(255)
      .optional()
      .describe("Street address, station or neighborhood, e.g. 'Union Square, New York'"),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
  })
  .refine((o) => o.address !== undefined || (o.lat !== undefined && o.lng !== undefined), {
    message: "Each origin needs an address, or both lat and lng",
  });

export const FindMeetingSpotInput = z.object({
  origins: z
    .array(OriginSchema)
    .min(2)
    .max(MAX_ORIGINS)
    .describe("Where each person starts, 2 to 10 people"),
  what: z
    .string()
    .min(1)
    .max(100)
    .describe("Kind of place to meet at, e.g. 'coffee shop', 'ramen', 'park', 'quiet bar'"),
  limit: z.number().int().min(1).max(8).default(5).describe("How many venues to return"),
});

export type FindMeetingSpotArgs = z.infer<typeof FindMeetingSpotInput>;

interface ResolvedOrigin {
  name: string;
  address: string;
  point: GeoPoint;
}

export interface MeetingSpotVenue {
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating: number | null;
  googleMapsUrl: string;
  /** Straight-line kilometres from each origin, in the order the origins were given. */
  distancesKm: { name: string; km: number }[];
  maxDistanceKm: number;
}

export interface MeetingSpotResult {
  midpoint: { lat: number; lng: number };
  origins: { name: string; address: string; lat: number; lng: number }[];
  venues: MeetingSpotVenue[];
  attribution: string;
  planWithGroup: string;
}

/** Thrown for a problem the caller can fix, such as an address that does not exist. */
export class ToolInputError extends Error {}

function km(meters: number): number {
  return Math.round(meters / 100) / 10;
}

function googleMapsUrl(place: PlaceResult): string {
  const params = new URLSearchParams({
    api: "1",
    query: place.name,
    query_place_id: place.placeId,
  });
  return `https://www.google.com/maps/search/?${params.toString()}`;
}

async function resolveOrigins(origins: FindMeetingSpotArgs["origins"]): Promise<ResolvedOrigin[]> {
  const google = providerFor("google");
  return Promise.all(
    origins.map(async (origin, i) => {
      const name = origin.name ?? `Person ${String(i + 1)}`;
      if (origin.lat !== undefined && origin.lng !== undefined) {
        return {
          name,
          address: origin.address ?? `${String(origin.lat)},${String(origin.lng)}`,
          point: { lat: origin.lat, lng: origin.lng },
        };
      }
      const address = origin.address ?? "";
      try {
        const found = await google.geocode(address);
        return { name, address: found.formattedAddress, point: { lat: found.lat, lng: found.lng } };
      } catch (err) {
        if (err instanceof AddressNotFoundError) {
          throw new ToolInputError(`Could not find the address "${address}" for ${name}.`);
        }
        throw err;
      }
    })
  );
}

/**
 * Venues ranked so that the person who travels furthest travels as little as possible.
 * @param places - Search results
 * @param origins - Resolved starting points
 * @param limit - How many to keep
 * @returns Venues with the shortest longest trip first
 */
export function rankByLongestTrip(
  places: PlaceResult[],
  origins: ResolvedOrigin[],
  limit: number
): MeetingSpotVenue[] {
  return places
    .map((place) => {
      const distancesKm = origins.map((o) => ({
        name: o.name,
        km: km(haversineDistance(o.point, place.location)),
      }));
      return {
        name: place.name,
        address: place.address,
        lat: place.location.lat,
        lng: place.location.lng,
        rating: place.rating,
        googleMapsUrl: googleMapsUrl(place),
        distancesKm,
        maxDistanceKm: Math.max(...distancesKm.map((d) => d.km)),
      };
    })
    .sort((a, b) => a.maxDistanceKm - b.maxDistanceKm || (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, limit);
}

/**
 * Finds the midpoint of the group and the venues of the asked kind around it whose longest trip is shortest.
 * @param db - Prisma client
 * @param args - Validated tool input
 * @returns Midpoint, origins and ranked venues
 * @throws ToolInputError when an address cannot be found
 */
export async function findMeetingSpot(
  db: PrismaClient,
  args: FindMeetingSpotArgs
): Promise<MeetingSpotResult> {
  const origins = await resolveOrigins(args.origins);
  const mec = calculateMEC(origins.map((o) => o.point));
  if (!mec) {
    throw new ToolInputError("Could not compute a midpoint for these origins.");
  }
  const radius = Math.min(
    MAX_SEARCH_RADIUS_M,
    Math.max(MIN_SEARCH_RADIUS_M, Math.round(mec.radiusMeters / 2))
  );

  const { places } = await createVenueService(db).searchVenues(mec.center, radius, {
    query: args.what,
    mapProvider: "google",
  });

  return {
    midpoint: mec.center,
    origins: origins.map((o) => ({ name: o.name, address: o.address, ...o.point })),
    venues: rankByLongestTrip(places, origins, args.limit),
    attribution: "Venue data from Google Maps. Distances are straight-line.",
    planWithGroup:
      "To let the group see live travel times, vote and share one link, call create_meetup with the same people.",
  };
}
