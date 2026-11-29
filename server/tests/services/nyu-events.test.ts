/**
 * NYU events adapter: maps a recorded feed response to free food rows, reads every page of
 * the feed, and stores who may attend.
 */

import { readFileSync } from "node:fs";
import { createServer, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import pino from "pino";
import { prisma } from "../../src/lib/prisma.js";
import { ingestFreeEvents } from "../../src/services/free-events/ingest.js";
import {
  fetchNyuPages,
  mapNyuEvents,
  nyuEventsUrl,
} from "../../src/services/free-events/nyu-events.js";

const fixture: { data: Record<string, unknown>[] } = JSON.parse(
  readFileSync(new URL("../fixtures/free-events/nyu-events.json", import.meta.url), "utf8")
);
const rowById = (id: number) => fixture.data.find((row) => row.id === id) ?? {};

describe("NYU events mapping", () => {
  it("keeps in-person NYC free food and says who may attend", () => {
    const { rows, skipped } = mapNyuEvents(fixture.data);

    expect(rows.map((row) => [row.sourceId, row.audience, row.cancelled])).toEqual([
      ["408821-1796162400", "public", false], // Free Food tag, Open to the Public tag
      ["412580-1796230800", "public", false], // "Lunch and beverages will be provided", no point
      ["409133-1796337000", "public", false], // "Light refreshments will be served"
      ["412704-1796072400", "affiliates", false], // "free snacks and drinks", no public tag
      ["412366-1796230800", "affiliates", false], // "Pizza will be provided"
      ["413055-1796335200", "affiliates", false], // Free Food tag, Students only
      ["410997-1796076000", "affiliates", true], // CANCELED, kept so a stored row gets hidden
      ["402122-1796400000", "affiliates", false], // Free Food tag, no point but an NYC address
    ]);
    // Food drive x2 (all-day, donate), Bejeweled x2 (no food, one all-day), Vitalisms x2
    // (Shanghai, all-day), Yoga (Florence point), Petey Greene x2 (point at lat 35),
    // Thursday Small Group x2 and Month of Gratitude (all-day), USGA (online).
    expect(skipped).toBe(13);
  });

  it("reads start and end as the instants the feed's offsets name", () => {
    const rows = mapNyuEvents(fixture.data).rows;
    const lunch = rows.find((row) => row.sourceId.startsWith("412580-"));
    const vladimir = rows.find((row) => row.sourceId.startsWith("408821-"));

    expect(lunch).toMatchObject({
      startsAt: new Date("2026-12-02T17:00:00Z"),
      endsAt: new Date("2026-12-02T18:30:00Z"),
      venueName: "Student Event Space A - 270, 105 East 17th Street",
      lat: null,
      lng: null,
      kind: "free-food",
      url: "https://events.nyu.edu/event/412580-wmlo-drop-in-lunch-hour",
    });
    expect(vladimir?.endsAt).toBeNull();
  });

  it("decodes titles and drops a cancellation prefix", () => {
    const rows = mapNyuEvents(fixture.data).rows;
    const titleOf = (id: string) => rows.find((row) => row.sourceId.startsWith(id))?.title;

    expect(titleOf("402122-")).toBe("Meet Up & Read Up");
    expect(titleOf("410997-")).toBe("[1831 Fund] Committee Meeting");
  });

  it("treats a students-only note as stronger than a public tag", () => {
    const talk = rowById(409133);
    const closed = { ...talk, description: `${String(talk.description)}<p>NYU ID required.</p>` };

    expect(mapNyuEvents([closed]).rows[0]?.audience).toBe("affiliates");
  });

  it("leaves out food sold at the event unless the listing is tagged Free", () => {
    const lunch = rowById(412580);
    const priced = { ...lunch, description: "Lunch will be provided. Tickets are $10." };

    expect(mapNyuEvents([priced]).rows).toEqual([]);
  });

  it("drops an entity past the last code point instead of failing the row", () => {
    const pizza = { ...rowById(412366), title: "Pizza &#551761563680271; Party" };

    expect(mapNyuEvents([pizza]).rows[0]?.title).toBe("Pizza Party");
  });

  it("stores a repeated instance once per fetch", () => {
    const pizza = rowById(412366);

    expect(mapNyuEvents([pizza, pizza])).toMatchObject({
      skipped: 1,
      rows: [{ title: pizza.title }],
    });
  });

  it("asks for today through 14 days ahead on New York's calendar", () => {
    // 22:00 on Nov 28 in New York is already Nov 29 in UTC.
    const url = nyuEventsUrl(
      "https://events.nyu.edu/live/json/events",
      new Date("2026-11-29T03:00:00Z")
    );

    expect(url).toMatch(
      /^https:\/\/events\.nyu\.edu\/live\/json\/events\/start_date\/2026-11-28\/end_date\/2026-12-12\/max\/1000\//
    );
  });
});

describe("fetchNyuPages", () => {
  let server: Server;
  let base: string;
  const seenHeaders: IncomingHttpHeaders[] = [];

  beforeAll(async () => {
    server = createServer((request, response) => {
      seenHeaders.push(request.headers);
      const url = new URL(request.url ?? "/", base);
      const page = Number(url.searchParams.get("page") ?? "1");
      const body = url.pathname.startsWith("/loop")
        ? { links: { next: `${base}/loop?page=${String(page + 1)}` }, data: [] }
        : page === 1
          ? { links: { next: `${base}/feed?page=2` }, data: fixture.data.slice(0, 10) }
          : { links: { next: null }, data: fixture.data.slice(10) };
      response.setHeader("Content-Type", "application/json");
      response.end(JSON.stringify(body));
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("follows links.next until the last page and names itself", async () => {
    const data = await fetchNyuPages(`${base}/feed`);

    expect(data).toEqual(fixture.data);
    expect(seenHeaders[0]?.["user-agent"]).toMatch(/^where2meet-free-events/);
  });

  it("stops a feed whose pages never end", async () => {
    await expect(fetchNyuPages(`${base}/loop`)).rejects.toThrow(/more than 20 pages/);
  });
});

describe("ingesting NYU events", () => {
  const SOURCE = "test-nyu";
  const silent = pino({ level: "silent" });

  afterAll(async () => {
    await prisma.freeEvent.deleteMany({ where: { source: SOURCE } });
  });

  it("stores who may attend and hides the cancelled instance", async () => {
    await prisma.freeEvent.deleteMany({ where: { source: SOURCE } });
    const source = { name: SOURCE, fetchRows: () => Promise.resolve(mapNyuEvents(fixture.data)) };

    await ingestFreeEvents(prisma, [source], silent);

    const stored = await prisma.freeEvent.findMany({
      where: {
        source: SOURCE,
        sourceId: { in: ["409133-1796337000", "412366-1796230800", "410997-1796076000"] },
      },
      orderBy: { sourceId: "asc" },
      select: { sourceId: true, audience: true, status: true },
    });
    expect(stored).toEqual([
      { sourceId: "409133-1796337000", audience: "public", status: "live" },
      { sourceId: "410997-1796076000", audience: "affiliates", status: "hidden" },
      { sourceId: "412366-1796230800", audience: "affiliates", status: "live" },
    ]);
  });
});
