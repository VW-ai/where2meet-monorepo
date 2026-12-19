/**
 * Visitors suggest places for the /nyc theme maps; an admin approves them before they show.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import type { FastifyInstance } from "fastify";

const ADMIN = vi.hoisted(() => {
  const email = `admin-${String(Date.now())}@example.com`;
  process.env.ADMIN_EMAILS = `someone@example.com, ${email.toUpperCase()}`;
  return email;
});

vi.mock("../src/lib/places/index.js", async () => {
  const actual = await vi.importActual("../src/lib/places/index.js");
  return { ...actual, getPlaceDetails: vi.fn() };
});

const { buildServer } = await import("../src/server.js");
const { getPlaceDetails } = await import("../src/lib/places/index.js");

// Other files never write this theme, so the tests clear only their own rows.
const THEME = "test-suggestions";
const MANHATTAN = { lat: 40.7359, lng: -73.9911, address: "5 Union Sq W, New York, NY 10003, USA" };
const NEWARK = { lat: 40.7357, lng: -74.1724, address: "1 Broad St, Newark, NJ 07102, USA" };

describe("theme place suggestions", () => {
  let server: FastifyInstance;
  let visitor: string;
  let admin: string;

  async function signUp(email: string) {
    const response = await server.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { email, password: "password123" },
    });
    return response.cookies.find((cookie) => cookie.name === "session_token")!.value;
  }

  function placeAt(placeId: string, { address, ...location }: typeof MANHATTAN) {
    vi.mocked(getPlaceDetails).mockResolvedValueOnce({
      placeId,
      name: `Cafe ${placeId}`,
      address,
      location,
      types: [],
      rating: null,
      userRatingsTotal: null,
      priceLevel: null,
      openNow: null,
      photoReference: null,
      formattedPhoneNumber: null,
      website: null,
      openingHours: null,
    });
  }

  function suggest(session: string | null, placeId: string, note = "Big tables, quiet") {
    return server.inject({
      method: "POST",
      url: "/api/theme-submissions",
      ...(session ? { cookies: { session_token: session } } : {}),
      payload: { themeSlug: THEME, placeId, note },
    });
  }

  async function approvedLabels() {
    const response = await server.inject({
      method: "GET",
      url: `/api/theme-submissions?theme=${THEME}`,
    });
    expect(response.statusCode).toBe(200);
    return (response.json() as { places: { label: string }[] }).places.map((p) => p.label);
  }

  async function pending(session: string) {
    return server.inject({
      method: "GET",
      url: "/api/admin/theme-submissions",
      cookies: { session_token: session },
    });
  }

  function review(session: string, id: string, decision: string) {
    return server.inject({
      method: "POST",
      url: `/api/admin/theme-submissions/${id}/review`,
      cookies: { session_token: session },
      payload: { decision },
    });
  }

  beforeAll(async () => {
    server = await buildServer();
    visitor = await signUp(`visitor-${String(Date.now())}@example.com`);
    admin = await signUp(ADMIN);
  });

  beforeEach(async () => {
    await server.db.themePlaceSubmission.deleteMany({ where: { themeSlug: THEME } });
  });

  afterAll(async () => {
    await server.db.themePlaceSubmission.deleteMany({ where: { themeSlug: THEME } });
    await server.close();
  });

  it("asks a signed-out visitor to sign in", async () => {
    expect((await suggest(null, "place_a")).statusCode).toBe(401);
  });

  it("shows a suggestion on the map only after an admin approves it", async () => {
    placeAt("place_a", MANHATTAN);
    const created = await suggest(visitor, "place_a");
    expect(created.statusCode).toBe(201);
    expect(await approvedLabels()).toEqual([]);

    const queue = (await pending(admin)).json() as { submissions: { id: string; label: string }[] };
    const mine = queue.submissions.find((s) => s.label === "Cafe place_a")!;
    expect((await review(admin, mine.id, "approved")).statusCode).toBe(200);

    expect(await approvedLabels()).toEqual(["Cafe place_a"]);
  });

  it("keeps a rejected suggestion off the map and refuses a second review", async () => {
    placeAt("place_b", MANHATTAN);
    const { id } = (await suggest(visitor, "place_b")).json() as { id: string };
    expect((await review(admin, id, "rejected")).statusCode).toBe(200);
    expect((await review(admin, id, "approved")).statusCode).toBe(409);
    expect(await approvedLabels()).toEqual([]);
  });

  it("refuses a place outside New York City", async () => {
    placeAt("place_c", NEWARK);
    expect((await suggest(visitor, "place_c")).statusCode).toBe(400);
  });

  it("refuses the same place twice on one map", async () => {
    placeAt("place_d", MANHATTAN);
    expect((await suggest(visitor, "place_d")).statusCode).toBe(201);
    expect((await suggest(visitor, "place_d")).statusCode).toBe(409);
  });

  it("caps an account at five suggestions a day", async () => {
    const busy = await signUp(`busy-${String(Date.now())}@example.com`);
    for (const id of ["p1", "p2", "p3", "p4", "p5"]) {
      placeAt(id, MANHATTAN);
      expect((await suggest(busy, id)).statusCode).toBe(201);
    }
    expect((await suggest(busy, "p6")).statusCode).toBe(400);
  });

  it("keeps the review queue to admins", async () => {
    expect((await pending(visitor)).statusCode).toBe(403);
    placeAt("place_e", MANHATTAN);
    const { id } = (await suggest(visitor, "place_e")).json() as { id: string };
    expect((await review(visitor, id, "approved")).statusCode).toBe(403);
  });
});
