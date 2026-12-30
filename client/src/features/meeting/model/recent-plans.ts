/**
 * Meetings opened on this device, newest first, so someone who never signed in can get back
 * to a plan: an invitee who only looked, or an organizer who left the page.
 */
export interface RecentPlan {
  id: string;
  title: string;
  /** When the meeting happens, if it has a time */
  meetingTime: string | null;
  openedAt: number;
}

const KEY = 'w2m-recent-plans';
export const MAX_RECENT_PLANS = 6;

export function readRecentPlans(): RecentPlan[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isRecentPlan) : [];
  } catch {
    return [];
  }
}

const JUST_NOW_MS = 24 * 60 * 60 * 1000;

/** The meeting someone had open in the last day, which they may be looking for. */
export function lastPlan(now = Date.now()): RecentPlan | null {
  const [plan] = readRecentPlans();
  return plan && now - plan.openedAt < JUST_NOW_MS ? plan : null;
}

export function rememberPlan(
  event: { id: string; title: string; meetingTime?: string | null },
  now = Date.now()
) {
  const plan: RecentPlan = {
    id: event.id,
    title: event.title,
    meetingTime: event.meetingTime ?? null,
    openedAt: now,
  };
  const plans = [plan, ...readRecentPlans().filter((p) => p.id !== event.id)];
  try {
    window.localStorage.setItem(KEY, JSON.stringify(plans.slice(0, MAX_RECENT_PLANS)));
  } catch {
    // Private mode or full storage: the plan is just not listed later
  }
}

export function forgetPlan(id: string) {
  try {
    const plans = readRecentPlans().filter((plan) => plan.id !== id);
    window.localStorage.setItem(KEY, JSON.stringify(plans));
  } catch {
    // Storage refused: the list keeps a meeting that no longer opens
  }
}

function isRecentPlan(value: unknown): value is RecentPlan {
  if (typeof value !== 'object' || value === null) return false;
  const plan = value as Record<string, unknown>;
  return (
    typeof plan.id === 'string' &&
    typeof plan.title === 'string' &&
    typeof plan.openedAt === 'number' &&
    (plan.meetingTime === null || typeof plan.meetingTime === 'string')
  );
}
