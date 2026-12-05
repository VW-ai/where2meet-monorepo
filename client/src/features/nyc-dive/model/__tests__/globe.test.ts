import { describe, expect, it } from 'vitest';
import { HOME, isLand, latLngOfLocal } from '../../ui/globe';

describe('world walk globe', () => {
  it('reads land and sea from the bundled mask', () => {
    expect(isLand(48.86, 2.35)).toBe(true);
    expect(isLand(-15.8, -47.9)).toBe(true);
    expect(isLand(30, -40)).toBe(false);
    expect(isLand(0, -150)).toBe(false);
  });

  it('puts home at the top of the walk frame, east to +x and north to -z', () => {
    const home = latLngOfLocal(0, 1, 0);
    expect(home.lat).toBeCloseTo(HOME.lat, 6);
    expect(home.lng).toBeCloseTo(HOME.lng, 6);
    expect(latLngOfLocal(0.1, 1, 0).lng).toBeGreaterThan(HOME.lng);
    expect(latLngOfLocal(0, 1, -0.1).lat).toBeGreaterThan(HOME.lat);
  });
});
