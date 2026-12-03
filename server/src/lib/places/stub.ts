import { PlaceNotFoundError } from "./errors.js";
import type { PlaceDetails, PlaceFacts } from "./types.js";

const STEAK = ["steak_house", "restaurant", "food", "point_of_interest", "establishment"];

const STUB_PLACES: readonly PlaceFacts[] = [
  {
    placeId: "stub_peter_luger_steak_house",
    name: "Peter Luger Steak House",
    types: STEAK,
    reviewCount: 9120,
    location: { lat: 40.70996, lng: -73.96236 },
    address: "178 Broadway, Brooklyn, NY 11211, USA",
  },
  {
    placeId: "stub_keens_steakhouse_midtown",
    name: "Keens Steakhouse",
    types: STEAK,
    reviewCount: 6050,
    location: { lat: 40.75082, lng: -73.98777 },
    address: "72 W 36th St, New York, NY 10018, USA",
  },
  {
    placeId: "stub_old_homestead_steakhouse",
    name: "Old Homestead Steakhouse",
    types: STEAK,
    reviewCount: 2140,
    location: { lat: 40.74131, lng: -74.00468 },
    address: "56 9th Ave, New York, NY 10011, USA",
  },
  {
    placeId: "stub_ridgewood_chop_house_queens",
    name: "Ridgewood Chop House",
    types: STEAK,
    reviewCount: 64,
    location: { lat: 40.70436, lng: -73.90512 },
    address: "60-12 Myrtle Ave, Ridgewood, NY 11385, USA",
  },
  {
    placeId: "stub_joes_pizza_carmine_street",
    name: "Joe's Pizza",
    types: ["pizza_restaurant", "restaurant", "food", "point_of_interest", "establishment"],
    reviewCount: 15800,
    location: { lat: 40.73055, lng: -74.00217 },
    address: "7 Carmine St, New York, NY 10014, USA",
  },
  {
    placeId: "stub_hoboken_chop_house_nj",
    name: "Hoboken Chop House",
    types: STEAK,
    reviewCount: 1830,
    location: { lat: 40.7439, lng: -74.0291 },
    address: "300 Washington St, Hoboken, NJ 07030, USA",
  },
];

export function stubFacts(placeId: string): PlaceFacts {
  const place = STUB_PLACES.find((candidate) => candidate.placeId === placeId);
  if (!place) throw new PlaceNotFoundError(placeId);
  return place;
}

export function stubDetails(placeId: string): PlaceDetails {
  const { name, types, reviewCount, location, address } = stubFacts(placeId);
  return {
    placeId,
    name,
    address,
    location,
    types,
    rating: 4.5,
    userRatingsTotal: reviewCount,
    priceLevel: 3,
    openNow: null,
    photoReference: null,
    formattedPhoneNumber: null,
    website: null,
    openingHours: null,
  };
}
