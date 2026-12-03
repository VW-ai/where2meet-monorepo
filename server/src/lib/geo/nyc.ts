import type { GeoPoint } from "../places/types.js";

const NYC_ROUGH_BOX = { south: 40.49, north: 40.92, west: -74.26, east: -73.7 };
const NY_ADDRESS = /,\s*NY\s+\d{5}\b/;

export function inNyc({ lat, lng }: GeoPoint, address: string): boolean {
  return (
    NY_ADDRESS.test(address) &&
    lat >= NYC_ROUGH_BOX.south &&
    lat <= NYC_ROUGH_BOX.north &&
    lng >= NYC_ROUGH_BOX.west &&
    lng <= NYC_ROUGH_BOX.east
  );
}
