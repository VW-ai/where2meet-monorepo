/**
 * The public MCP endpoint, driven by the real MCP client over HTTP.
 * Google geocoding and Places are mocked; Redis counts the daily budget.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

vi.mock("../src/lib/places/index.js", async () => {
  const actual = await vi.importActual("../src/lib/places/index.js");
  return { ...actual, textSearchPlaces: vi.fn(), searchNearbyPlaces: vi.fn() };
});

vi.mock("../src/lib/maps.js", async () => {
  const actual = await vi.importActual("../src/lib/maps.js");
  const points: Record<string, { lat: number; lng: number }> = {
    West: { lat: 40.75, lng: -74.0 },
    East: { lat: 40.75, lng: -73.9 },
  };
  return {
    ...actual,
    geocode: vi.fn((address: string) => {
      const point = points[address];
      if (!point) {
        return Promise.reject(new actual.AddressNotFoundError());
      }
      return Promise.resolve({ ...point, formattedAddress: `${address} St` });
    }),
  };
});

import { buildServer } from "../src/server.js";
import { config } from "../src/lib/config.js";
import { redis } from "../src/lib/redis.js";
import { textSearchPlaces, type PlaceResult } from "../src/lib/places/index.js";

function place(placeId: string, lng: number): PlaceResult {
  return {
    placeId,
    name: placeId,
    address: `${placeId} address`,
    location: { lat: 40.75, lng },
    types: ["cafe"],
    rating: 4.5,
    userRatingsTotal: 10,
    priceLevel: null,
    openNow: null,
    photoReference: null,
  };
}

let server: FastifyInstance;
let url: URL;

async function connect(): Promise<Client> {
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(url));
  return client;
}

const twoFriends = {
  origins: [
    { name: "Ana", address: "West" },
    { name: "Bo", address: "East" },
  ],
  what: "coffee",
};

beforeAll(async () => {
  server = await buildServer();
  const address = await server.listen({ port: 0, host: "127.0.0.1" });
  url = new URL("/mcp", address);
});

afterAll(async () => {
  await server.close();
});

beforeEach(async () => {
  vi.mocked(textSearchPlaces).mockReset();
  for (const key of await redis.keys("mcp:budget:*")) {
    await redis.del(key);
  }
});

describe("MCP endpoint", () => {
  it("lists find_meeting_spot as a read-only tool", async () => {
    const client = await connect();
    const { tools } = await client.listTools();
    const tool = tools.find((t) => t.name === "find_meeting_spot");
    expect(tool?.annotations?.readOnlyHint).toBe(true);
    await client.close();
  });

  it("ranks the venue between the friends above one next to only one of them", async () => {
    vi.mocked(textSearchPlaces).mockResolvedValue([
      place("next-to-ana", -73.999),
      place("in-the-middle", -73.95),
    ]);
    const client = await connect();
    const result = await client.callTool({ name: "find_meeting_spot", arguments: twoFriends });
    const spot = result.structuredContent as {
      venues: { name: string; distancesKm: { name: string; km: number }[] }[];
    };
    expect(result.isError).toBeFalsy();
    expect(spot.venues.map((v) => v.name)).toEqual(["in-the-middle", "next-to-ana"]);
    expect(spot.venues[0]?.distancesKm.map((d) => d.name)).toEqual(["Ana", "Bo"]);
    await client.close();
  });

  it("stops calling Google once the daily budget is spent", async () => {
    vi.mocked(textSearchPlaces).mockResolvedValue([place("cafe", -73.95)]);
    const client = await connect();
    for (let i = 0; i < config.MCP_DAILY_SEARCH_BUDGET; i++) {
      await redis.incr(`mcp:budget:search:${new Date().toISOString().slice(0, 10)}`);
    }
    const result = await client.callTool({ name: "find_meeting_spot", arguments: twoFriends });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain("daily limit");
    expect(textSearchPlaces).not.toHaveBeenCalled();
    await client.close();
  });

  it("names the address it could not find", async () => {
    const client = await connect();
    const result = await client.callTool({
      name: "find_meeting_spot",
      arguments: {
        ...twoFriends,
        origins: [twoFriends.origins[0], { name: "Cy", address: "Atlantis" }],
      },
    });
    expect(result.isError).toBe(true);
    expect(result.content).toEqual([
      { type: "text", text: 'Could not find the address "Atlantis" for Cy.' },
    ]);
    await client.close();
  });

  it("answers GET with 405 since there are no sessions", async () => {
    const response = await server.inject({ method: "GET", url: "/mcp" });
    expect(response.statusCode).toBe(405);
  });
});
