/**
 * Unit tests for Event repository.
 */

import { describe, it, expect, vi } from "vitest";
import fc from "fast-check";
import { Prisma, type PrismaClient } from "@prisma/client";
import { EventRepository } from "../../src/repositories/event.js";

/** Attempts the repository makes before giving up on a fresh event ID */
const MAX_ATTEMPTS = 3;

function uniqueConstraintError(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError(
    "Unique constraint failed on the fields: (`id`)",
    {
      code: "P2002",
      clientVersion: Prisma.prismaVersion.client,
    }
  );
}

/**
 * A Prisma mock whose event insert fails with the given errors in order, then succeeds.
 * Records the ID each insert was given.
 */
function createFailingPrisma(failures: Error[]) {
  const attemptedIds: string[] = [];
  const tx = {
    event: {
      create: vi.fn(({ data }: { data: { id: string } }) => {
        attemptedIds.push(data.id);
        const failure = failures[attemptedIds.length - 1];
        return failure ? Promise.reject(failure) : Promise.resolve({ id: data.id });
      }),
      findUniqueOrThrow: vi.fn(({ where }: { where: { id: string } }) =>
        Promise.resolve({ id: where.id, participants: [] })
      ),
    },
    participant: {
      create: vi.fn(() => Promise.resolve({ id: "organizer-participant" })),
    },
  };
  const db = {
    $transaction: vi.fn((callback: (client: typeof tx) => Promise<unknown>) => callback(tx)),
  } as unknown as PrismaClient;
  return { db, attemptedIds };
}

const EVENT_DATA = { title: "Dinner", mapProvider: "google" as const };
const ORGANIZER = { name: "Organizer", color: "coral", tokenHash: "hash" };

describe("EventRepository", () => {
  describe("createWithOrganizerParticipant", () => {
    it("fe14c45: retries ID collisions with a fresh ID up to the max, rethrows other errors at once", async () => {
      const otherError = fc.oneof(
        fc.constantFrom("P2003", "P2025", "P1001").map(
          (code) =>
            new Prisma.PrismaClientKnownRequestError("other failure", {
              code,
              clientVersion: Prisma.prismaVersion.client,
            })
        ),
        fc.string().map((message) => new Error(message))
      );

      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 0, max: MAX_ATTEMPTS + 2 }),
          fc.option(otherError, { nil: undefined }),
          async (collisions, thenError) => {
            const failures: Error[] = Array.from({ length: collisions }, uniqueConstraintError);
            if (thenError) failures.push(thenError);
            const { db, attemptedIds } = createFailingPrisma(failures);
            const repository = new EventRepository(db);

            const outcome = repository.createWithOrganizerParticipant(EVENT_DATA, ORGANIZER);

            if (collisions >= MAX_ATTEMPTS) {
              await expect(outcome).rejects.toThrow(/unique event ID/);
              expect(attemptedIds).toHaveLength(MAX_ATTEMPTS);
            } else if (thenError) {
              await expect(outcome).rejects.toBe(thenError);
              expect(attemptedIds).toHaveLength(collisions + 1);
            } else {
              const result = await outcome;
              expect(attemptedIds).toHaveLength(collisions + 1);
              expect(result.event.id).toBe(attemptedIds.at(-1));
            }
            expect(new Set(attemptedIds).size).toBe(attemptedIds.length);
          }
        )
      );
    });
  });
});
