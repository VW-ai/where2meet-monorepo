import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import { describe, it, expect, beforeAll, afterAll } from "vitest";

const MIGRATION = "20261129120000_add_free_event_audience";
const MIGRATIONS_DIR = fileURLToPath(new URL("../../prisma/migrations/", import.meta.url));
const PRISMA_CLI = fileURLToPath(new URL("../../node_modules/.bin/prisma", import.meta.url));

const adminUrl = process.env.DATABASE_URL ?? "";
const admin = new PrismaClient({ datasourceUrl: adminUrl });
const databaseName = `w2m_migration_${randomUUID().replaceAll("-", "")}`;
let scratch: PrismaClient;

function databaseUrl(name: string): string {
  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  return url.toString();
}

function runSql(sql: string): void {
  execFileSync(PRISMA_CLI, ["db", "execute", "--url", databaseUrl(databaseName), "--stdin"], {
    input: sql,
    stdio: ["pipe", "ignore", "pipe"],
  });
}

const migrationSql = (name: string) =>
  readFileSync(`${MIGRATIONS_DIR}${name}/migration.sql`, "utf8");

const PARKS_EVENT_ID = "2319215";

function insertFreeEvent(audience: string) {
  return scratch.$executeRaw`
    INSERT INTO free_event (id, source, source_id, title, starts_at, kind, url, audience, updated_at)
    VALUES (${randomUUID()}::uuid, 'nyu-events', ${randomUUID()}, 'Pizza Party', now(),
      'free-food', 'https://events.nyu.edu/event/x', ${audience}, now())`;
}

describe(`migration ${MIGRATION}`, () => {
  beforeAll(async () => {
    await admin.$executeRawUnsafe(`CREATE DATABASE "${databaseName}"`);
    scratch = new PrismaClient({ datasourceUrl: databaseUrl(databaseName) });
    const earlier = readdirSync(MIGRATIONS_DIR)
      .filter((entry) => /^\d{14}_/.test(entry) && entry < MIGRATION)
      .sort();
    runSql(earlier.map(migrationSql).join("\n"));
    await scratch.$executeRaw`
      INSERT INTO free_event (id, source, source_id, title, starts_at, kind, url, updated_at)
      VALUES (${randomUUID()}::uuid, 'nyc-parks', ${PARKS_EVENT_ID}, 'Paint and Sip', now(),
        'free-food', 'https://www.nycgovparks.org/events/x', now())`;

    runSql(migrationSql(MIGRATION));
  }, 60_000);

  afterAll(async () => {
    await scratch.$disconnect();
    await admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)`);
    await admin.$disconnect();
  }, 60_000);

  it("marks events stored before it as public", async () => {
    const rows = await scratch.$queryRaw`
      SELECT audience FROM free_event WHERE source_id = ${PARKS_EVENT_ID}`;
    expect(rows).toEqual([{ audience: "public" }]);
  });

  it("stores each audience the API filters on", async () => {
    await insertFreeEvent("public");
    await insertFreeEvent("affiliates");
    const rows = await scratch.$queryRaw`
      SELECT audience FROM free_event WHERE source = 'nyu-events' ORDER BY audience`;
    expect(rows).toEqual([{ audience: "affiliates" }, { audience: "public" }]);
  });

  it("refuses an unknown audience", async () => {
    await expect(insertFreeEvent("students")).rejects.toThrow(/free_event_audience_check/);
  });
});
