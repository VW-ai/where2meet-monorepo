/**
 * Integration tests for Participant endpoints.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { buildServer } from "../src/server.js";
import type { FastifyInstance } from "fastify";

// Mock the geocode function
vi.mock("../src/lib/maps.js", () => ({
  geocode: vi.fn().mockResolvedValue({
    lat: 40.7128,
    lng: -74.006,
    formattedAddress: "123 Main Street, New York, NY 10001",
  }),
  AddressNotFoundError: class AddressNotFoundError extends Error {
    constructor() {
      super("Address not found");
      this.name = "AddressNotFoundError";
    }
  },
  GeocodingApiError: class GeocodingApiError extends Error {
    constructor(
      message: string,
      public readonly status: string
    ) {
      super(message);
      this.name = "GeocodingApiError";
    }
  },
}));

import { geocode, AddressNotFoundError } from "../src/lib/maps.js";
import { prisma } from "../src/lib/prisma.js";

const mockGeocode = vi.mocked(geocode);

describe("Participant Endpoints", () => {
  let server: FastifyInstance;
  let testEventId: string;
  let testParticipantToken: string;

  beforeAll(async () => {
    server = await buildServer();
  });

  afterAll(async () => {
    await server.close();
  });

  beforeEach(async () => {
    vi.clearAllMocks();

    // Reset geocode mock to default behavior
    mockGeocode.mockResolvedValue({
      lat: 40.7128,
      lng: -74.006,
      formattedAddress: "123 Main Street, New York, NY 10001",
    });

    // Create a fresh event for each test
    const response = await server.inject({
      method: "POST",
      url: "/api/events",
      payload: {
        title: "Test Event for Participants",
      },
    });

    const body = response.json();
    testEventId = body.id;
    testParticipantToken = body.participantToken;
  });

  describe("POST /api/events/:id/participants", () => {
    it("should add a participant with valid data", async () => {
      const response = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: {
          authorization: `Bearer ${testParticipantToken}`,
        },
        payload: {
          name: "Alice",
          address: "123 Main St, New York, NY",
        },
      });

      expect(response.statusCode).toBe(201);
      const body = response.json();
      expect(body).toHaveProperty("id");
      expect(body).toHaveProperty("name", "Alice");
      expect(body).toHaveProperty("address", "123 Main St, New York, NY");
      expect(body).toHaveProperty("location");
      expect(body.location).toHaveProperty("lat", 40.7128);
      expect(body.location).toHaveProperty("lng", -74.006);
      // Note: organizer participant gets "coral", so first added participant gets "teal"
      expect(body).toHaveProperty("color", "teal");
      expect(body).toHaveProperty("fuzzyLocation", false);
    });

    it("should assign different colors to people who join at the same moment (#240)", async () => {
      const responses = await Promise.all(
        ["Ana", "Ben", "Cy", "Dee", "Eli"].map((name) =>
          server.inject({
            method: "POST",
            url: `/api/events/${testEventId}/participants`,
            payload: { name, address: "1 Main St" },
          })
        )
      );

      const colors = responses.map((r) => r.json<{ color: string }>().color);
      expect(new Set(colors).size).toBe(colors.length);
    });

    it("should assign different colors to multiple participants", async () => {
      // Add first participant
      const response1 = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: { name: "Alice", address: "123 Main St" },
      });

      // Add second participant
      const response2 = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: { name: "Bob", address: "456 Oak Ave" },
      });

      expect(response1.statusCode).toBe(201);
      expect(response2.statusCode).toBe(201);

      const body1 = response1.json();
      const body2 = response2.json();

      // Note: organizer participant gets "coral", so colors shift by 1
      expect(body1.color).toBe("teal");
      expect(body2.color).toBe("gold");
    });

    it("should allow self-registration without auth and return participantToken", async () => {
      const response = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        payload: {
          name: "Alice",
          address: "123 Main St",
        },
      });

      expect(response.statusCode).toBe(201);
      const body = response.json();
      expect(body.name).toBe("Alice");
      // Self-registration returns participantToken for self-management
      expect(body).toHaveProperty("participantToken");
      expect(body.participantToken).toMatch(/^pt_[a-f0-9]{64}$/);
    });

    it("should return 403 with invalid token", async () => {
      const response = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: {
          authorization: "Bearer invalid-token",
        },
        payload: {
          name: "Alice",
          address: "123 Main St",
        },
      });

      expect(response.statusCode).toBe(403);
      const body = response.json();
      expect(body.error.code).toBe("FORBIDDEN");
    });

    it("should return 400 for missing name", async () => {
      const response = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: {
          address: "123 Main St",
        },
      });

      expect(response.statusCode).toBe(400);
      const body = response.json();
      expect(body.error.code).toBe("VALIDATION_ERROR");
    });

    it("should return 400 for missing address", async () => {
      const response = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: {
          name: "Alice",
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it("should return 400 for address not found", async () => {
      mockGeocode.mockRejectedValue(new AddressNotFoundError());

      const response = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: {
          name: "Alice",
          address: "invalid address xyz",
        },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({
        error: { code: "ADDRESS_NOT_FOUND", message: "Address not found" },
      });
    });

    it("should return 404 for non-existent event", async () => {
      const response = await server.inject({
        method: "POST",
        url: "/api/events/evt_1702000000000_nonexistent12345/participants",
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: {
          name: "Alice",
          address: "123 Main St",
        },
      });

      expect(response.statusCode).toBe(404);
      const body = response.json();
      expect(body.error.code).toBe("EVENT_NOT_FOUND");
    });

    it("should return 403 when non-organizer tries to add participant", async () => {
      // First, self-register a participant (gets their own token)
      const selfRegResponse = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        payload: {
          name: "SelfJoiner",
          address: "123 Main St",
        },
      });
      expect(selfRegResponse.statusCode).toBe(201);
      const nonOrganizerToken = selfRegResponse.json().participantToken;
      expect(nonOrganizerToken).toBeDefined();

      // Now try to add another participant using the non-organizer's token
      const response = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: {
          authorization: `Bearer ${nonOrganizerToken}`,
        },
        payload: {
          name: "AnotherPerson",
          address: "456 Oak Ave",
        },
      });

      // Should be 403 because only organizers can add participants with a token
      expect(response.statusCode).toBe(403);
      const body = response.json();
      expect(body.error.code).toBe("FORBIDDEN");
      expect(body.error.message).toContain("Organizer access required");
    });
  });

  describe("PATCH /api/events/:id/participants/:participantId", () => {
    let participantId: string;

    beforeEach(async () => {
      // Add a participant to update
      const response = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: {
          name: "Alice",
          address: "123 Main St",
        },
      });
      participantId = response.json().id;
    });

    it("should update participant name", async () => {
      const response = await server.inject({
        method: "PATCH",
        url: `/api/events/${testEventId}/participants/${participantId}`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: {
          name: "Alicia",
        },
      });

      expect(response.statusCode).toBe(200);
      const body = response.json();
      expect(body.name).toBe("Alicia");
      expect(body.address).toBe("123 Main St"); // Unchanged
    });

    it("should update participant address and re-geocode", async () => {
      mockGeocode.mockResolvedValue({
        lat: 34.0522,
        lng: -118.2437,
        formattedAddress: "456 Oak Ave, Los Angeles, CA 90001",
      });

      const response = await server.inject({
        method: "PATCH",
        url: `/api/events/${testEventId}/participants/${participantId}`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: {
          address: "456 Oak Ave, Los Angeles",
        },
      });

      expect(response.statusCode).toBe(200);
      const body = response.json();
      expect(body.address).toBe("456 Oak Ave, Los Angeles");
      expect(body.location.lat).toBe(34.0522);
      expect(body.location.lng).toBe(-118.2437);
    });

    it("should return 401 without token", async () => {
      const response = await server.inject({
        method: "PATCH",
        url: `/api/events/${testEventId}/participants/${participantId}`,
        payload: { name: "Bob" },
      });

      expect(response.statusCode).toBe(401);
    });

    it("should return 404 for non-existent participant", async () => {
      const response = await server.inject({
        method: "PATCH",
        url: `/api/events/${testEventId}/participants/550e8400-e29b-41d4-a716-446655440000`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: { name: "Bob" },
      });

      expect(response.statusCode).toBe(404);
      const body = response.json();
      expect(body.error.code).toBe("PARTICIPANT_NOT_FOUND");
    });

    it("should return 400 for empty update", async () => {
      const response = await server.inject({
        method: "PATCH",
        url: `/api/events/${testEventId}/participants/${participantId}`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: {},
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe("DELETE /api/events/:id/participants/:participantId", () => {
    let participantId: string;

    beforeEach(async () => {
      // Add a participant to delete
      const response = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: {
          name: "Alice",
          address: "123 Main St",
        },
      });
      participantId = response.json().id;
    });

    it("should delete participant", async () => {
      const response = await server.inject({
        method: "DELETE",
        url: `/api/events/${testEventId}/participants/${participantId}`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
      });

      expect(response.statusCode).toBe(200);
      const body = response.json();
      expect(body.message).toBe("Participant deleted successfully");

      // Verify participant is gone by checking event
      // Note: organizer participant still exists
      const eventResponse = await server.inject({
        method: "GET",
        url: `/api/events/${testEventId}`,
      });
      const participants = eventResponse.json().participants;
      expect(participants).toHaveLength(1);
      expect(participants[0].isOrganizer).toBe(true);
    });

    it("should return 401 without token", async () => {
      const response = await server.inject({
        method: "DELETE",
        url: `/api/events/${testEventId}/participants/${participantId}`,
      });

      expect(response.statusCode).toBe(401);
    });

    it("should return 404 for non-existent participant", async () => {
      const response = await server.inject({
        method: "DELETE",
        url: `/api/events/${testEventId}/participants/550e8400-e29b-41d4-a716-446655440000`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
      });

      expect(response.statusCode).toBe(404);
      const body = response.json();
      expect(body.error.code).toBe("PARTICIPANT_NOT_FOUND");
    });

    it("should return 403 when trying to delete organizer participant", async () => {
      // Get the organizer participant ID from the event
      const eventResponse = await server.inject({
        method: "GET",
        url: `/api/events/${testEventId}`,
      });
      const participants = eventResponse.json().participants;
      const organizerParticipant = participants.find((p: { isOrganizer: boolean }) => p.isOrganizer);
      expect(organizerParticipant).toBeDefined();

      // Try to delete the organizer participant
      const response = await server.inject({
        method: "DELETE",
        url: `/api/events/${testEventId}/participants/${organizerParticipant.id}`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
      });

      expect(response.statusCode).toBe(403);
      const body = response.json();
      expect(body.error.code).toBe("FORBIDDEN");
      expect(body.error.message).toContain("organizer");
    });
  });

  describe("Self-management with participantToken", () => {
    let participantId: string;
    let participantToken: string;
    let otherParticipantId: string;

    beforeEach(async () => {
      // Self-register a participant (no auth = self-registration)
      const response = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        payload: {
          name: "SelfJoiner",
          address: "123 Main St",
        },
      });
      const body = response.json();
      participantId = body.id;
      participantToken = body.participantToken;

      // Create another participant via organizer token
      const response2 = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: {
          name: "OtherParticipant",
          address: "456 Oak Ave",
        },
      });
      otherParticipantId = response2.json().id;
    });

    it("should allow participant to update themselves with participantToken", async () => {
      const response = await server.inject({
        method: "PATCH",
        url: `/api/events/${testEventId}/participants/${participantId}`,
        headers: { authorization: `Bearer ${participantToken}` },
        payload: { name: "UpdatedName" },
      });

      expect(response.statusCode).toBe(200);
      const body = response.json();
      expect(body.name).toBe("UpdatedName");
    });

    it("should allow participant to delete themselves with participantToken", async () => {
      const response = await server.inject({
        method: "DELETE",
        url: `/api/events/${testEventId}/participants/${participantId}`,
        headers: { authorization: `Bearer ${participantToken}` },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json().message).toBe("Participant deleted successfully");
    });

    it("should not allow participant to update others with participantToken", async () => {
      const response = await server.inject({
        method: "PATCH",
        url: `/api/events/${testEventId}/participants/${otherParticipantId}`,
        headers: { authorization: `Bearer ${participantToken}` },
        payload: { name: "Hacked" },
      });

      expect(response.statusCode).toBe(403);
      const body = response.json();
      expect(body.error.code).toBe("FORBIDDEN");
    });

    it("should not allow participant to delete others with participantToken", async () => {
      const response = await server.inject({
        method: "DELETE",
        url: `/api/events/${testEventId}/participants/${otherParticipantId}`,
        headers: { authorization: `Bearer ${participantToken}` },
      });

      expect(response.statusCode).toBe(403);
      const body = response.json();
      expect(body.error.code).toBe("FORBIDDEN");
    });

    it("should not return participantToken when organizer adds participant", async () => {
      const response = await server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload: {
          name: "OrganizerAdded",
          address: "789 Pine Rd",
        },
      });

      expect(response.statusCode).toBe(201);
      const body = response.json();
      expect(body.name).toBe("OrganizerAdded");
      expect(body.participantToken).toBeUndefined();
    });
  });

  describe("Older clients", () => {
    const HIDE_ADDRESS_UNAVAILABLE = {
      error: {
        code: "VALIDATION_ERROR",
        message:
          "Hiding the exact address is no longer available. Reload the page, then enter a nearby cross street or station instead of your address.",
      },
    };

    type ParticipantView = {
      name: string;
      address: string | null;
      location: { lat: number; lng: number } | null;
      fuzzyLocation: boolean;
    };

    const view = ({ name, address, location, fuzzyLocation }: ParticipantView) => ({
      name,
      address,
      location,
      fuzzyLocation,
    });

    const cal = {
      name: "Cal",
      address: "789 Pine Rd",
      location: { lat: 40.7128, lng: -74.006 },
      fuzzyLocation: false,
    };

    const addParticipant = (payload: Record<string, unknown>, token?: string) =>
      server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: token ? { authorization: `Bearer ${token}` } : {},
        payload,
      });

    const editParticipant = (id: string, payload: Record<string, unknown>) =>
      server.inject({
        method: "PATCH",
        url: `/api/events/${testEventId}/participants/${id}`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
        payload,
      });

    const meetingPeople = async () => {
      const response = await server.inject({
        method: "GET",
        url: `/api/events/${testEventId}`,
        headers: { authorization: `Bearer ${testParticipantToken}` },
      });
      return response
        .json()
        .participants.filter((p: { isOrganizer: boolean }) => !p.isOrganizer)
        .map(view);
    };

    it("turns away a join that asks to hide the exact address and saves the same join without it", async () => {
      const hidden = await addParticipant(
        { name: "Cal", address: "789 Pine Rd", fuzzyLocation: true },
        testParticipantToken
      );
      const exact = await addParticipant(
        { name: "Cal", address: "789 Pine Rd" },
        testParticipantToken
      );

      expect([hidden.statusCode, hidden.json()]).toEqual([400, HIDE_ADDRESS_UNAVAILABLE]);
      expect(exact.statusCode).toBe(201);
      expect(await meetingPeople()).toEqual([cal]);
    });

    it("saves a join that sends fuzzyLocation false", async () => {
      const joined = await addParticipant({
        name: "Cal",
        address: "789 Pine Rd",
        fuzzyLocation: false,
      });

      expect([joined.statusCode, view(joined.json())]).toEqual([201, cal]);
    });

    it.each([
      ["on its own", { fuzzyLocation: true }],
      [
        "with a new name and address",
        { name: "Cal Lee", address: "456 Oak Ave", fuzzyLocation: true },
      ],
    ])(
      "turns away an edit that asks to hide the address %s and changes nothing",
      async (_case, body) => {
        const added = await addParticipant(
          { name: "Cal", address: "789 Pine Rd" },
          testParticipantToken
        );

        const response = await editParticipant(added.json().id, body);

        expect([response.statusCode, response.json()]).toEqual([400, HIDE_ADDRESS_UNAVAILABLE]);
        expect(await meetingPeople()).toEqual([cal]);
      }
    );

    it("saves an edit that sends fuzzyLocation false", async () => {
      const added = await addParticipant(
        { name: "Cal", address: "789 Pine Rd" },
        testParticipantToken
      );

      const response = await editParticipant(added.json().id, {
        name: "Cal Lee",
        address: "789 Pine Rd",
        fuzzyLocation: false,
      });

      expect([response.statusCode, view(response.json())]).toEqual([
        200,
        { ...cal, name: "Cal Lee" },
      ]);
    });

    describe("a participant with no starting point", () => {
      let participantId: string;

      beforeEach(async () => {
        const seeded = await prisma.participant.create({
          data: { eventId: testEventId, name: "Ana", color: "teal" },
        });
        participantId = seeded.id;
      });

      it("keeps no starting point on a rename that sends a null address", async () => {
        const response = await editParticipant(participantId, { name: "Ana Lee", address: null });

        const ana = { name: "Ana Lee", address: null, location: null, fuzzyLocation: false };
        expect([response.statusCode, view(response.json()), await meetingPeople()]).toEqual([
          200,
          ana,
          [ana],
        ]);
      });

      it("adds a starting point again", async () => {
        const response = await editParticipant(participantId, {
          name: "Ana",
          address: "456 Oak Ave",
        });

        expect({
          status: response.statusCode,
          participant: view(response.json()),
          geocodeCalls: mockGeocode.mock.calls,
        }).toEqual({
          status: 200,
          participant: {
            name: "Ana",
            address: "456 Oak Ave",
            location: { lat: 40.7128, lng: -74.006 },
            fuzzyLocation: false,
          },
          geocodeCalls: [["456 Oak Ave"]],
        });
      });
    });
  });

  describe("travel mode", () => {
    const join = (payload: Record<string, unknown>, token?: string) =>
      server.inject({
        method: "POST",
        url: `/api/events/${testEventId}/participants`,
        headers: token ? { authorization: `Bearer ${token}` } : {},
        payload: { name: "Mom", address: "1 Main St", ...payload },
      });

    it("defaults to driving", async () => {
      const response = await join({});

      expect(response.statusCode).toBe(201);
      expect(response.json().travelMode).toBe("driving");
    });

    it("saves the mode sent on create", async () => {
      const created = await join({ travelMode: "transit" }, testParticipantToken);

      expect(created.statusCode).toBe(201);
      expect(created.json().travelMode).toBe("transit");

      const event = await server.inject({ method: "GET", url: `/api/events/${testEventId}` });
      const row = event
        .json()
        .participants.find((p: { id: string }) => p.id === created.json().id);
      expect(row.travelMode).toBe("transit");
    });

    it("rejects an unknown mode", async () => {
      const response = await join({ travelMode: "flying" });

      expect(response.statusCode).toBe(400);
    });

    it("marks only rows the organizer added as claimable and never exposes a token hash", async () => {
      const added = await join({ name: "Added" }, testParticipantToken);
      const joined = await join({ name: "Joined" });

      expect(added.json().claimable).toBe(true);
      expect(joined.json().claimable).toBe(false);

      const event = await server.inject({ method: "GET", url: `/api/events/${testEventId}` });
      const claimableByName = Object.fromEntries(
        event
          .json()
          .participants.map((p: { name: string; claimable: boolean }) => [p.name, p.claimable])
      );
      expect(claimableByName).toMatchObject({ Added: true, Joined: false });
      expect(Object.values(claimableByName)).toHaveLength(3);
      expect(event.json().participants.find((p: { isOrganizer: boolean }) => p.isOrganizer))
        .toHaveProperty("claimable", false);

      const bodies = added.body + joined.body + event.body;
      expect(bodies).not.toMatch(/tokenHash|token_hash/);
    });

    describe("who can set it", () => {
      let addedId: string;
      let joinedId: string;
      let joinedToken: string;
      let organizerId: string;

      const patch = (id: string, token: string, payload: Record<string, unknown>) =>
        server.inject({
          method: "PATCH",
          url: `/api/events/${testEventId}/participants/${id}`,
          headers: { authorization: `Bearer ${token}` },
          payload,
        });

      beforeEach(async () => {
        addedId = (await join({ name: "Added" }, testParticipantToken)).json().id;
        const joined = (await join({ name: "Joined" })).json();
        joinedId = joined.id;
        joinedToken = joined.participantToken;
        const event = await server.inject({ method: "GET", url: `/api/events/${testEventId}` });
        organizerId = event
          .json()
          .participants.find((p: { isOrganizer: boolean }) => p.isOrganizer).id;
      });

      it("lets the organizer set the mode on a row they added", async () => {
        const response = await patch(addedId, testParticipantToken, { travelMode: "bicycling" });

        expect(response.statusCode).toBe(200);
        expect(response.json().travelMode).toBe("bicycling");
      });

      it("lets the organizer set their own mode", async () => {
        const response = await patch(organizerId, testParticipantToken, { travelMode: "walking" });

        expect(response.statusCode).toBe(200);
        expect(response.json().travelMode).toBe("walking");
      });

      it("refuses the organizer on a row that holds its own token and changes nothing", async () => {
        const response = await patch(joinedId, testParticipantToken, {
          name: "Renamed",
          travelMode: "walking",
        });

        expect(response.statusCode).toBe(403);
        expect(response.json()).toHaveProperty("error.code", "FORBIDDEN");

        const row = await prisma.participant.findUniqueOrThrow({ where: { id: joinedId } });
        expect(row).toMatchObject({ name: "Joined", travelMode: "driving" });
      });

      it("still lets the organizer rename a row that holds its own token", async () => {
        const response = await patch(joinedId, testParticipantToken, { name: "Renamed" });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toMatchObject({ name: "Renamed", travelMode: "driving" });
      });

      it("lets a participant set their own mode", async () => {
        const response = await patch(joinedId, joinedToken, { travelMode: "transit" });

        expect(response.statusCode).toBe(200);
        expect(response.json().travelMode).toBe("transit");
      });

      it("refuses a participant on someone else's row", async () => {
        const response = await patch(addedId, joinedToken, { travelMode: "transit" });

        expect(response.statusCode).toBe(403);
      });
    });
  });
});
