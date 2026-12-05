import type { Borough } from "../../lib/geo/nyc.js";
import type { Area } from "./area.js";

export interface Conditions {
  minReviews?: number;
  maxReviews?: number;
  minRating?: number;
  borough?: Borough;
}

interface QuestionBase {
  slug: string;
  prompt: string;
  placeNoun: string;
  /** A sourced fact shown once the player has answered. */
  funFact?: string;
}

/** The player names a Google place, judged on its facts. */
export interface PlaceQuestion extends QuestionBase {
  answerKind: "place";
  area: Area;
  googlePlaceType: string;
  conditions: Conditions;
}

/** The player names a country, judged against the question's own list with no Google call. */
export interface CountryQuestion extends QuestionBase {
  answerKind: "country";
  /** ISO 3166-1 alpha-2 codes, upper case, of every country that counts. */
  countries: readonly string[];
}

export type Question = PlaceQuestion | CountryQuestion;

export const NYC_BANK = [
  {
    slug: "steakhouses",
    prompt: "Name an NYC steakhouse with at least 1,000 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "steakhouse",
    googlePlaceType: "steak_house",
    conditions: { minReviews: 1000 },
  },
  {
    slug: "brooklyn-pizza",
    prompt: "Name a Brooklyn pizza place rated 4.5 or higher.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "pizza place",
    googlePlaceType: "pizza_restaurant",
    conditions: { borough: "Brooklyn", minRating: 4.5 },
  },
  {
    slug: "hidden-coffee",
    prompt: "Name an NYC coffee shop with 300 or fewer Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "coffee shop",
    googlePlaceType: "coffee_shop",
    conditions: { maxReviews: 300 },
  },
  {
    slug: "queens-crowd-pleasers",
    prompt: "Name a Queens restaurant with at least 1,000 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "restaurant",
    googlePlaceType: "restaurant",
    conditions: { borough: "Queens", minReviews: 1000 },
  },
  {
    slug: "museums",
    prompt: "Name an NYC museum with at least 1,000 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "museum",
    googlePlaceType: "museum",
    conditions: { minReviews: 1000 },
  },
  {
    slug: "bagels",
    prompt: "Name an NYC bagel shop with at least 300 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "bagel shop",
    googlePlaceType: "bagel_shop",
    conditions: { minReviews: 300 },
  },
  {
    slug: "ramen",
    prompt: "Name an NYC ramen spot with at least 500 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "ramen restaurant",
    googlePlaceType: "ramen_restaurant",
    conditions: { minReviews: 500 },
  },
  {
    slug: "sushi",
    prompt: "Name an NYC sushi restaurant with at least 500 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "sushi restaurant",
    googlePlaceType: "sushi_restaurant",
    conditions: { minReviews: 500 },
  },
  {
    slug: "bronx-italian",
    prompt: "Name an Italian restaurant in the Bronx.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "Italian restaurant",
    googlePlaceType: "italian_restaurant",
    conditions: { borough: "Bronx" },
  },
  {
    slug: "top-bakeries",
    prompt: "Name an NYC bakery rated 4.6 or higher.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "bakery",
    googlePlaceType: "bakery",
    conditions: { minRating: 4.6 },
  },
  {
    slug: "big-bars",
    prompt: "Name an NYC bar with at least 1,000 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "bar",
    googlePlaceType: "bar",
    conditions: { minReviews: 1000 },
  },
  {
    slug: "dumplings",
    prompt: "Name an NYC dumpling spot with at least 200 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "dumpling restaurant",
    googlePlaceType: "dumpling_restaurant",
    conditions: { minReviews: 200 },
  },
  {
    slug: "manhattan-wine-bars",
    prompt: "Name a wine bar in Manhattan.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "wine bar",
    googlePlaceType: "wine_bar",
    conditions: { borough: "Manhattan" },
  },
  {
    slug: "tacos",
    prompt: "Name an NYC Mexican restaurant rated 4.5 or higher.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "Mexican restaurant",
    googlePlaceType: "mexican_restaurant",
    conditions: { minRating: 4.5 },
  },
  {
    slug: "staten-island-pizza",
    prompt: "Name a pizza place on Staten Island.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "pizza place",
    googlePlaceType: "pizza_restaurant",
    conditions: { borough: "Staten Island" },
  },
  {
    slug: "korean",
    prompt: "Name an NYC Korean restaurant with at least 1,000 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "Korean restaurant",
    googlePlaceType: "korean_restaurant",
    conditions: { minReviews: 1000 },
  },
  {
    slug: "bookstores",
    prompt: "Name an NYC bookstore with at least 500 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "bookstore",
    googlePlaceType: "book_store",
    conditions: { minReviews: 500 },
  },
  {
    slug: "brooklyn-coffee",
    prompt: "Name a Brooklyn coffee shop rated 4.6 or higher.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "coffee shop",
    googlePlaceType: "coffee_shop",
    conditions: { borough: "Brooklyn", minRating: 4.6 },
  },
  {
    slug: "small-steakhouses",
    prompt: "Name an NYC steakhouse with 500 or fewer Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "steakhouse",
    googlePlaceType: "steak_house",
    conditions: { maxReviews: 500 },
  },
  {
    slug: "thai",
    prompt: "Name an NYC Thai restaurant with at least 500 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "Thai restaurant",
    googlePlaceType: "thai_restaurant",
    conditions: { minReviews: 500 },
  },
  {
    slug: "queens-chinese",
    prompt: "Name a Chinese restaurant in Queens.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "Chinese restaurant",
    googlePlaceType: "chinese_restaurant",
    conditions: { borough: "Queens" },
  },
  {
    slug: "small-galleries",
    prompt: "Name an NYC art gallery with 200 or fewer Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "art gallery",
    googlePlaceType: "art_gallery",
    conditions: { maxReviews: 200 },
  },
  {
    slug: "cocktail-bars",
    prompt: "Name an NYC cocktail bar rated 4.6 or higher.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "cocktail bar",
    googlePlaceType: "cocktail_bar",
    conditions: { minRating: 4.6 },
  },
  {
    slug: "brooklyn-bagels",
    prompt: "Name a bagel shop in Brooklyn.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "bagel shop",
    googlePlaceType: "bagel_shop",
    conditions: { borough: "Brooklyn" },
  },
  {
    slug: "parks",
    prompt: "Name an NYC park with at least 2,000 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "park",
    googlePlaceType: "park",
    conditions: { minReviews: 2000 },
  },
  {
    slug: "indian",
    prompt: "Name an NYC Indian restaurant with at least 1,000 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "Indian restaurant",
    googlePlaceType: "indian_restaurant",
    conditions: { minReviews: 1000 },
  },
  {
    slug: "famous-pizza",
    prompt: "Name an NYC pizza place with at least 3,000 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "pizza place",
    googlePlaceType: "pizza_restaurant",
    conditions: { minReviews: 3000 },
  },
  {
    slug: "ice-cream",
    prompt: "Name an NYC ice cream shop rated 4.7 or higher.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "ice cream shop",
    googlePlaceType: "ice_cream_shop",
    conditions: { minRating: 4.7 },
  },
  {
    slug: "delis",
    prompt: "Name an NYC deli with at least 1,000 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "deli",
    googlePlaceType: "deli",
    conditions: { minReviews: 1000 },
  },
  {
    slug: "hidden-ramen",
    prompt: "Name an NYC ramen spot with 300 or fewer Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "ramen restaurant",
    googlePlaceType: "ramen_restaurant",
    conditions: { maxReviews: 300 },
  },
  {
    slug: "brooklyn-bars",
    prompt: "Name a Brooklyn bar rated 4.5 or higher.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "bar",
    googlePlaceType: "bar",
    conditions: { borough: "Brooklyn", minRating: 4.5 },
  },
  {
    slug: "vietnamese",
    prompt: "Name an NYC Vietnamese restaurant with at least 300 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "Vietnamese restaurant",
    googlePlaceType: "vietnamese_restaurant",
    conditions: { minReviews: 300 },
  },
  {
    slug: "dim-sum",
    prompt: "Name an NYC dim sum restaurant with at least 500 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "dim sum restaurant",
    googlePlaceType: "dim_sum_restaurant",
    conditions: { minReviews: 500 },
  },
  {
    slug: "manhattan-seafood",
    prompt: "Name a Manhattan seafood restaurant with at least 1,000 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "seafood restaurant",
    googlePlaceType: "seafood_restaurant",
    conditions: { borough: "Manhattan", minReviews: 1000 },
  },
  {
    slug: "donuts",
    prompt: "Name an NYC donut shop with at least 500 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "donut shop",
    googlePlaceType: "donut_shop",
    conditions: { minReviews: 500 },
  },
  {
    slug: "theaters",
    prompt: "Name an NYC theater with at least 1,000 Google reviews.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "theater",
    googlePlaceType: "performing_arts_theater",
    conditions: { minReviews: 1000 },
  },
  {
    slug: "brooklyn-bbq",
    prompt: "Name a barbecue restaurant in Brooklyn.",
    answerKind: "place",
    area: { kind: "nyc" },
    placeNoun: "barbecue restaurant",
    googlePlaceType: "barbecue_restaurant",
    conditions: { borough: "Brooklyn" },
  },
] as const satisfies readonly Question[];

export type QuestionSlug = (typeof NYC_BANK)[number]["slug"];

export const QUESTIONS = Object.fromEntries(
  NYC_BANK.map((question) => [question.slug, question])
) as Record<QuestionSlug, Question>;
