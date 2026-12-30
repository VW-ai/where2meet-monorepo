import { create } from 'zustand';
import { trackEvent } from '@/lib/analytics/events';

// The sign-in dialog on a meeting page. Tapping a blurred place photo opens it.
interface NudgeState {
  isOpen: boolean;
  open: () => void;
  dismiss: () => void;
  signedIn: () => void;
}

const TRIGGER = { trigger: 'photos' };

export const useSignInNudge = create<NudgeState>((set) => ({
  isOpen: false,
  open: () => {
    set({ isOpen: true });
    trackEvent('nudge_shown', TRIGGER);
  },
  dismiss: () => {
    set({ isOpen: false });
    trackEvent('nudge_dismissed', TRIGGER);
  },
  signedIn: () => {
    set({ isOpen: false });
    trackEvent('nudge_signed_in', TRIGGER);
  },
}));
