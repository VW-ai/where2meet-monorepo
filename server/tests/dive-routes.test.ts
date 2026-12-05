/**
 * The answer and progress responses carry where an answer is, so the globe can pin it there.
 */

import { randomUUID } from "node:crypto";
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { stubFacts } from "../src/lib/places/stub.js";
import { dailyDive, newYorkDate } from "../src/services/dive/rounds.js";
import { WORLD_WALK } from "../src/services/dive/walks.js";

vi.mock("../src/lib/places/facts.js", () => ({
  getPlaceFacts: (placeId: string) => Promise.resolve(stubFacts(placeId)),
}));

const { buildServer } = await import("../src/server.js");

interface Answer {
  answer: { location: { lat: number; lng: number } | null } | null;
}

describe("dive answer locations", () => {
  let server: FastifyInstance;
  const playerId = randomUUID();
  const rounds = dailyDive(WORLD_WALK, newYorkDate(new Date())).rounds;

  beforeAll(async () => {
    server = await buildServer();
  });

  afterAll(async () => {
    await server.db.diveAnswer.deleteMany({ where: { playerId } });
    await server.close();
  });

  const answer = async (body: Record<string, string>) => {
    const response = await server.inject({
      method: "POST",
      url: "/api/dive/answers",
      payload: { playerId, ...body },
    });
    expect(response.statusCode).toBe(201);
    return (response.json() as Answer).answer?.location;
  };

  // Bug: with no coordinates the globe walked a fixed bearing and put Railay Beach in the Atlantic.
  it("returns the place's own coordinates, and a country's centroid", async () => {
    // Only today's rounds take answers; about 1 day in 30 lacks one of the two kinds.
    const placeRound = rounds.find((round) => round.question.answerKind === "place");
    const countryRound = rounds.find((round) => round.question.answerKind === "country");

    if (placeRound) {
      const railay = await answer({ roundId: placeRound.id, placeId: "stub_railay_beach_krabi" });
      expect(railay).toEqual({ lat: 8.01159, lng: 98.83753 });
    }
    if (countryRound) {
      const france = await answer({ roundId: countryRound.id, countryCode: "FR" });
      expect(france?.lat).toBeCloseTo(46.2, 0);
      expect(france?.lng).toBeCloseTo(2.2, 0);
    }
    expect(placeRound ?? countryRound).toBeDefined();
  });
});
