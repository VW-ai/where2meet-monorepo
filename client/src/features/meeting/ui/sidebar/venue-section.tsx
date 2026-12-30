'use client';

import { useEffect, useState, useRef, useMemo, type ComponentType } from 'react';
import { useUIStore } from '@/features/meeting/model/ui-store';
import { useMeetingStore } from '@/features/meeting/model/meeting-store';
import { useVotingStore } from '@/features/voting/model/voting-store';
import { useMapStore } from '@/features/meeting/model/map-store';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { usePhotoGate } from '@/features/auth/model/photo-gate';
import { venueClient } from '@/features/meeting/api';
import { venueSearchFilters } from '@/features/meeting/lib/venue-search-filters';
import { sidebarVenues } from '@/features/meeting/lib/venue-list';
import { useUiVersion, type UiVersion } from '@/features/meeting/model/ui-version-store';
import type { Venue } from '@/entities';
import type { PlacePrediction } from '@/shared/lib/google-maps/places-autocomplete';
import { VenueCard, type VenueCardProps } from './venue-card';
import { VenueCardV2 } from './venue-card-v2';
import { PickAndSend } from './pick-and-send';
import { topLikedVenueId } from '@/features/meeting/lib/venue-list';
import { TravelTypeFilter } from './travel-type-filter';
import { SearchPillBar } from './search-pill-bar';
import { LikedFilterButton } from '@/features/voting/ui/liked-filter-button';
import { cn } from '@/shared/lib/cn';
import { defineMessages, useMessages } from '@/shared/lib/i18n';

const messages = defineMessages({
  en: {
    placeLoadFailed: (name: string) => `Couldn’t load “${name}”. Try searching for it instead.`,
    noEvent: 'No event selected',
    noCenter: 'No search center available. Add participants with locations first.',
    searchFailed: 'Failed to load venues',
    likedTitle: 'Liked Venues',
    title: 'Venues',
    likedCount: (n: number) => `${n} liked`,
    foundCount: (n: number) => `${n} found`,
    searching: 'Searching venues...',
    findPlaces: 'Find places to meet',
    findPlacesHint:
      'Search a type of place like "ramen" or "coffee", or a specific spot by name. Tap the heart to add it to the group\'s shortlist.',
    joinToSearch: 'Join the event to search for venues',
    noResults: (query: string) => `No venues found for "${query}"`,
    tryDifferent: 'Try a different search term',
    noVotes: 'No venues were voted for in this event',
    noLiked: 'No liked venues yet',
    publishedNoVotes: 'The event was published without any votes',
    likeHint: 'Like venues to see them here',
  },
  zh: {
    placeLoadFailed: (name: string) => `没能加载“${name}”，试试直接搜索它。`,
    noEvent: '没有选中的见面',
    noCenter: '还没有搜索中心。请先添加带出发地点的参与者。',
    searchFailed: '地点加载失败',
    likedTitle: '已喜欢的地点',
    title: '地点',
    likedCount: (n: number) => `已喜欢 ${n} 个`,
    foundCount: (n: number) => `找到 ${n} 个`,
    searching: '正在搜索地点…',
    findPlaces: '找个地方见面',
    findPlacesHint:
      '搜索地点类型，比如“火锅”或“咖啡”，也可以直接搜店名。点爱心就能加入大家的候选清单。',
    joinToSearch: '加入见面后即可搜索地点',
    noResults: (query: string) => `没有找到“${query}”相关的地点`,
    tryDifferent: '换个关键词试试',
    noVotes: '这次见面没有地点获得投票',
    noLiked: '还没有喜欢的地点',
    publishedNoVotes: '地点确定时还没有任何投票',
    likeHint: '喜欢的地点会显示在这里',
  },
});

const VENUE_LIST: Record<UiVersion, { Card: ComponentType<VenueCardProps>; className: string }> = {
  classic: { Card: VenueCard, className: 'space-y-4 px-2' },
  v2: { Card: VenueCardV2, className: 'space-y-0.5' },
};

