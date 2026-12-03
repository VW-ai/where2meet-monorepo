import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_RECENT_PLANS, readRecentPlans, rememberPlan } from '../recent-plans';

describe('recent plans', () => {
  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => items.get(key) ?? null,
        setItem: (key: string, value: string) => items.set(key, value),
      },
    });
  });

  it('lists the last opened plan first, once, and keeps only the newest few', () => {
    rememberPlan({ id: 'evt_1_a', title: 'coffee', meetingTime: null }, 1);
    rememberPlan({ id: 'evt_2_b', title: 'Group dinner', meetingTime: '2026-12-05T00:00:00Z' }, 2);
    rememberPlan({ id: 'evt_1_a', title: 'coffee', meetingTime: null }, 3);
    expect(readRecentPlans().map((p) => [p.id, p.openedAt])).toEqual([
      ['evt_1_a', 3],
      ['evt_2_b', 2],
    ]);

    for (let i = 0; i < MAX_RECENT_PLANS + 2; i++) {
      rememberPlan({ id: `evt_9_${i}`, title: `plan ${i}` }, 10 + i);
    }
    expect(readRecentPlans()).toHaveLength(MAX_RECENT_PLANS);
  });

  it('ignores storage it cannot read', () => {
    window.localStorage.setItem('w2m-recent-plans', '{not json');
    expect(readRecentPlans()).toEqual([]);
  });
});
