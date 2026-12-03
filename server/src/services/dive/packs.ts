import type { QuestionSlug } from "./questions.js";

export interface Pack {
  slug: string;
  title: string;
  blurb: string;
  questions: readonly QuestionSlug[];
}

export const PACKS: readonly Pack[] = [
  {
    slug: "coffee-crawl",
    title: "Coffee Crawl",
    blurb:
      "Six questions about NYC coffee, bagels and sweets, from hidden cafes to famous bakeries.",
    questions: [
      "hidden-coffee",
      "brooklyn-coffee",
      "bagels",
      "top-bakeries",
      "donuts",
      "ice-cream",
    ],
  },
  {
    slug: "brooklyn-eats",
    title: "Brooklyn Eats",
    blurb:
      "Five questions about where Brooklyn eats and drinks: pizza, coffee, bagels, bars and barbecue.",
    questions: [
      "brooklyn-pizza",
      "brooklyn-coffee",
      "brooklyn-bagels",
      "brooklyn-bars",
      "brooklyn-bbq",
    ],
  },
  {
    slug: "beyond-manhattan",
    title: "Beyond Manhattan",
    blurb: "Five questions that send you to Queens, the Bronx, Staten Island and Brooklyn.",
    questions: [
      "queens-crowd-pleasers",
      "bronx-italian",
      "staten-island-pizza",
      "queens-chinese",
      "brooklyn-bbq",
    ],
  },
  {
    slug: "night-out",
    title: "Night Out",
    blurb:
      "Six questions for an NYC night out: steakhouses, wine bars, cocktail bars and theaters.",
    questions: [
      "steakhouses",
      "manhattan-wine-bars",
      "cocktail-bars",
      "big-bars",
      "brooklyn-bars",
      "theaters",
    ],
  },
  {
    slug: "museums",
    title: "Museums and More",
    blurb: "Five questions about NYC culture: museums, galleries, bookstores, theaters and parks.",
    questions: ["museums", "small-galleries", "bookstores", "theaters", "parks"],
  },
];

export function packBySlug(slug: string): Pack | null {
  return PACKS.find((pack) => pack.slug === slug) ?? null;
}
