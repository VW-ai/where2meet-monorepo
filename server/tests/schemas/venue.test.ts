import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { SearchVenuesSchema } from "../../src/schemas/venue.js";

const MIN_RADIUS = 100;
const MAX_RADIUS = 50000;

function search(searchRadius: number) {
  return SearchVenuesSchema.safeParse({
    center: { lat: 40.73, lng: -73.99 },
    searchRadius,
    query: "coffee",
  });
}

describe("SearchVenuesSchema searchRadius", () => {
  // The radius slider sends floats such as 1234.5
  it("#10: any radius in 100-50000 m, float or not, becomes the nearest whole meter; any other is rejected", () => {
    const radii = fc.oneof(
      fc.double({ min: MIN_RADIUS, max: MAX_RADIUS, noNaN: true }),
      fc.double()
    );
    fc.assert(
      fc.property(radii, (radius) => {
        const result = search(radius);
        if (!(radius >= MIN_RADIUS && radius <= MAX_RADIUS)) {
          expect(result.success).toBe(false);
          return;
        }
        expect(result.success).toBe(true);
        if (!result.success) return;
        const parsed = result.data.searchRadius;
        expect(Number.isInteger(parsed)).toBe(true);
        expect(parsed).toBeGreaterThanOrEqual(MIN_RADIUS);
        expect(parsed).toBeLessThanOrEqual(MAX_RADIUS);
        expect(Math.abs(parsed - radius)).toBeLessThanOrEqual(0.5);
      })
    );
  });
});
