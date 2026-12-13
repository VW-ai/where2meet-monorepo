/** A Google Maps link that works before any live place details arrive. */
export function mapsUrl(place: { label: string; placeId: string }): string {
  const params = new URLSearchParams({
    api: '1',
    query: place.label,
    query_place_id: place.placeId,
  });
  return `https://www.google.com/maps/search/?${params}`;
}
