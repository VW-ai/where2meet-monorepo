import 'server-only';
import { mergePlaces, type MapPlace } from '../model/community';
import type { LiveTheme } from '../model/themes';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
/** An approval reaches the map within five minutes, as the API caches the list that long. */
const REVALIDATE_SECONDS = 300;
const TIMEOUT_MS = 5000;

/**
 * The theme's places with the visitor suggestions an admin approved. A failed or slow API
 * leaves only our own places, so the map still renders.
 */
export async function loadMapPlaces(theme: LiveTheme): Promise<MapPlace[]> {
  let rows: unknown[] = [];
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/theme-submissions?theme=${encodeURIComponent(theme.slug)}`,
      { next: { revalidate: REVALIDATE_SECONDS }, signal: AbortSignal.timeout(TIMEOUT_MS) }
    );
    if (!response.ok) throw new Error(`status ${response.status}`);
    const body: unknown = await response.json();
    const places = (body as { places?: unknown } | null)?.places;
    if (!Array.isArray(places)) throw new Error('the body has no places list');
    rows = places;
  } catch (error) {
    console.error(`[nyc-map] Visitor places (${theme.slug}) could not load:`, error);
  }
  return mergePlaces(theme.places, rows);
}
