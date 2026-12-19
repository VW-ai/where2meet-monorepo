/** Each key's grandfathered names: a post's slug or an image's file_name. */
export type NamesByKey = Readonly<Record<string, readonly string[]>>;

export interface Grandfathered {
  /** Posts that share a city and an occasion, by `<city>/<occasion>`. */
  occasions: NamesByKey;
  /** Posts past the limit for one place, by place_id. */
  places: NamesByKey;
  /** Images that share one Commons photo, by source_url. */
  photos: NamesByKey;
}

/**
 * The files that were past a sharing limit on main when the limits came in, on 2026-11-17.
 * They keep their share, and no other file may join one. A list only ever shrinks.
 */
export const GRANDFATHERED: Grandfathered = {
  occasions: {
    'boston/date-night': ['date-spot-ideas-boston', 'first-date-spot-back-bay'],
    'boston/group-dinner': ['restaurant-big-group-boston', 'where-to-have-group-dinner-back-bay'],
    'boston/holiday-party': ['holiday-party-venue-boston', 'office-holiday-party-venue-back-bay'],
    'boston/pickup-basketball': [
      'basketball-courts-near-me-boston',
      'indoor-basketball-courts-near-me-free-back-bay',
    ],
    'boston/study-session': ['group-study-spots-back-bay', 'study-group-meeting-place-boston'],
    'boston/weekend-hangout': [
      'things-to-do-with-friends-back-bay',
      'where-to-hang-out-with-friends-boston',
    ],
    'new-york/date-night': ['date-night-bars-manhattan', 'how-to-pick-a-date-spot'],
    'new-york/pickup-basketball': [
      'basketball-courts-near-me-free-indoor-nyc',
      'pickup-basketball-new-york',
    ],
    'new-york/team-meeting': [
      'how-to-choose-a-team-meeting-location',
      'team-meeting-location-manhattan',
    ],
  },
  places: {
    ChIJ2X25uw9644kRGG8gByNprGU: [
      'first-date-spot-back-bay',
      'indoor-basketball-courts-near-me-free-back-bay',
      'office-holiday-party-venue-back-bay',
      'things-to-do-with-friends-back-bay',
      'watch-party-bar-back-bay',
      'where-to-host-networking-event-back-bay',
    ],
    ChIJjTd23X9644kRRcFC4A99DOc: [
      'board-game-bar-boston',
      'date-spot-ideas-boston',
      'holiday-party-venue-boston',
      'where-to-hang-out-with-friends-boston',
      'where-to-hold-class-reunion-boston',
      'where-to-meet-team-meeting-boston',
    ],
  },
  photos: {
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/78/Herald_Square_wts.jpg/1280px-Herald_Square_wts.jpg':
      ['herald-square-clock-west-35th-street.jpg', 'herald-square-plaza-clock-midtown.jpg'],
  },
};
