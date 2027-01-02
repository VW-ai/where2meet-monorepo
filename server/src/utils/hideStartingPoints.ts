/**
 * What someone who has not joined may see of where people start.
 * @module utils/hideStartingPoints
 */

import { Prisma } from "@prisma/client";
import type { EventWithParticipants } from "../repositories/event.js";

/** About 1 km. Snapping to a fixed grid means asking again never narrows the point down. */
const AREA_GRID_DEGREES = 0.01;
const snapToArea = (degrees: Prisma.Decimal | null) =>
  degrees && new Prisma.Decimal(degrees).toNearest(AREA_GRID_DEGREES);

/**
 * The event as someone who has the link but has not joined may see it: each starting
 * point becomes its area.
 */
export function hideStartingPoints(event: EventWithParticipants): EventWithParticipants {
  return {
    ...event,
    participants: event.participants.map((person) => ({
      ...person,
      address: person.area,
      formattedAddress: null,
      lat: snapToArea(person.lat),
      lng: snapToArea(person.lng),
    })),
  };
}
