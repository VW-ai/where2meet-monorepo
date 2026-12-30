import { create } from 'zustand';
import { useAuthStore } from '@/features/auth/model/auth-store';

// The second different search blurs the place photos until the person signs in.
export const SEARCHES_BEFORE_BLUR = 2;
const SEARCHES_KEY = 'w2m-place-searches';

function readSearches(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(SEARCHES_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((query) => typeof query === 'string') : [];
  } catch {
    return [];
  }
}

interface PhotoGateState {
  searches: string[];
  load: () => void;
  /** Call for searches the person makes, not for ones the page runs by itself. */
  noteSearch: (query: string) => void;
}

export const usePhotoGate = create<PhotoGateState>((set, get) => ({
  searches: [],
  load: () => set({ searches: readSearches() }),
  // Only signed-out searches count. Repeating a search, or moving the search circle, does not count again
  noteSearch: (rawQuery) => {
    if (useAuthStore.getState().isAuthenticated) return;
    const query = rawQuery.trim().toLowerCase();
    // A search can run before the page has loaded what earlier visits stored
    const searches = get().searches.length > 0 ? get().searches : readSearches();
    if (!query || searches.includes(query) || searches.length >= SEARCHES_BEFORE_BLUR) return;
    const next = [...searches, query];
    set({ searches: next });
    try {
      window.localStorage.setItem(SEARCHES_KEY, JSON.stringify(next));
    } catch {
      // Private mode: the count starts over on the next visit
    }
  },
}));

export function usePhotosLocked(): boolean {
  const searchedEnough = usePhotoGate((state) => state.searches.length >= SEARCHES_BEFORE_BLUR);
  const signedOut = useAuthStore((state) => state.isAuthInitialized && !state.isAuthenticated);
  return searchedEnough && signedOut;
}
