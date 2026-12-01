import { isPlaceId, type ThemePlace } from './themes';

/** A place on a theme map: one of ours, or a visitor's suggestion an admin approved. */
export interface MapPlace extends ThemePlace {
  community: boolean;
}

/** The longest note a visitor can write, as the API enforces. */
export const NOTE_MAX = 280;

/**
 * The API's approved suggestions as map places, after ours. A row that is malformed, or a
 * place the theme already lists, is skipped, so a curated card never shows twice.
 */
export function mergePlaces(curated: readonly ThemePlace[], rows: readonly unknown[]): MapPlace[] {
  const seen = new Set(curated.map((place) => place.placeId));
  const community = rows.flatMap((row): MapPlace[] => {
    if (typeof row !== 'object' || row === null) return [];
    const { placeId, label, note } = row as Record<string, unknown>;
    if (typeof placeId !== 'string' || !isPlaceId(placeId) || seen.has(placeId)) return [];
    if (typeof label !== 'string' || !label.trim() || typeof note !== 'string') return [];
    seen.add(placeId);
    return [{ placeId, label: label.trim(), note: note.trim(), tags: [], community: true }];
  });
  return [...curated.map((place) => ({ ...place, community: false })), ...community];
}