export function VenueSection() {
  const version = useUiVersion();
  const { Card, className: listClassName } = VENUE_LIST[version];
  const { currentEvent, searchedVenues, setSearchedVenues, venueById, setSelectedVenue } =
    useMeetingStore();
  const { getAllVotedVenueIds, voteStatsByVenueId } = useVotingStore();
  const { searchQuery, searchExecutionTrigger, executedSearchQuery, setExecutedSearchQuery } =
    useUIStore();
  const { searchRadius, searchCircle } = useMapStore();
  const { isOrganizerMode, isParticipantMode } = useAuthStore();
  const t = useMessages(messages);

  // Check if user has joined (organizer or participant)
  const hasJoined = isOrganizerMode || isParticipantMode;

  // Derive ALL voted venues (from any participant) from voting-store and venue details from meeting-store
  // Subscribe to voteStatsByVenueId to re-render when votes change
  const savedVenues = useMemo(() => {
    const votedVenueIds = getAllVotedVenueIds();
    console.log('[VenueSection] Voted venues updated:', {
      count: votedVenueIds.length,
      venueIds: votedVenueIds,
      voteStatsCount: Object.keys(voteStatsByVenueId).length,
    });
    return votedVenueIds;
  }, [voteStatsByVenueId, getAllVotedVenueIds]);

  const likedVenueData: Record<string, Venue> = {};
  savedVenues.forEach((venueId) => {
    if (venueById[venueId]) {
      likedVenueData[venueId] = venueById[venueId];
    }
  });

  // Initialize venues from store (persists across view switches)
  const [venues, setVenues] = useState<Venue[]>(searchedVenues);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLikedOnly, setShowLikedOnly] = useState(false);
  const [isLikedExpanded, setIsLikedExpanded] = useState(false);

  // Check if event is published
  const isPublished = !!currentEvent?.publishedAt;

  // Preserve user's UI preferences before forcing liked mode
  const prevShowLikedOnlyRef = useRef(showLikedOnly);
  const prevIsLikedExpandedRef = useRef(isLikedExpanded);
  const didForceRef = useRef(false);

  // Track if this is the initial mount (to skip redundant searches)
  const isInitialMount = useRef(true);
  const lastSearchParamsRef = useRef<{
    query: string;
    eventId: string | null;
    radius: number;
    center: { lat: number; lng: number } | null;
  } | null>(null);

  // Sync local venues with store when returning to venue section
  useEffect(() => {
    if (searchedVenues.length > 0 && venues.length === 0) {
      setVenues(searchedVenues);
    }
  }, [searchedVenues, venues.length]);

  // Listen for search execution trigger from category filters
  useEffect(() => {
    if (searchExecutionTrigger > 0 && searchQuery.trim()) {
      setExecutedSearchQuery(searchQuery);
      // Show the new results rather than the liked list (published events stay on liked)
      if (!isPublished) {
        setIsLikedExpanded(false);
        setShowLikedOnly(false);
      }
    }
  }, [searchExecutionTrigger, searchQuery, setExecutedSearchQuery, isPublished]);

  useEffect(() => {
    usePhotoGate.getState().noteSearch(executedSearchQuery);
  }, [executedSearchQuery]);

  // A specific place was picked from the suggestions: put exactly that place at the top
  // of the list and select it, instead of running a broad search on its name
  const handlePlaceSelect = async (prediction: PlacePrediction) => {
    usePhotoGate.getState().noteSearch(prediction.main_text);
    setError(null);
    setLoading(true);
    try {
      const venue = await venueClient.get(prediction.place_id);
      const next = [venue, ...venues.filter((v) => v.id !== venue.id)];
      setVenues(next);
      setSearchedVenues(next);
      setSelectedVenue(venue);
    } catch (err) {
      console.error('Failed to load place:', err);
      setError(t.placeLoadFailed(prediction.main_text));
    } finally {
      setLoading(false);
    }
  };

  // Search venues when a search query is executed (Phase 2 of two-phase search)
  // Re-search when search radius changes (dragging the circle)
  useEffect(() => {
    async function searchVenues() {
      // On initial mount, skip search if we already have venues from the store
      if (isInitialMount.current) {
        isInitialMount.current = false;
        if (searchedVenues.length > 0 && executedSearchQuery.trim()) {
          // Already have data from store, update refs and skip search
          lastSearchParamsRef.current = {
            query: executedSearchQuery,
            eventId: currentEvent?.id ?? null,
            radius: searchRadius,
            center: searchCircle?.center ?? null,
          };
          return;
        }
      }

      if (!executedSearchQuery.trim()) {
        return; // Don't clear - preserve existing results
      }

      if (!currentEvent?.id) {
        setError(t.noEvent);
        return;
      }

      // Check if params have changed
      const currentParams = {
        query: executedSearchQuery,
        eventId: currentEvent.id,
        radius: searchRadius,
        center: searchCircle?.center ?? null,
      };

      const lastParams = lastSearchParamsRef.current;
      if (
        lastParams &&
        lastParams.query === currentParams.query &&
        lastParams.eventId === currentParams.eventId &&
        lastParams.radius === currentParams.radius &&
        lastParams.center?.lat === currentParams.center?.lat &&
        lastParams.center?.lng === currentParams.center?.lng
      ) {
        return; // Skip - params haven't changed
      }

      try {
        setLoading(true);
        setError(null);

        // Phase 2: Execute search via backend API using the search circle center
        if (!searchCircle?.center) {
          setError(t.noCenter);
          setLoading(false);
          return;
        }

        const { organizerToken, participantToken } = useAuthStore.getState();
        const response = await venueClient.search(
          {
            center: searchCircle.center,
            searchRadius,
            ...venueSearchFilters(currentEvent.mapProvider ?? 'google', executedSearchQuery),
            eventId: currentEvent.id,
            mapProvider: currentEvent.mapProvider,
          },
          organizerToken || participantToken || undefined
        );
        const searchResults = response.venues;
        setVenues(searchResults);
        setSearchedVenues(searchResults); // Update store so map can show markers
        lastSearchParamsRef.current = currentParams;
      } catch (err) {
        console.error('Failed to search venues:', err);
        setError(err instanceof Error ? err.message : t.searchFailed);
      } finally {
        setLoading(false);
      }
    }

    searchVenues();
  }, [
    executedSearchQuery,
    currentEvent?.id,
    searchRadius,
    searchCircle,
    setSearchedVenues,
    searchedVenues.length,
    t,
  ]);

  const setVenueListScope = useUIStore((state) => state.setVenueListScope);
  useEffect(() => {
    setVenueListScope(showLikedOnly ? 'liked' : 'search');
  }, [showLikedOnly, setVenueListScope]);

  // Force liked mode when published, restore on unpublish
  useEffect(() => {
    if (isPublished) {
      if (!didForceRef.current) {
        // First time entering published: save user preferences
        prevShowLikedOnlyRef.current = showLikedOnly;
        prevIsLikedExpandedRef.current = isLikedExpanded;
        didForceRef.current = true;
      }

      // Force liked-only + expanded
      if (!showLikedOnly) setShowLikedOnly(true);
      if (!isLikedExpanded) setIsLikedExpanded(true);
      return;
    }

    // Exiting published: restore if we previously forced
    if (didForceRef.current) {
      setShowLikedOnly(prevShowLikedOnlyRef.current);
      setIsLikedExpanded(prevIsLikedExpandedRef.current);
      didForceRef.current = false;
    }
  }, [isPublished]); // Only depend on isPublished to avoid setState loops

  return (
    <div
      className={cn(
        'relative h-full flex flex-col transition-colors duration-300',
        showLikedOnly ? 'bg-coral-50/30' : 'bg-transparent'
      )}
    >
      {/* Sticky Header Section */}
      <div
        className={cn(
          'sticky top-0 z-10 pb-4 space-y-4',
          '-mx-4 md:-mx-5 lg:-mx-6 px-4 md:px-5 lg:px-6 -mt-4 md:-mt-5 lg:-mt-6 pt-4 md:pt-5 lg:pt-6',
          'transition-colors duration-300',
          showLikedOnly
            ? 'bg-coral-50/60 backdrop-blur-md border-b border-coral-200/50'
            : 'bg-white/95 backdrop-blur-md'
        )}
      >
        {/* Header - Title + Count + Search Query */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            {showLikedOnly ? t.likedTitle : t.title}
            {executedSearchQuery && !showLikedOnly && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                • &quot;{executedSearchQuery}&quot;
              </span>
            )}
          </h2>
          {(() => {
            const count = showLikedOnly ? Object.values(likedVenueData).length : venues.length;
            return (
              count > 0 && (
                <span
                  className={cn(
                    'text-sm font-medium',
                    showLikedOnly ? 'text-coral-700' : 'text-muted-foreground'
                  )}
                >
                  {showLikedOnly ? t.likedCount(count) : t.foundCount(count)}
                </span>
              )
            );
          })()}
        </div>

        {/* Travel Type Filter */}
        {!isPublished && version === 'classic' && <TravelTypeFilter />}

        {/* Search + Liked Filter */}
        <div className="flex items-center gap-2">
          {/* Two-phase search: Phase 1 shows autocomplete, Phase 2 populates venue list */}
          {/* Only show search bar for joined participants/organizers and when not published */}
          {hasJoined && !isPublished && (
            <div
              className="hidden md:block transition-all duration-300 ease-in-out"
              style={{ width: isLikedExpanded ? '60%' : '80%' }}
            >
              <SearchPillBar
                onSearchExecute={(query) => {
                  // Phase 2: Execute search and populate venue list
                  setExecutedSearchQuery(query);
                }}
                onPlaceSelect={handlePlaceSelect}
                onFocus={() => {
                  // Collapse liked section when search bar is focused
                  if (isLikedExpanded) {
                    setIsLikedExpanded(false);
                    setShowLikedOnly(false);
                  }
                }}
              />
            </div>
          )}
          {/* Liked Filter - full width when published, disabled toggle */}
          <div
            className="transition-all duration-300 ease-in-out"
            style={{
              width: isPublished ? '100%' : hasJoined ? (isLikedExpanded ? '40%' : '20%') : '100%',
            }}
          >
            <LikedFilterButton
              isExpanded={isPublished || isLikedExpanded}
              onToggle={() => {
                if (isPublished) return; // Prevent toggle when published
                const newExpanded = !isLikedExpanded;
                setIsLikedExpanded(newExpanded);
                setShowLikedOnly(newExpanded);
              }}
              disabled={isPublished}
            />
          </div>
        </div>
      </div>

      {/* Scrollable Content Section */}
      <div className="flex-1 overflow-y-auto space-y-4 pt-4 pb-2">
        {/* Loading State */}
        {loading && (
          <div className="py-8 text-center" role="status" aria-live="polite">
            <div
              className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-coral-500"
              aria-hidden="true"
            ></div>
            <p className="mt-2 text-sm text-muted-foreground">{t.searching}</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="p-4 rounded-lg bg-red-50 shadow-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Empty state - no search executed yet */}
        {!loading &&
          !error &&
          !executedSearchQuery &&
          !showLikedOnly &&
          hasJoined &&
          venues.length === 0 && (
            <div className="py-8 text-center">
              <p className="text-sm text-muted-foreground">{t.findPlaces}</p>
              <p className="text-xs text-muted-foreground mt-1">{t.findPlacesHint}</p>
            </div>
          )}

        {/* Empty state for non-participants */}
        {!loading && !error && !executedSearchQuery && !hasJoined && (
          <div className="py-8 text-center">
            <p className="text-sm text-gray-500">{t.joinToSearch}</p>
          </div>
        )}

        {/* Venue List - No results from search */}
        {!loading && !error && executedSearchQuery && venues.length === 0 && !showLikedOnly && (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">{t.noResults(executedSearchQuery)}</p>
            <p className="text-xs text-muted-foreground mt-1">{t.tryDifferent}</p>
          </div>
        )}

        {/* No liked venues */}
        {!loading && !error && showLikedOnly && savedVenues.length === 0 && (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">{isPublished ? t.noVotes : t.noLiked}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {isPublished ? t.publishedNoVotes : t.likeHint}
            </p>
          </div>
        )}

        {/* Venue List */}
        {!loading &&
          !error &&
          (() => {
            // The liked list comes from persistent storage, so it survives new searches
            const displayVenues = sidebarVenues({
              scope: showLikedOnly ? 'liked' : 'search',
              searched: venues,
              likedIds: savedVenues,
              venueById,
            });

            // No venues to display
            if (displayVenues.length === 0) {
              if (showLikedOnly) {
                return null; // Empty state handled above
              }
              if (!executedSearchQuery) {
                return null; // Empty state handled above
              }
              return null; // No results state handled above
            }

            const topId = topLikedVenueId(voteStatsByVenueId);
            const leading = displayVenues.find((venue) => venue.id === topId) ?? displayVenues[0];
            const offerPick = isOrganizerMode && !isPublished && version === 'v2';
            const ordered = offerPick
              ? [leading, ...displayVenues.filter((venue) => venue.id !== leading.id)]
              : displayVenues;
            return (
              <div className={listClassName}>
                {ordered.map((venue) => (
                  <div key={venue.id}>
                    <Card
                      venue={venue}
                      isPublishedVenue={venue.id === currentEvent?.publishedVenueId}
                    />
                    {offerPick && venue.id === leading.id && <PickAndSend venue={venue} />}
                  </div>
                ))}
              </div>
            );
          })()}
      </div>
    </div>
  );
}
