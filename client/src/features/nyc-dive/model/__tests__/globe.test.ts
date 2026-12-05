import { describe, expect, it } from 'vitest';
import {
  fromHome,
  HOME,
  isLand,
  latLngOfLocal,
  localOf,
  turnToTop,
  viewCenter,
} from '../../ui/globe';

const RAILAY = { lat: 8.01159, lng: 98.83753 };
const EIFFEL = { lat: 48.85837, lng: 2.29448 };
const RIO = { lat: -22.95192, lng: -43.21049 };
const KYOTO = { lat: 34.96714, lng: 135.77267 };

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

  // Bug: the globe walked a fixed bearing per round, so Railay Beach was pinned in the Atlantic.
  it('pins an answer where it really is on the globe', () => {
    for (const place of [RAILAY, EIFFEL]) {
      const { bearing, arc } = fromHome(place);
      const pinned = latLngOfLocal(...localOf(bearing, arc));
      expect(pinned.lat).toBeCloseTo(place.lat, 6);
      expect(pinned.lng).toBeCloseTo(place.lng, 6);
    }
  });

  // Bug: seen from above home, the summary hid every pin more than a quarter of the world away.
  it('turns the summary so home and pins round the world face the camera', () => {
    const pins = [RAILAY, EIFFEL, RIO, KYOTO].map(fromHome);
    const turn = turnToTop(viewCenter(pins));
    expect(turn([0, 1, 0])[1]).toBeGreaterThan(0);
    for (const { bearing, arc } of pins) expect(turn(localOf(bearing, arc))[1]).toBeGreaterThan(0);
  });
});
