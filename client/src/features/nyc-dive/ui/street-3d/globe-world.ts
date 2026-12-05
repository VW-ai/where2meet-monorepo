import * as THREE from 'three';
import { arcOfBlocks, isLand, latLngOfLocal, RING_BLOCKS, zoneOfArc } from '../globe';
import { Kit } from './kit';

export const RADIUS = 3.2;
export const LIFT = 0.045;
const DETAIL = 26;
const RING_WIDTH = 0.32;
const DASHES = 90;
const RAD = Math.PI / 180;
const ONE = new THREE.Vector3(1, 1, 1);

export const GLOBE_COLOR = {
  sky: '#f3ede3',
  land: ['#e3d4bd', '#eae0cf', '#efe8dc', '#fbf8f2'],
  wall: ['#d2c1a7', '#dacebb', '#e2d9ca', '#ece6dc'],
  ocean: ['#c4d9dc', '#cfe0e3', '#dae7e8', '#ebf1f0'],
  ring: '#d6c9b4',
  edge: '#bfb29b',
  roof: ['#d9c3ad', '#cfb39e', '#e4d3c1', '#c9b5a2'],
  leaf: '#b8c29f',
  leafDark: '#a3ae8a',
};

/** A point on the unit sphere, an arc away from home along a bearing, both in degrees. */
export function localPoint(bearing: number, arc: number, out = new THREE.Vector3()) {
  const b = bearing * RAD;
  const a = arc * RAD;
  return out.set(Math.sin(a) * Math.sin(b), Math.cos(a), -Math.sin(a) * Math.cos(b));
}

/** The direction of travel along that bearing, at that arc. */
export function localForward(bearing: number, arc: number, out = new THREE.Vector3()) {
  const b = bearing * RAD;
  const a = arc * RAD;
  return out.set(Math.cos(a) * Math.sin(b), -Math.sin(a), -Math.cos(a) * Math.cos(b));
}

export const landAt = (point: THREE.Vector3) => {
  const { lat, lng } = latLngOfLocal(point.x, point.y, point.z);
  return isLand(lat, lng);
};

/** The height of the ground at a point on the unit sphere. */
export const groundAt = (point: THREE.Vector3) => RADIUS + (landAt(point) ? LIFT : 0);

const arcOf = (point: THREE.Vector3) =>
  Math.acos(Math.min(1, Math.max(-1, point.y / point.length()))) / RAD;

function pushTriangle(
  positions: number[],
  colors: number[],
  points: THREE.Vector3[],
  color: THREE.Color
) {
  points.forEach((point) => {
    positions.push(point.x, point.y, point.z);
    colors.push(color.r, color.g, color.b);
  });
}

