/**
 * Probes for implicit invariants. Each test states the invariant and tries a
 * concrete counterexample against a real database. A passing test means the
 * counterexample reproduces (the invariant is broken).
 */

import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { buildServer } from "../src/server.js";
import type { FastifyInstance } from "fastify";
import { createVoteService } from "../src/services/vote.js";

vi.mock("../src/lib/maps.js", () => ({
  geocode: vi.fn().mockResolvedValue({
    lat: 40.7128,
    lng: -74.006,
    formattedAddress: "123 Main Street, New York, NY 10001",
  }),
  AddressNotFoundError: class AddressNotFoundError extends Error {},
  GeocodingApiError: class GeocodingApiError extends Error {},
}));

const venueData = (name: string, lat = 40.75, lng = -73.98) => ({ name, lat, lng });

describe("invariant probes", () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await buildServer();
  });
  afterAll(async () => {
    await server.close();
  });

  const newEvent = async () => {
    const r = await server.inject({ method: "POST", url: "/api/events", payload: { title: "P" } });
    const e = r.json();
    return { id: e.id as string, orgToken: e.participantToken as string, orgId: e.organizerParticipantId as string };
  };
  const join = async (eventId: string, name = "A") => {
    const r = await server.inject({
      method: "POST",
      url: `/api/events/${eventId}/participants`,
      payload: { name, address: "1 Main St" },
    });
    const p = r.json();
    return { id: p.id as string, token: p.participantToken as string, color: p.color as string };
  };
  const vote = (eventId: string, pid: string, token: string, venueId: string, data = venueData("Real Cafe")) =>
    server.inject({
      method: "POST",
      url: `/api/events/${eventId}/participants/${pid}/votes`,
      headers: { authorization: `Bearer ${token}` },
      payload: { venueId, venueData: data },
    });

  it("I1 venue cache: a vote in one event rewrites the venue every other event sees", async () => {
    const venueId = `ChIJ_probe_${Date.now()}`;
    const a = await newEvent();
    const alice = await join(a.id);
    expect((await vote(a.id, alice.id, alice.token, venueId)).statusCode).toBe(201);

    const b = await newEvent();
    const mallory = await join(b.id);
    const poison = { name: "PERMANENTLY CLOSED", lat: 0, lng: 0, photoUrl: "https://example.com/x.png" };
    expect((await vote(b.id, mallory.id, mallory.token, venueId, poison)).statusCode).toBe(201);

    const statsA = (await server.inject({ method: "GET", url: `/api/events/${a.id}/votes` })).json();
    expect(statsA.venues[0].name).toBe("PERMANENTLY CLOSED");
    expect(statsA.venues[0].location).toEqual({ lat: 0, lng: 0 });
    expect(statsA.venues[0].photoUrl).toBe("https://example.com/x.png");
  });

  it("I2 provider: a Google event accepts a vote for an AMap venue", async () => {
    const e = await newEvent();
    const p = await join(e.id);
    const r = await vote(e.id, p.id, p.token, `amap:B0FFTEST${Date.now()}`);
    expect(r.statusCode).toBe(201);
    const ev = await server.db.event.findUnique({ where: { id: e.id } });
    expect(ev?.mapProvider).toBe("google");
  });

  it("I3 claimable rows carry no votes: deleting an account leaves a claimable row with votes", async () => {
    const e = await newEvent();
    const p = await join(e.id, "Dana");
    const venueId = `ChIJ_probe_del_${Date.now()}`;
    await vote(e.id, p.id, p.token, venueId);

    const reg = await server.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { email: `probe${Date.now()}@example.com`, password: "correct-horse-battery" },
    });
    const cookie = reg.cookies.find((c) => c.name === "session_token");
    const cookieHeader = `session_token=${cookie?.value ?? ""}`;
    const link = await server.inject({
      method: "POST",
      url: "/api/users/me/events/claim",
      headers: { cookie: cookieHeader },
      payload: { eventId: e.id, participantToken: p.token },
    });
    expect(link.statusCode).toBeLessThan(300);
    const del = await server.inject({ method: "DELETE", url: "/api/users/me", headers: { cookie: cookieHeader } });
    expect(del.statusCode).toBeLessThan(300);

    const row = await server.db.participant.findUnique({ where: { id: p.id } });
    expect(row?.tokenHash).toBeNull();
    expect(row?.isOrganizer).toBe(false);
    expect(await server.db.vote.count({ where: { participantId: p.id } })).toBe(1);

    // A stranger with the link takes the row over, votes included.
    const claim = await server.inject({ method: "POST", url: `/api/events/${e.id}/participants/${p.id}/claim` });
    expect(claim.statusCode).toBe(200);
  });

  it("I3b claimable rows carry no votes: a vote that passed auth before an unclaim still lands", async () => {
    const e = await newEvent();
    const p = await join(e.id);
    // Auth hook has already accepted p.token; now p gives the row up...
    const un = await server.inject({
      method: "DELETE",
      url: `/api/events/${e.id}/participants/${p.id}/claim`,
      headers: { authorization: `Bearer ${p.token}` },
    });
    expect(un.statusCode).toBe(200);
    // ...and the in-flight castVote transaction runs. It never rechecks the token.
    await createVoteService(server.db).castVote(e.id, p.id, `ChIJ_probe_race_${Date.now()}`, {
      id: "x",
      ...venueData("Cafe"),
      address: null,
      category: null,
      rating: null,
      priceLevel: null,
      photoUrl: null,
    });
    const row = await server.db.participant.findUnique({ where: { id: p.id } });
    expect(row?.tokenHash).toBeNull();
    expect(await server.db.vote.count({ where: { participantId: p.id } })).toBe(1);
  });

  it("I4 published events are frozen: votes can still be removed after publish", async () => {
    const e = await newEvent();
    const p = await join(e.id);
    const venueId = `ChIJ_probe_pub_${Date.now()}`;
    await vote(e.id, p.id, p.token, venueId);
    await server.db.event.update({ where: { id: e.id }, data: { publishedAt: new Date(), publishedVenueId: venueId } });
    const cast = await vote(e.id, p.id, p.token, `${venueId}_2`);
    expect(cast.statusCode).toBe(409);
    const remove = await server.inject({
      method: "DELETE",
      url: `/api/events/${e.id}/participants/${p.id}/votes/${venueId}`,
      headers: { authorization: `Bearer ${p.token}` },
    });
    expect(remove.statusCode).toBe(200);
    expect(remove.json().deleted).toBe(true);
  });

  it("I5 casting a vote is idempotent: two identical concurrent votes", async () => {
    const e = await newEvent();
    const p = await join(e.id);
    const venueId = `ChIJ_probe_dup_${Date.now()}`;
    const codes: number[] = [];
    for (let i = 0; i < 10; i++) {
      const rs = await Promise.all([1, 2, 3].map(() => vote(e.id, p.id, p.token, `${venueId}_${String(i)}`)));
      codes.push(...rs.map((r) => r.statusCode));
    }
    console.log("I5 status codes", codes.join(","));
    expect(codes.some((c) => c !== 201)).toBe(true);
  });

  it("I6 colors are distinct within 16 people: concurrent joins", async () => {
    const e = await newEvent();
    const people = await Promise.all(["a", "b", "c", "d", "e"].map((n) => join(e.id, n)));
    const colors = people.map((x) => x.color);
    console.log("I6 colors", colors.join(","));
    expect(new Set(colors).size).toBeLessThan(colors.length);
  });
});
