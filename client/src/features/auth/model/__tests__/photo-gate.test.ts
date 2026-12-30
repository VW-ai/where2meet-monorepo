import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../auth-store';
import { usePhotoGate } from '../photo-gate';

const note = (query: string) => usePhotoGate.getState().noteSearch(query);
const searches = () => usePhotoGate.getState().searches;

describe('photo gate', () => {
  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => items.get(key) ?? null,
        setItem: (key: string, value: string) => items.set(key, value),
      },
    });
    usePhotoGate.setState({ searches: [] });
    useAuthStore.setState({ isAuthenticated: false });
  });

  it('counts different searches, not repeats or blanks', () => {
    note('cafe');
    note(' Cafe ');
    note('');
    expect(searches()).toEqual(['cafe']);
    note('bar');
    expect(searches()).toEqual(['cafe', 'bar']);
  });

  it('adds to earlier visits even when the search runs before they load', () => {
    note('cafe');
    usePhotoGate.setState({ searches: [] });
    note('bar');
    expect(searches()).toEqual(['cafe', 'bar']);
  });

  it('does not count searches made while signed in', () => {
    useAuthStore.setState({ isAuthenticated: true });
    note('cafe');
    expect(searches()).toEqual([]);
  });
});