/** Land and sea as flat faces, land raised a little with walls at the coast. */
function surface(): THREE.BufferGeometry {
  const ico = new THREE.IcosahedronGeometry(1, DETAIL);
  const source = ico.getAttribute('position');
  const faces = source.count / 3;
  const corner = (index: number) => new THREE.Vector3().fromBufferAttribute(source, index);
  const landFace: boolean[] = [];
  const zoneFace: number[] = [];
  const center = new THREE.Vector3();
  for (let face = 0; face < faces; face += 1) {
    center.set(0, 0, 0);
    for (let at = 0; at < 3; at += 1) center.add(corner(face * 3 + at));
    landFace.push(landAt(center));
    zoneFace.push(zoneOfArc(arcOf(center)));
  }

  const positions: number[] = [];
  const colors: number[] = [];
  const color = new THREE.Color();
  const across = new THREE.Vector3();
  for (let face = 0; face < faces; face += 1) {
    const zone = zoneFace[face] ?? 0;
    const land = landFace[face] ?? false;
    const height = land ? RADIUS + LIFT : RADIUS;
    const points = [0, 1, 2].map((at) => corner(face * 3 + at));
    color.set(land ? (GLOBE_COLOR.land[zone] ?? '') : (GLOBE_COLOR.ocean[zone] ?? ''));
    pushTriangle(
      positions,
      colors,
      points.map((point) => point.clone().multiplyScalar(height)),
      color
    );
    if (!land) continue;
    color.set(GLOBE_COLOR.wall[zone] ?? '');
    center.set(0, 0, 0);
    points.forEach((point) => center.add(point));
    center.divideScalar(3);
    points.forEach((point, at) => {
      const next = points[(at + 1) % 3] ?? point;
      // Across the edge's midpoint from this face's centre is the next face's centre.
      across.addVectors(point, next).sub(center);
      if (landAt(across)) return;
      const topA = point.clone().multiplyScalar(RADIUS + LIFT);
      const topB = next.clone().multiplyScalar(RADIUS + LIFT);
      const lowA = point.clone().multiplyScalar(RADIUS);
      const lowB = next.clone().multiplyScalar(RADIUS);
      pushTriangle(positions, colors, [topA, lowA, lowB], color);
      pushTriangle(positions, colors, [topA, lowB, topB], color);
    });
  }
  ico.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

/** The three zone borders as rings around home, the last one dashed like the map's edge. */
function rings(): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const color = new THREE.Color();
  const middle = new THREE.Vector3();
  RING_BLOCKS.forEach((blocks, ring) => {
    const arc = arcOfBlocks(blocks);
    const edge = ring === RING_BLOCKS.length - 1;
    color.set(edge ? GLOBE_COLOR.edge : GLOBE_COLOR.ring);
    const dashes = edge ? DASHES : DASHES * 2;
    const fill = edge ? 0.55 : 1;
    const width = edge ? RING_WIDTH : RING_WIDTH * 0.7;
    for (let dash = 0; dash < dashes; dash += 1) {
      const from = (dash / dashes) * 360;
      const to = ((dash + fill) / dashes) * 360;
      const radius = groundAt(localPoint((from + to) / 2, arc, middle)) + 0.006;
      const a = localPoint(from, arc - width / 2).multiplyScalar(radius);
      const b = localPoint(to, arc - width / 2).multiplyScalar(radius);
      const c = localPoint(to, arc + width / 2).multiplyScalar(radius);
      const d = localPoint(from, arc + width / 2).multiplyScalar(radius);
      pushTriangle(positions, colors, [a, c, b], color);
      pushTriangle(positions, colors, [a, d, c], color);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Busy blocks near home that thin out with each zone, clear of every walk's path. */
function town(bearings: readonly number[]): Kit {
  const kit = new Kit();
  const up = new THREE.Vector3(0, 1, 0);
  const spot = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const twist = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();
  const place = (geometry: THREE.BufferGeometry, color: string, lift = 0) => {
    geometry.translate(0, lift, 0);
    geometry.applyMatrix4(matrix);
    kit.add(geometry, color, [0, 0, 0]);
  };
  const edge = arcOfBlocks(RING_BLOCKS[2]);
  const bounds = [0, ...RING_BLOCKS.map(arcOfBlocks)];
  const counts = [220, 110, 70];
  for (let seed = 0; seed < 400; seed += 1) {
    const zone = seed < counts[0]! ? 0 : seed < counts[0]! + counts[1]! ? 1 : 2;
    const from = Math.max(1.8, bounds[zone] ?? 0);
    const to = bounds[zone + 1] ?? edge;
    const arc = from + (to - from) * Math.sqrt(hash(seed));
    const bearing = hash(seed + 1000) * 360;
    const clear = bearings.every((lane) => {
      const apart = Math.abs(((bearing - lane + 540) % 360) - 180) * RAD;
      return Math.asin(Math.min(1, Math.sin(arc * RAD) * Math.sin(apart))) / RAD > 3.2;
    });
    if (!clear) continue;
    localPoint(bearing, arc, spot);
    if (!landAt(spot)) continue;
    turn.setFromUnitVectors(up, spot);
    twist.setFromAxisAngle(up, hash(seed + 3) * Math.PI);
    matrix.compose(spot.clone().multiplyScalar(RADIUS + LIFT), turn.multiply(twist), ONE);
    const tree = zone === 2 || hash(seed + 5) < 0.3;
    if (tree) {
      place(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 5), '#8c7a68', 0.035);
      place(
        new THREE.IcosahedronGeometry(0.055, 0),
        hash(seed + 9) < 0.5 ? GLOBE_COLOR.leaf : GLOBE_COLOR.leafDark,
        0.1
      );
      continue;
    }
    const height = (zone === 0 ? 0.1 + hash(seed + 11) * 0.22 : 0.07) * (arc < 7 ? 1.5 : 1);
    const width = 0.09 + hash(seed + 13) * 0.07;
    const roof = GLOBE_COLOR.roof[Math.floor(hash(seed + 17) * 4)] ?? '#d9c3ad';
    place(new THREE.BoxGeometry(width, height, width * 0.9), roof, height / 2);
  }
  return kit;
}

/** The town is its own mesh, so a walk can clear it again once its real bearing is known. */
export function buildTown(material: THREE.Material, bearings: readonly number[]): THREE.Mesh {
  return town(bearings).build(material);
}

/** The globe without its town, which `buildTown` adds. */
export function buildGlobe(material: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(surface(), material));
  group.add(
    new THREE.Mesh(
      rings(),
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
    )
  );
  return group;
}
