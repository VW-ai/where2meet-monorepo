/**
 * The create_meetup tool: a Where2Meet meeting with everyone in it, and links to hand out.
 * @module mcp/createMeetup
 */

import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { config } from "../lib/config.js";
import { CreateEventSchema } from "../schemas/event.js";
import { createEventService } from "../services/event.js";
import { createParticipantService } from "../services/participant.js";
import { createOrganizerClaim } from "../services/organizerClaim.js";
import { AddressNotFoundError as BusinessAddressNotFoundError } from "../types/errors.js";
import { shortCodeOf } from "../utils/id.js";
import { MAX_ORIGINS, ToolInputError } from "./findMeetingSpot.js";

export const CreateMeetupInput = z.object({
  title: z.string().min(1).max(100).describe("Short name for the meetup, e.g. 'Friday coffee'"),
  people: z
    .array(
      z.object({
        name: z.string().min(1).max(50),
        address: z
          .string()
          .min(1)
          .max(255)
          .describe("Where this person starts: address, station or neighborhood"),
      })
    )
    .min(2)
    .max(MAX_ORIGINS)
    .describe("Everyone meeting, 2 to 10 people"),
  meetingTime: z.iso
    .datetime({ offset: true })
    .optional()
    .describe("When, as ISO 8601 with offset, e.g. 2026-12-12T19:00:00-05:00"),
  timeZone: z.string().max(64).optional().describe("IANA time zone, e.g. America/New_York"),
});

export type CreateMeetupArgs = z.infer<typeof CreateMeetupInput>;

export interface MeetupLinks {
  shareUrl: string;
  organizerUrl: string;
  people: { name: string; address: string }[];
  howToUse: string;
}

/**
 * Creates the meeting, adds everyone, and makes a one-time organizer link.
 * If an address cannot be found, the half-made meeting is deleted again.
 * @param db - Prisma client
 * @param args - Validated tool input
 * @returns Share link, organizer link and the resolved people
 * @throws ToolInputError when an address cannot be found
 */
export async function createMeetup(db: PrismaClient, args: CreateMeetupArgs): Promise<MeetupLinks> {
  const eventInput = CreateEventSchema.safeParse({
    title: args.title,
    meetingTime: args.meetingTime ? new Date(args.meetingTime).toISOString() : undefined,
    meetingTimeZone: args.meetingTime ? args.timeZone : undefined,
    mapProvider: "google",
  });
  if (!eventInput.success) {
    throw new ToolInputError(eventInput.error.issues.map((i) => i.message).join("; "));
  }
  const participants = createParticipantService(db);
  const { event } = await createEventService(db).createEvent(eventInput.data);

  const people: MeetupLinks["people"] = [];
  try {
    for (const person of args.people) {
      const { participant } = await participants.addParticipant(event.id, person);
      people.push({
        name: participant.name,
        address: participant.formattedAddress ?? person.address,
      });
    }
  } catch (err) {
    await db.event.delete({ where: { id: event.id } });
    if (err instanceof BusinessAddressNotFoundError) {
      const person = args.people[people.length];
      throw new ToolInputError(
        `Could not find the address "${person?.address ?? ""}" for ${person?.name ?? "someone"}.`
      );
    }
    throw err;
  }

  const code = await createOrganizerClaim(db, event.id);
  return {
    shareUrl: `${config.PUBLIC_WEB_URL}/m/${shortCodeOf(event.id)}`,
    organizerUrl: `${config.PUBLIC_WEB_URL}/meet/${event.id}/claim#${code}`,
    people,
    howToUse:
      "Send shareUrl to the group: each person can open it, see travel times and vote. " +
      "Give organizerUrl only to the person who asked; it works once and makes them " +
      "the organizer who can lock in the final place. It expires in 7 days.",
  };
}
