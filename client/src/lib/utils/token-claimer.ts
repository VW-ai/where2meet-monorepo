import { userClient } from '@/features/user/api';
import { APIError } from '@/lib/api/client';

export interface UnclaimedToken {
  eventId: string;
  tokenType: 'organizer' | 'participant';
  token: string;
}

export interface ClaimResult {
  success: boolean;
  claimed: number;
  failed: number;
  errors: Array<{ eventId: string; error: string }>;
}

// Holds the token there is nothing left to save for. The token itself stays, because this browser
// still needs it to act as that person on the meeting page.
const claimedKey = (eventId: string) => `claimed_token_${eventId}`;

function markClaimed(eventId: string, token: string) {
  localStorage.setItem(claimedKey(eventId), token);
}

// The plan is gone (404), the person was removed from it (403), or another account already saved
// them (409). Trying again cannot work.
const isFinal = (error: unknown) =>
  error instanceof APIError && [403, 404, 409].includes(error.status);

/** Saves one plan to the signed-in account. */
export async function claimPlan({ eventId, token }: Pick<UnclaimedToken, 'eventId' | 'token'>) {
  try {
    await userClient.claimEvent({ eventId, participantToken: token });
  } catch (error) {
    if (isFinal(error)) markClaimed(eventId, token);
    throw error;
  }
  markClaimed(eventId, token);
}

const TOKEN_KEYS = [
  { prefix: 'organizer_token_', tokenType: 'organizer' },
  { prefix: 'participant_token_', tokenType: 'participant' },
] as const;

/**
 * Finds plans this browser can act in that no account has saved yet, one token per plan.
 * An account links to a plan once, so an organizer's token wins over a participant's.
 */
export function scanLocalStorageForTokens(): UnclaimedToken[] {
  // SSR check
  if (typeof window === 'undefined') {
    return [];
  }

  const found = new Map<string, UnclaimedToken>();

  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) ?? '');
    for (const { prefix, tokenType } of TOKEN_KEYS) {
      for (const key of keys) {
        if (!key.startsWith(prefix)) continue;
        const eventId = key.slice(prefix.length);
        const token = localStorage.getItem(key);
        // The backend takes pt_ tokens, 67 characters long, from organizers and participants
        if (!token || !token.startsWith('pt_') || token.length !== 67) {
          console.warn(`[Token Scanner] Invalid token format for ${eventId}, skipping`);
          continue;
        }
        if (!found.has(eventId)) found.set(eventId, { eventId, tokenType, token });
      }
    }
    return [...found.values()].filter(
      ({ eventId, token }) => localStorage.getItem(claimedKey(eventId)) !== token
    );
  } catch (error) {
    console.error('Error scanning localStorage for tokens:', error);
    return [];
  }
}

/**
 * Removes obsolete organizer tokens (ot_ prefix) from localStorage
 * These are from an old backend version and are no longer valid
 *
 * IMPORTANT: Only removes tokens with ot_ prefix, not pt_ prefix
 */
export function cleanupObsoleteTokens(): number {
  if (typeof window === 'undefined') {
    return 0;
  }

  let cleaned = 0;

  try {
    const keysToRemove: string[] = [];

    // Find organizer_token_ keys that have obsolete ot_ prefix
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('organizer_token_')) {
        const token = localStorage.getItem(key);

        // Only remove if token has ot_ prefix (old format)
        // Keep tokens with pt_ prefix (new format - valid)
        if (token && token.startsWith('ot_')) {
          keysToRemove.push(key);
          // Also remove associated participant ID
          const eventId = key.replace('organizer_token_', '');
          keysToRemove.push(`organizer_participant_id_${eventId}`);
        }
      }
    }

    // Remove them
    keysToRemove.forEach((key) => {
      localStorage.removeItem(key);
      cleaned++;
    });

    if (cleaned > 0) {
      console.warn(`[Token Cleanup] Removed ${cleaned} obsolete ot_ tokens from localStorage`);
    }
  } catch (error) {
    console.error('Error cleaning up obsolete tokens:', error);
  }

  return cleaned;
}

/**
 * Claims all provided tokens and marks them as saved
 * Handles partial failures gracefully
 */
export async function claimAllTokens(tokens: UnclaimedToken[]): Promise<ClaimResult> {
  if (tokens.length === 0) {
    return { success: true, claimed: 0, failed: 0, errors: [] };
  }

  const results = await Promise.allSettled(
    tokens.map(async (token) => {
      try {
        await claimPlan(token);

        return { success: true, eventId: token.eventId };
      } catch (error) {
        return {
          success: false,
          eventId: token.eventId,
          error: error instanceof Error ? error.message : 'Unknown error',
        };
      }
    })
  );

  // Aggregate results
  let claimed = 0;
  let failed = 0;
  const errors: Array<{ eventId: string; error: string }> = [];

  results.forEach((result, index) => {
    if (result.status === 'fulfilled' && result.value.success) {
      claimed++;
    } else {
      failed++;
      const errorMessage =
        result.status === 'fulfilled'
          ? result.value.error
          : result.reason?.message || 'Unknown error';
      errors.push({ eventId: tokens[index].eventId, error: errorMessage });
    }
  });

  return {
    success: failed === 0,
    claimed,
    failed,
    errors,
  };
}
