/**
 * API-related type definitions
 */

import { Location, MapProvider } from './map';
import { Venue, VenueCategory } from '@/entities/venue/types';

// ============================================================================
// API Request/Response Types
// ============================================================================

/**
 * Venue search request for backend API
 */
export interface VenueSearchRequest {
  center: Location; // search center point (usually from MEC endpoint)
  searchRadius: number; // meters (100-50000)
  query?: string; // text search
  categories?: VenueCategory[]; // category filter
  eventId?: string; // the meeting the search is made from
  mapProvider?: MapProvider; // the meeting's map provider, google when omitted
}

/**
 * Venue search response from backend API
 */
export interface VenueSearchResponse {
  venues: Venue[];
  totalResults: number;
  searchCenter: Location; // MEC center of all participants
}

// ============================================================================
// Voting API Types
// ============================================================================

/**
 * Request to cast a vote for a venue
 * Note: participantId is now in the URL path
 */
export interface CastVoteRequest {
  venueId: string;
  venueData: {
    name: string;
    address?: string;
    lat: number;
    lng: number;
    category?: string;
    rating?: number;
    priceLevel?: number;
    photoUrl?: string;
  };
}

/**
 * Response from casting a vote
 */
export interface CastVoteResponse {
  success: true;
  voteId: string;
}

/**
 * Response from removing a vote
 */
export interface RemoveVoteResponse {
  success: true;
  deleted: boolean; // false if vote didn't exist
}

/**
 * Venue with vote information
 */
export interface VenueWithVotes {
  id: string;
  name: string;
  address: string | null;
  location: { lat: number; lng: number };
  category: string | null;
  rating: number | null;
  priceLevel: number | null;
  photoUrl: string | null;
  voteCount: number;
  voters: string[]; // Array of participant IDs who voted
}

/**
 * Vote statistics response
 */
export interface VoteStatisticsResponse {
  venues: VenueWithVotes[];
  totalVotes: number;
}

// ============================================================================
// UI State Types
// ============================================================================

export type ActiveSection = 'participants' | 'venues';
