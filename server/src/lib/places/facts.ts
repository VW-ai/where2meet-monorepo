/**
 * Place facts from Places API (New) Place Details. The legacy Details API the rest of the
 * server uses has no fine-grained types such as `steak_house`.
 * @module lib/places/facts
 */

import { config } from "../config.js";
import { boroughOf } from "../geo/nyc.js";
import { cacheFacts, getCachedFacts } from "./cache.js";
import { withRetry } from "./client.js";
import { PlaceNotFoundError, PlacesApiError } from "./errors.js";
import { stubFacts } from "./stub.js";
import type { PlaceFacts } from "./types.js";

const FIELD_MASK = "id,displayName,types,userRatingCount,rating,location,formattedAddress";

interface NewPlace {
  id: string;
  displayName?: { text: string };
  types?: string[];
  userRatingCount?: number;
  rating?: number;
  location?: { latitude: number; longitude: number };
  formattedAddress?: string;
}

async function fetchFacts(placeId: string): Promise<PlaceFacts> {
  const response = await fetch(
    `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
    {
      headers: { "X-Goog-Api-Key": config.GOOGLE_MAPS_API_KEY, "X-Goog-FieldMask": FIELD_MASK },
      signal: AbortSignal.timeout(config.PLACES_TIMEOUT_MS),
    }
  );
  // Google answers 400 for an ID it cannot parse and 404 for one it does not know.
  if (response.status === 404 || response.status === 400) throw new PlaceNotFoundError(placeId);
  if (response.status === 429) throw new PlacesApiError("API quota exceeded", "OVER_QUERY_LIMIT");
  if (!response.ok) {
    throw new PlacesApiError(`HTTP error: ${String(response.status)}`, "HTTP_ERROR");
  }
  const place = (await response.json()) as NewPlace;
  if (!place.location) throw new PlaceNotFoundError(placeId);
  const address = place.formattedAddress ?? "";
  return {
    placeId: place.id,
    name: place.displayName?.text ?? "",
    types: place.types ?? [],
    reviewCount: place.userRatingCount ?? 0,
    rating: place.rating ?? null,
    location: { lat: place.location.latitude, lng: place.location.longitude },
    address,
    borough: boroughOf(address),
  };
}

export async function getPlaceFacts(placeId: string): Promise<PlaceFacts> {
  if (config.PLACES_STUB) return stubFacts(placeId);
  const cached = await getCachedFacts(placeId);
  if (cached) return cached;
  const facts = await withRetry(() => fetchFacts(placeId));
  await cacheFacts(facts);
  return facts;
}
