import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/features/user/api', () => ({ userClient: { claimEvent: vi.fn() } }));

import { userClient } from '@/features/user/api';
import { APIError } from '@/lib/api/client';
import { claimAllTokens, scanLocalStorageForTokens } from '../token-claimer';

const token = (letter: string) => `pt_${letter.repeat(64)}`;
let items: Map<string, string>;

describe('claiming plans for an account', () => {
  beforeEach(() => {
    items = new Map();
    const localStorage = {
      get length() {
        return items.size;
      },
      key: (i: number) => [...items.keys()][i] ?? null,
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
      removeItem: (key: string) => items.delete(key),
    };
    vi.stubGlobal('window', { localStorage });
    vi.stubGlobal('localStorage', localStorage);
    vi.mocked(userClient.claimEvent)
      .mockReset()
      .mockResolvedValue(undefined as never);
  });

  it('finds the plans someone organizes, once each, ahead of their participant token', () => {
    items.set('participant_token_evt_1', token('a'));
    items.set('organizer_token_evt_1', token('b'));
    items.set('participant_token_evt_2', token('c'));
    expect(scanLocalStorageForTokens()).toEqual([
      { eventId: 'evt_1', tokenType: 'organizer', token: token('b') },
      { eventId: 'evt_2', tokenType: 'participant', token: token('c') },
    ]);
  });

  it('keeps the token so the person stays in the plan, and does not offer it again', async () => {
    items.set('participant_token_evt_1', token('a'));
    items.set('participant_id_evt_1', 'p1');
    await claimAllTokens(scanLocalStorageForTokens());
    expect(items.get('participant_token_evt_1')).toBe(token('a'));
    expect(items.get('participant_id_evt_1')).toBe('p1');
    expect(scanLocalStorageForTokens()).toEqual([]);

    // Left and joined again as someone new
    items.set('participant_token_evt_1', token('d'));
    expect(scanLocalStorageForTokens()).toHaveLength(1);
  });

  it('offers a plan again when saving it failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    items.set('organizer_token_evt_1', token('a'));
    vi.mocked(userClient.claimEvent).mockRejectedValue(new Error('down'));
    expect((await claimAllTokens(scanLocalStorageForTokens())).failed).toBe(1);
    expect(scanLocalStorageForTokens()).toHaveLength(1);
  });

  it.each([403, 404, 409])(
    'stops offering a plan the server can never save (%i)',
    async (status) => {
      items.set('organizer_token_evt_1', token('a'));
      vi.mocked(userClient.claimEvent).mockRejectedValue(new APIError(status, 'NO', 'no'));
      expect((await claimAllTokens(scanLocalStorageForTokens())).failed).toBe(1);
      expect(scanLocalStorageForTokens()).toEqual([]);
    }
  );
});
