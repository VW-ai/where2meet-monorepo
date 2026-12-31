/**
 * Events API
 *
 * Status: MIGRATED to backend (Milestone 2, Publish/Unpublish in Milestone 6)
 * Calls backend directly at http://localhost:3000
 */

import { Event, CreateEventDTO, UpdateEventDTO } from '@/entities';
import { ParticipantResponse } from '@/entities/participant/types';
import { parseEventParticipants, parseParticipant } from '@/entities/participant/parse';
import { backendCall } from './client';

/** The token this browser holds for a meeting, or null for someone who has not joined. */
export const viewerToken = (id: string) =>
  localStorage.getItem(`organizer_token_${id}`) ?? localStorage.getItem(`participant_token_${id}`);

export const eventsApi = {
  create: (data: CreateEventDTO) =>
    backendCall<Event>('/api/events', {
      method: 'POST',
      body: JSON.stringify(data),
    }).then(parseEventParticipants),

  get: (id: string, init?: RequestInit) =>
    backendCall<Event>(`/api/events/${id}`, init).then(parseEventParticipants),

  /** The event as this browser may see it: full starting points only for people who joined. */
  getAsViewer: (id: string) => {
    const token = viewerToken(id);
    return eventsApi.get(id, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
  },

  resolveShortCode: (code: string, init?: RequestInit) =>
    backendCall<{ id: string }>(`/api/events/short/${code}`, init).then(({ id }) => id),

  update: (id: string, data: UpdateEventDTO, token: string) =>
    backendCall<Event>(`/api/events/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    }).then(parseEventParticipants),

  delete: (id: string, token: string) =>
    backendCall<{ success: true; message: string }>(`/api/events/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),

  /**
   * Publish an event with a selected venue
   * Validates venue via Google Places API before publishing
   */
  publish: (id: string, venueId: string, token: string) =>
    backendCall<Event>(`/api/events/${id}/publish`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ venueId }),
    }).then(parseEventParticipants),

  /**
   * Unpublish an event to allow further modifications
   */
  unpublish: (id: string, token: string) =>
    backendCall<Event>(`/api/events/${id}/publish`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }).then(parseEventParticipants),

  /**
   * Get the current participant's information for this event
   * Returns participant details with isOrganizer flag for role detection
   */
  /** Spends a one-time organizer link (made by an AI agent) for a fresh organizer token. */
  claimOrganizer: (id: string, code: string) =>
    backendCall<{ participantToken: string; organizerParticipantId: string }>(
      `/api/events/${id}/organizer-claim`,
      { method: 'POST', body: JSON.stringify({ code }) }
    ),

  getMe: (id: string, token: string) =>
    backendCall<ParticipantResponse>(`/api/events/${id}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then(parseParticipant),
};
