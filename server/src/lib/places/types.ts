/**
 * Type definitions for Google Places API.
 * @module lib/places/types
 */

import type { Borough } from "../geo/nyc.js";

/** Supported venue categories mapped to Google Place types */
export const CATEGORY_TO_PLACE_TYPE = {
  cafe: "cafe",
  restaurant: "restaurant",
  bar: "bar",
  park: "park",
  library: "library",
  gym: "gym",
  museum: "museum",
  shopping: "shopping_mall",
  things_to_do: "tourist_attraction",
} as const satisfies Record<string, string>;

/** Supported category names */
export type VenueCategory = keyof typeof CATEGORY_TO_PLACE_TYPE;

/** Geographic point for search center */
export interface GeoPoint {
  lat: number;
  lng: number;
}

/**
 * Place result from Google Places API (normalized).
 */
export interface PlaceResult {
  placeId: string;
  name: string;
  address: string;
  location: GeoPoint;
  types: string[];
  rating: number | null;
  userRatingsTotal: number | null;
  priceLevel: number | null;
  openNow: boolean | null;
  photoReference: string | null;
}

/**
 * Detailed place information from Place Details API.
 */
export interface PlaceDetails extends PlaceResult {
  formattedPhoneNumber: string | null;
  website: string | null;
  openingHours: string[] | null;
}

export interface PlaceFacts {
  placeId: string;
  name: string;
  types: string[];
  reviewCount: number;
  rating: number | null;
  location: GeoPoint;
  address: string;
  /** ISO 3166-1 alpha-2, such as "JP", and its English name. */
  country: { code: string; name: string } | null;
  locality: string | null;
  /** The first-level division, such as a US state or a Japanese prefecture. */
  adminArea: string | null;
  borough: Borough | null;
}

// ============================================================================
// Google API Response Types (internal)
// ============================================================================

export interface GooglePlaceResult {
  place_id: string;
  name: string;
  vicinity?: string;
  formatted_address?: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  types?: string[];
  rating?: number;
  user_ratings_total?: number;
  price_level?: number;
  opening_hours?: {
    open_now?: boolean;
    weekday_text?: string[];
  };
  photos?: { photo_reference: string }[];
  formatted_phone_number?: string;
  website?: string;
}

export interface GooglePlacesSearchResponse {
  status: string;
  results: GooglePlaceResult[];
  error_message?: string;
  next_page_token?: string;
}

export interface GooglePlaceDetailsResponse {
  status: string;
  result?: GooglePlaceResult;
  error_message?: string;
}
