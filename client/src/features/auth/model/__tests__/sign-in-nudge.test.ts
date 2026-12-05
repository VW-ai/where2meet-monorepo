import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/analytics/events', () => ({ trackEvent: vi.fn() }));

import { trackEvent } from '@/lib/analytics/events';
import {
  isNudgeSnoozed,
  noteMeetingVisit,
  requestSignInNudge,
  useSignInNudge,
} from '../sign-in-nudge';

const store = () => useSignInNudge.getState();

describe('sign-in nudge', () => {
  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => items.get(key) ?? null,
        setItem: (key: string, value: string) => items.set(key, value),
      },
    });
    useSignInNudge.setState({ phase: { status: 'idle' }, likes: 0 });
    vi.mocked(trackEvent).mockClear();
  });

  it('shows once per visit for the first trigger, and a dismiss snoozes it for a week', () => {
    requestSignInNudge('vote');
    requestSignInNudge('vote');
    requestSignInNudge('pick');
    store().show();
    expect(store().phase).toEqual({ status: 'open', trigger: 'vote' });

    store().dismiss();
    expect(trackEvent).toHaveBeenCalledWith('nudge_dismissed', { trigger: 'vote' });
    expect(isNudgeSnoozed()).toBe(true);
    expect(isNudgeSnoozed(Date.now() + 8 * 24 * 60 * 60 * 1000)).toBe(false);

    // Next visit, still snoozed
    useSignInNudge.setState({ phase: { status: 'idle' } });
    requestSignInNudge('pick');
    expect(store().phase).toEqual({ status: 'idle' });
  });

  it('waits for a second like', () => {
    requestSignInNudge('vote');
    expect(store().phase).toEqual({ status: 'idle' });
    requestSignInNudge('vote');
    expect(store().phase).toEqual({ status: 'pending', trigger: 'vote' });
  });

  it('asks when the person comes back to a plan an hour or more later', () => {
    const hour = 60 * 60 * 1000;
    noteMeetingVisit('evt_1_a', 0);
    noteMeetingVisit('evt_1_a', hour - 1);
    expect(store().phase).toEqual({ status: 'idle' });

    noteMeetingVisit('evt_2_b', 0);
    noteMeetingVisit('evt_1_a', hour);
    expect(store().phase).toEqual({ status: 'pending', trigger: 'return' });
  });
});
