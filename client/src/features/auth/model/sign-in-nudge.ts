import { create } from 'zustand';
import { trackEvent } from '@/lib/analytics/events';

/** What brought the dialog up: a tap on a blurred photo, or locking a place while signed out. */
export type NudgeTrigger = 'photos' | 'lock_in';

interface OpenNudge {
  trigger: NudgeTrigger;
  /** Runs once the person has answered, whichever way they answered. */
  then?: () => void;
}

interface NudgeState {
  nudge: OpenNudge | null;
  open: (trigger: NudgeTrigger, then?: () => void) => void;
  dismiss: () => void;
  signedIn: () => void;
}

export const useSignInNudge = create<NudgeState>((set, get) => {
  const close = (event: string) => {
    const { nudge } = get();
    if (!nudge) return;
    set({ nudge: null });
    trackEvent(event, { trigger: nudge.trigger });
    nudge.then?.();
  };
  return {
    nudge: null,
    open: (trigger, then) => {
      set({ nudge: { trigger, then } });
      trackEvent('nudge_shown', { trigger });
    },
    dismiss: () => close('nudge_dismissed'),
    signedIn: () => close('nudge_signed_in'),
  };
});
