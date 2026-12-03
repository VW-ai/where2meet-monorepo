import { create } from 'zustand';
import { trackEvent } from '@/lib/analytics/events';

// What asked for the "save this plan" prompt: a moment that shows the plan is worth keeping.
// vote: a second like in one visit. pick: the organizer picked the place.
// return: the person came back to a plan they first opened earlier.
// Joining, adding a start or a single like comes too early.
export type NudgeTrigger = 'vote' | 'pick' | 'return';
const SNOOZE_KEY = 'w2m-sign-in-nudge-snoozed-until';
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
export const LIKES_BEFORE_NUDGE = 2;

const VISITS_KEY = 'w2m-plan-first-seen';
const RETURN_AFTER_MS = 60 * 60 * 1000;
const MAX_REMEMBERED_PLANS = 50;

// pending: asked for, waiting for the page to be free. Shown once per visit.
type NudgePhase =
  | { status: 'idle' }
  | { status: 'pending'; trigger: NudgeTrigger }
  | { status: 'open'; trigger: NudgeTrigger }
  | { status: 'done' };

interface NudgeState {
  phase: NudgePhase;
  likes: number;
  request: (trigger: NudgeTrigger) => void;
  show: () => void;
  dismiss: () => void;
  signedIn: () => void;
}

function readSnoozedUntil(): number {
  try {
    return Number(window.localStorage.getItem(SNOOZE_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function isNudgeSnoozed(now = Date.now()): boolean {
  return readSnoozedUntil() > now;
}

function snooze(now = Date.now()) {
  try {
    window.localStorage.setItem(SNOOZE_KEY, String(now + SNOOZE_MS));
  } catch {
    // Private mode: it just asks again next visit
  }
}

export const useSignInNudge = create<NudgeState>((set, get) => ({
  phase: { status: 'idle' },
  likes: 0,
  // The first request of a visit wins; later ones are ignored
  request: (trigger) => {
    if (trigger === 'vote') {
      const likes = get().likes + 1;
      set({ likes });
      if (likes < LIKES_BEFORE_NUDGE) return;
    }
    if (get().phase.status !== 'idle' || isNudgeSnoozed()) return;
    set({ phase: { status: 'pending', trigger } });
  },
  show: () => {
    const { phase } = get();
    if (phase.status !== 'pending') return;
    set({ phase: { status: 'open', trigger: phase.trigger } });
    trackEvent('nudge_shown', { trigger: phase.trigger });
  },
  dismiss: () => {
    const { phase } = get();
    if (phase.status !== 'open') return;
    snooze();
    set({ phase: { status: 'done' } });
    trackEvent('nudge_dismissed', { trigger: phase.trigger });
  },
  signedIn: () => {
    const { phase } = get();
    if (phase.status !== 'open') return;
    set({ phase: { status: 'done' } });
    trackEvent('nudge_signed_in', { trigger: phase.trigger });
  },
}));

// Call right after a key action on a meeting page
export const requestSignInNudge = (trigger: NudgeTrigger) =>
  useSignInNudge.getState().request(trigger);

function readFirstSeen(): Record<string, number> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(VISITS_KEY) ?? '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, number] => Number.isFinite(entry[1]))
    );
  } catch {
    return {};
  }
}

/**
 * Notes the first time this device opened the plan, and asks for the prompt when the person
 * comes back to it later: coming back is when an account that keeps the plan pays off.
 */
export function noteMeetingVisit(eventId: string, now = Date.now()) {
  const seen = readFirstSeen();
  const first = seen[eventId];
  if (first === undefined) {
    const kept = Object.entries(seen)
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_REMEMBERED_PLANS - 1);
    try {
      window.localStorage.setItem(
        VISITS_KEY,
        JSON.stringify(Object.fromEntries([...kept, [eventId, now]]))
      );
    } catch {
      // Private mode: every visit looks like the first
    }
    return;
  }
  if (now - first >= RETURN_AFTER_MS) requestSignInNudge('return');
}
