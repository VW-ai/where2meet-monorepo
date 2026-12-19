/**
 * Unit tests for DirectionsService.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import fc from "fast-check";
import type { PrismaClient } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import type { ParticipantLocation, TravelMode } from "../../src/lib/directions/index.js";

const calculateBatchRoutes = vi.fn();

vi.mock("../../src/lib/providers/index.js", () => ({
  providerFor: () => ({ displayName: "Google Maps", calculateBatchRoutes }),
  providerForVenueId: () => ({ displayName: "Google Maps" }),
}));

import { DirectionsService } from "../../src/services/directions.js";

const EVENT_ID = "evt_1702000000000_abcdefghijklmnop";
const VENUE_ID = "ChIJN1t_tDeuEmsRUsoyG83frY4";
const TRAVEL_MODES: TravelMode[] = ["driving", "walking", "transit", "bicycling"];

const participantArb = fc.record({
  isOrganizer: fc.boolean(),
  travelMode: fc.constantFrom(...TRAVEL_MODES),
  location: fc.option(
    fc.record({
      lat: fc.double({ min: 40.5, max: 40.9, noNaN: true }),
      lng: fc.double({ min: -74.2, max: -73.7, noNaN: true }),
    }),
    { nil: null }
  ),
});

describe("DirectionsService", () => {
  let findEvent: ReturnType<typeof vi.fn>;
  let service: DirectionsService;

  beforeEach(() => {
    calculateBatchRoutes.mockReset();
    calculateBatchRoutes.mockImplementation((locations: ParticipantLocation[]) =>
      Promise.resolve(
        locations.map((l) => ({
          participantId: l.id,
          distance: { value: 1000, text: "0.6 mi" },
          duration: { value: 600, text: "10 mins" },
          polyline: "encoded",
        }))
      )
    );
    findEvent = vi.fn();
    const db = {
      event: { findUnique: findEvent },
      venue: {
        findUnique: vi.fn().mockResolvedValue({
          id: VENUE_ID,
          lat: new Decimal(40.7128),
          lng: new Decimal(-74.006),
        }),
      },
    } as unknown as PrismaClient;
    service = new DirectionsService(db);
  });

  describe("getDirections", () => {
    it("65c5967: one route per participant, organizer and unlocated people included", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(participantArb, { maxLength: 8 }),
          fc.option(fc.constantFrom(...TRAVEL_MODES), { nil: undefined }),
          async (people, override) => {
            calculateBatchRoutes.mockClear();
            const participants = people.map((p, i) => ({
              id: `participant-${String(i)}`,
              isOrganizer: p.isOrganizer,
              travelMode: p.travelMode,
              lat: p.location ? new Decimal(p.location.lat) : null,
              lng: p.location ? new Decimal(p.location.lng) : null,
            }));
            findEvent.mockResolvedValue({ id: EVENT_ID, mapProvider: "google", participants });

            const routes = await service.getDirections(EVENT_ID, VENUE_ID, override);

            expect(routes.map((r) => r.participantId).sort()).toEqual(
              participants.map((p) => p.id).sort()
            );
            for (const route of routes) {
              const located = participants.find((p) => p.id === route.participantId)!.lat !== null;
              expect(route.distance === null).toBe(!located);
              expect(route.duration === null).toBe(!located);
              expect(route.polyline === null).toBe(!located);
            }

            const routedIds = calculateBatchRoutes.mock.calls.flatMap(
              ([locations]: [ParticipantLocation[]]) => locations.map((l) => l.id)
            );
            expect(routedIds.sort()).toEqual(
              participants
                .filter((p) => p.lat !== null)
                .map((p) => p.id)
                .sort()
            );
          }
        )
      );
    });
  });
});
