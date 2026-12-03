import { boroughOf } from "../geo/nyc.js";
import { PlaceNotFoundError } from "./errors.js";
import type { PlaceDetails, PlaceFacts } from "./types.js";

const PLACE = ["point_of_interest", "establishment"];
const RESTAURANT = ["restaurant", "food", ...PLACE];
const STEAK = ["steak_house", ...RESTAURANT];
const PIZZA = ["pizza_restaurant", ...RESTAURANT];
const COFFEE = ["coffee_shop", "cafe", "food", ...PLACE];

const STUB_PLACES: readonly Omit<PlaceFacts, "borough">[] = [
  {
    placeId: "stub_peter_luger_steak_house",
    name: "Peter Luger Steak House",
    types: STEAK,
    reviewCount: 9120,
    rating: 4.4,
    location: { lat: 40.70996, lng: -73.96236 },
    address: "178 Broadway, Brooklyn, NY 11211, USA",
  },
  {
    placeId: "stub_keens_steakhouse_midtown",
    name: "Keens Steakhouse",
    types: STEAK,
    reviewCount: 6050,
    rating: 4.6,
    location: { lat: 40.75082, lng: -73.98777 },
    address: "72 W 36th St, New York, NY 10018, USA",
  },
  {
    placeId: "stub_old_homestead_steakhouse",
    name: "Old Homestead Steakhouse",
    types: STEAK,
    reviewCount: 2140,
    rating: 4.4,
    location: { lat: 40.74131, lng: -74.00468 },
    address: "56 9th Ave, New York, NY 10011, USA",
  },
  {
    placeId: "stub_ridgewood_chop_house_queens",
    name: "Ridgewood Chop House",
    types: STEAK,
    reviewCount: 64,
    rating: 4.7,
    location: { lat: 40.70436, lng: -73.90512 },
    address: "60-12 Myrtle Ave, Ridgewood, NY 11385, USA",
  },
  {
    placeId: "stub_joes_pizza_carmine_street",
    name: "Joe's Pizza",
    types: PIZZA,
    reviewCount: 15800,
    rating: 4.6,
    location: { lat: 40.73055, lng: -74.00217 },
    address: "7 Carmine St, New York, NY 10014, USA",
  },
  {
    placeId: "stub_di_fara_pizza_midwood",
    name: "Di Fara Pizza",
    types: PIZZA,
    reviewCount: 5230,
    rating: 4.5,
    location: { lat: 40.62505, lng: -73.96149 },
    address: "1424 Avenue J, Brooklyn, NY 11230, USA",
  },
  {
    placeId: "stub_grimaldis_pizzeria_dumbo",
    name: "Grimaldi's Pizzeria",
    types: PIZZA,
    reviewCount: 11900,
    rating: 4.3,
    location: { lat: 40.70268, lng: -73.99335 },
    address: "1 Front St, Brooklyn, NY 11201, USA",
  },
  {
    placeId: "stub_denninos_pizzeria_staten_island",
    name: "Denino's Pizzeria",
    types: PIZZA,
    reviewCount: 2610,
    rating: 4.5,
    location: { lat: 40.63125, lng: -74.11603 },
    address: "524 Port Richmond Ave, Staten Island, NY 10302, USA",
  },
  {
    placeId: "stub_zero_otto_nove_bronx",
    name: "Zero Otto Nove",
    types: ["pizza_restaurant", "italian_restaurant", ...RESTAURANT],
    reviewCount: 1930,
    rating: 4.5,
    location: { lat: 40.85477, lng: -73.88882 },
    address: "2357 Arthur Ave, Bronx, NY 10458, USA",
  },
  {
    placeId: "stub_joes_shanghai_flushing",
    name: "Joe's Shanghai",
    types: ["chinese_restaurant", ...RESTAURANT],
    reviewCount: 3110,
    rating: 4.2,
    location: { lat: 40.75906, lng: -73.83031 },
    address: "136-21 37th Ave, Flushing, NY 11354, USA",
  },
  {
    placeId: "stub_ippudo_east_village",
    name: "Ippudo NY",
    types: ["ramen_restaurant", "japanese_restaurant", ...RESTAURANT],
    reviewCount: 5480,
    rating: 4.5,
    location: { lat: 40.73094, lng: -73.99036 },
    address: "65 4th Ave, New York, NY 10003, USA",
  },
  {
    placeId: "stub_ess_a_bagel_midtown",
    name: "Ess-a-Bagel",
    types: ["bagel_shop", "bakery", "food", "store", ...PLACE],
    reviewCount: 6020,
    rating: 4.4,
    location: { lat: 40.75366, lng: -73.97164 },
    address: "831 3rd Ave, New York, NY 10022, USA",
  },
  {
    placeId: "stub_devocion_williamsburg",
    name: "Devoción",
    types: COFFEE,
    reviewCount: 2410,
    rating: 4.6,
    location: { lat: 40.71607, lng: -73.96456 },
    address: "69 Grand St, Brooklyn, NY 11249, USA",
  },
  {
    placeId: "stub_little_canal_coffee_queens",
    name: "Little Canal Coffee",
    types: COFFEE,
    reviewCount: 184,
    rating: 4.8,
    location: { lat: 40.74433, lng: -73.95395 },
    address: "10-34 47th Rd, Long Island City, NY 11101, USA",
  },
  {
    placeId: "stub_moma_midtown",
    name: "The Museum of Modern Art",
    types: ["museum", "tourist_attraction", ...PLACE],
    reviewCount: 42100,
    rating: 4.6,
    location: { lat: 40.76143, lng: -73.97762 },
    address: "11 W 53rd St, New York, NY 10019, USA",
  },
  {
    placeId: "stub_hoboken_chop_house_nj",
    name: "Hoboken Chop House",
    types: STEAK,
    reviewCount: 1830,
    rating: 4.3,
    location: { lat: 40.7439, lng: -74.0291 },
    address: "300 Washington St, Hoboken, NJ 07030, USA",
  },
];

export function stubFacts(placeId: string): PlaceFacts {
  const place = STUB_PLACES.find((candidate) => candidate.placeId === placeId);
  if (!place) throw new PlaceNotFoundError(placeId);
  return { ...place, borough: boroughOf(place.address) };
}

export function stubDetails(placeId: string): PlaceDetails {
  const { name, types, reviewCount, rating, location, address } = stubFacts(placeId);
  return {
    placeId,
    name,
    address,
    location,
    types,
    rating,
    userRatingsTotal: reviewCount,
    priceLevel: 3,
    openNow: null,
    photoReference: null,
    formattedPhoneNumber: null,
    website: null,
    openingHours: null,
  };
}
