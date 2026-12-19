/**
 * One-time organizer links for meetups an AI agent created on someone's behalf.
 *
 * The organizer's token only ever lives in the creating browser, so a meetup
 * made over MCP would have no human organizer. The agent instead hands the
 * person a link carrying a single-use code. Opening it issues a fresh organizer
 * token to that browser; the code then stops working.
 * @module services/organizerClaim
 */

import crypto from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { generateParticipantToken, hashToken } from "../utils/token.js";
import { NotFoundError } from "../types/errors.js";

const CLAIM_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

export interface RedeemedClaim {
  participantToken: string;
  organizerParticipantId: string;
}

/**
 * Creates a claim code for an event.
 * @param db - Prisma client
 * @param eventId - Event the code makes its holder organizer of
 * @param now - Current time
 * @returns The plaintext code; only its hash is stored
 */
export async function createOrganizerClaim(
  db: PrismaClient,
  eventId: string,
  now = new Date()
): Promise<string> {
  const code = crypto.randomBytes(24).toString("base64url");
  await db.organizerClaim.create({
    data: {
      codeHash: hashToken(code),
      eventId,
      expiresAt: new Date(now.getTime() + CLAIM_LIFETIME_MS),
    },
  });
  return code;
}

/**
 * Spends a claim code and gives the organizer participant a new token.
 * @param db - Prisma client
 * @param eventId - Event the code was made for
 * @param code - Plaintext code from the link
 * @param now - Current time
 * @returns The new organizer token and the organizer participant's ID
 * @throws NotFoundError when the code is wrong, used, expired or for another event
 */
export async function redeemOrganizerClaim(
  db: PrismaClient,
  eventId: string,
  code: string,
  now = new Date()
): Promise<RedeemedClaim> {
  const { token, hash } = generateParticipantToken();
  return db.$transaction(async (tx) => {
    const spent = await tx.organizerClaim.updateMany({
      where: { codeHash: hashToken(code), eventId, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    const organizer = await tx.participant.findFirst({ where: { eventId, isOrganizer: true } });
    if (spent.count === 0 || !organizer) {
      throw new NotFoundError("Organizer link");
    }
    await tx.participant.update({ where: { id: organizer.id }, data: { tokenHash: hash } });
    return { participantToken: token, organizerParticipantId: organizer.id };
  });
}
