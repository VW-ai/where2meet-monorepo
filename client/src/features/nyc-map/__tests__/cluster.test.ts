import { describe, expect, it } from 'vitest';
import {
  CLUSTER_RADIUS,
  clusterPoints,
  fitCamera,
  type GeoPoint,
  type MapMarker,
} from '../lib/cluster';

// Real spots: four Central Park ponds sit within about 3 km, the others far apart.
const pond = { id: 'pond', lat: 40.7661, lng: -73.9746 };
const conservatory = { id: 'conservatory', lat: 40.7743, lng: -73.9672 };
const lake = { id: 'lake', lat: 40.7766, lng: -73.9712 };
const harlemMeer = { id: 'harlem-meer', lat: 40.7965, lng: -73.9519 };
const prospect = { id: 'prospect', lat: 40.6551, lng: -73.9696 };
const flushing = { id: 'flushing', lat: 40.7397, lng: -73.8408 };
const centralPark = [pond, conservatory, lake, harlemMeer];

const ids = (markers: MapMarker[]) =>
  markers.map((marker) =>
    marker.kind === 'pin' ? marker.point.id : marker.points.map((point) => point.id)
  );

describe('clusterPoints', () => {
  it('groups pins that overlap and leaves distant ones single', () => {
    expect(ids(clusterPoints([...centralPark, prospect, flushing], 12))).toEqual([
      ['pond', 'conservatory', 'lake'],
      'harlem-meer',
      'prospect',
      'flushing',
    ]);
  });

  it('returns one pin per place when none overlap', () => {
    expect(ids(clusterPoints([pond, prospect, flushing], 12))).toEqual([
      'pond',
      'prospect',
      'flushing',
    ]);
  });

  it('puts every place in one bubble, centered among them, when zoomed out', () => {
    const [marker, ...rest] = clusterPoints([...centralPark, prospect, flushing], 8);
    expect(rest).toEqual([]);
    expect(marker.kind).toBe('cluster');
    if (marker.kind !== 'cluster') return;
    expect(marker.points).toHaveLength(6);
    expect(marker.lat).toBeGreaterThan(prospect.lat);
    expect(marker.lat).toBeLessThan(harlemMeer.lat);
    expect(marker.lng).toBeGreaterThan(pond.lng);
    expect(marker.lng).toBeLessThan(flushing.lng);
  });

  it('splits a bubble apart as the zoom grows', () => {
    const counts = [11, 13, 15].map((zoom) => clusterPoints(centralPark, zoom).length);
    expect(counts).toEqual([1, 3, 4]);
  });

  it('leaves no two markers overlapping, even along a chain of close places', () => {
    const zoom = 12;
    const pxPerDegree = (256 * 2 ** zoom) / 360;
    // Seven places on one street, each 30 px from the next.
    const chain = Array.from({ length: 7 }, (_, i) => ({
      id: `p${i}`,
      lat: 40.7,
      lng: -74 + (i * 30) / pxPerDegree,
    }));
    const xs = clusterPoints(chain, zoom).map((marker) =>
      marker.kind === 'pin' ? marker.point.lng : marker.lng
    );
    for (let i = 1; i < xs.length; i++) {
      expect((xs[i] - xs[i - 1]) * pxPerDegree).toBeGreaterThanOrEqual(CLUSTER_RADIUS);
    }
  });

  it('keeps places that share a spot together at any zoom', () => {
    const twin: GeoPoint = { ...pond, id: 'pond-twin' };
    expect(ids(clusterPoints([pond, twin], 22))).toEqual([['pond', 'pond-twin']]);
  });
});

describe('fitCamera', () => {
  const view = { width: 390, height: 800 };
  const padding = { top: 150, right: 32, bottom: 88, left: 32 };

  it('zooms far enough that the members no longer overlap', () => {
    const members = [pond, conservatory, lake];
    const { zoom } = fitCamera(members, view, padding, 18);
    expect(zoom).toBeGreaterThan(11);
    expect(clusterPoints(members, zoom)).toHaveLength(3);
  });

  it('stops at the max zoom for places that share a spot', () => {
    expect(fitCamera([pond, { ...pond, id: 'twin' }], view, padding, 18).zoom).toBe(18);
  });
});
