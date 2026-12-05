import * as THREE from 'three';
import { spotOf } from '../street';
import { Kit } from './kit';

export const STREET_LENGTH = 26;
export const WORLD_FROM = -1.5;
export const WORLD_TO = 27.5;
export const EDGE_X = 23.9;

export const worldX = (spot: number) => spot * STREET_LENGTH;
const ZONE = [0, 25, 50, 75, 100].map((blocks) => worldX(spotOf(blocks)));
export const OFF_MAP_FROM = ZONE[3] ?? 18;

export const COLOR = {
  sky: '#f3ede3',
  paper: '#fffdfa',
  sidewalk: '#e4dccd',
  curb: '#d4cab8',
  road: '#d3ccc0',
  lane: '#fffaf1',
  light: '#f3cf72',
  leaf: '#b8c29f',
  leafDark: '#a3ae8a',
  trunk: '#8c7a68',
  glass: '#cbd3d0',
  metal: '#4a453e',
  door: '#7d6252',
  dirt: '#e8e0d2',
  edge: '#cbbfa9',
};

const FACADE = -0.9;
const CURB = 0.72;

function windows(
  kit: Kit,
  [x0, x1]: [number, number],
  [y0, y1]: [number, number],
  [cols, rows]: [number, number],
  z: number,
  frame: string,
  lit: number[] = []
) {
  const w = ((x1 - x0) / cols) * 0.5;
  const h = ((y1 - y0) / rows) * 0.55;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = x0 + ((col + 0.5) * (x1 - x0)) / cols;
      const y = y0 + ((row + 0.5) * (y1 - y0)) / rows - h / 2;
      const on = lit.includes(row * cols + col);
      kit.box(frame, [w + 0.08, 0.06, 0.08], [x, y - 0.06, z + 0.02]);
      kit.box(on ? COLOR.light : COLOR.glass, [w, h, 0.04], [x, y, z]);
    }
  }
}

function person(kit: Kit, x: number, z: number, body: string, head: string, tall = 0) {
  kit.add(new THREE.CapsuleGeometry(0.11, 0.42 + tall, 2, 6), body, [x, 0.33 + tall / 2, z]);
  kit.ball(head, 0.1, [x, 0.72 + tall, z]);
}

function tree(kit: Kit, x: number, z: number, size = 1) {
  kit.cylinder(COLOR.trunk, 0.05 * size, 1.2 * size, [x, 0, z], 5);
  kit.ball(COLOR.leafDark, 0.42 * size, [x - 0.18 * size, 1.35 * size, z], [1, 0.9, 1]);
  kit.ball(COLOR.leaf, 0.46 * size, [x + 0.16 * size, 1.5 * size, z + 0.05], [1, 0.9, 1]);
  kit.box('#d9cfbe', [0.5, 0.03, 0.5], [x, 0, z]);
}

function lamp(kit: Kit, x: number, z: number) {
  kit.cylinder(COLOR.metal, 0.035, 2.3, [x, 0, z], 5);
  kit.box(COLOR.metal, [0.36, 0.05, 0.08], [x + 0.14, 2.28, z]);
  kit.box(COLOR.light, [0.18, 0.08, 0.14], [x + 0.28, 2.2, z]);
}

function awning(kit: Kit, x: number, width: number, y: number, color: string) {
  kit.add(new THREE.BoxGeometry(width, 0.05, 0.62), color, [x, y, FACADE + 0.3], [0.42, 0, 0]);
  kit.box(color, [width, 0.14, 0.04], [x, y - 0.21, FACADE + 0.59]);
}

function ground(kit: Kit) {
  kit.slab(COLOR.sidewalk, [WORLD_FROM, OFF_MAP_FROM], [FACADE - 0.2, CURB], -0.02);
  kit.slab(COLOR.curb, [WORLD_FROM, ZONE[2] ?? 12], [CURB, CURB + 0.08], -0.02, 0.06);
  kit.slab(COLOR.road, [WORLD_FROM, ZONE[2] ?? 12], [CURB + 0.08, 4.5], -0.04);
  kit.slab(COLOR.sky, [WORLD_FROM, OFF_MAP_FROM], [-30, FACADE - 0.2], -0.03);
}

function skyline(kit: Kit) {
  const heights = [3.4, 4.8, 3.9, 5.6, 4.2, 3.1, 5.1, 3.6, 4.4, 2.8, 3.3, 2.4, 2.9, 2.1];
  heights.forEach((height, index) => {
    const x = WORLD_FROM - 1 + index * 1.55;
    if (x > OFF_MAP_FROM + 1) return;
    kit.box(index % 2 ? '#e6ddcf' : '#e9e1d4', [1.4, height, 1.2], [x, 0, -7 - (index % 3) * 0.7]);
  });
}

function mainDrag(kit: Kit) {
  const blocks: [number, number, number, string, string][] = [
    [WORLD_FROM, 0.6, 3.5, '#d9cdb9', '#e9a69e'],
    [0.6, 2.7, 4.3, '#cfc4b1', '#dd8279'],
    [2.7, 4.7, 3.2, '#e2d7c3', '#e9a69e'],
    [4.7, ZONE[1] ?? 7.4, 3.9, '#d2c7b5', '#c9534b'],
  ];
  blocks.forEach(([x0, x1, height, wall, shade], index) => {
    const x = (x0 + x1) / 2;
    const width = x1 - x0 - 0.06;
    kit.box(wall, [width, height, 2.2], [x, 0, FACADE - 1.1]);
    kit.box('#cbbfac', [width + 0.1, 0.14, 2.3], [x, height, FACADE - 1.1]);
    windows(
      kit,
      [x0 + 0.15, x1 - 0.15],
      [1.35, height - 0.2],
      [3, index === 1 ? 4 : 3],
      FACADE,
      '#efe6d8',
      [index * 4 + 1]
    );
    kit.box(COLOR.glass, [width - 0.3, 0.7, 0.04], [x, 0.12, FACADE]);
    kit.box('#a39d92', [0.24, 0.8, 0.05], [x0 + 0.35, 0, FACADE]);
    awning(kit, x, width - 0.1, 1.05, shade);
  });

  const crowd: [number, number, string, string, number][] = [
    [0.1, -0.55, '#8f8a80', '#c39a82', 0.05],
    [0.55, -0.62, '#b39d8c', '#6f5546', 0],
    [1.7, -0.5, '#9fae9f', '#d6b2a4', 0.08],
    [3.2, -0.6, '#a8937f', '#2c2a27', -0.04],
    [3.55, -0.5, '#ad9886', '#bf9282', 0.02],
    [5.3, -0.58, '#8c9b8c', '#d9b3a5', 0.06],
  ];
  crowd.forEach(([x, z, body, head, tall]) => person(kit, x, z, body, head, tall));

  for (let x = WORLD_FROM; x < (ZONE[2] ?? 12); x += 0.9) {
    kit.box(COLOR.lane, [0.45, 0.012, 0.07], [x, -0.03, 1.85]);
  }
  for (let z = CURB + 0.3; z < 4.4; z += 0.32) {
    kit.box(COLOR.lane, [0.8, 0.012, 0.16], [3.7, -0.03, z]);
  }

  const cab = 4.9;
  const lane = 2.6;
  kit.box('#e6bd52', [1.7, 0.38, 0.78], [cab, 0.14, lane]);
  kit.box('#e6bd52', [0.95, 0.32, 0.7], [cab - 0.08, 0.52, lane]);
  kit.box(COLOR.glass, [0.97, 0.22, 0.6], [cab - 0.08, 0.57, lane]);
  kit.box('#d2a63e', [0.3, 0.1, 0.16], [cab - 0.08, 0.84, lane]);
  kit.box('#d2a63e', [1.72, 0.06, 0.8], [cab, 0.3, lane]);
  [-0.55, 0.55].forEach((dx) =>
    [lane - 0.41, lane + 0.41].forEach((z) =>
      kit.add(
        new THREE.CylinderGeometry(0.16, 0.16, 0.1, 8),
        COLOR.metal,
        [cab + dx, 0.16, z],
        [Math.PI / 2, 0, 0]
      )
    )
  );

  const subway = 4.3;
  kit.box('#6f6a62', [1.0, 0.03, 0.6], [subway, -0.005, -0.45]);
  kit.box('#2c2a27', [0.8, 0.02, 0.42], [subway, 0.02, -0.45]);
  [-0.5, 0.5].forEach((dx) => kit.box('#5f7a63', [0.04, 0.5, 0.6], [subway + dx, 0, -0.45]));
  kit.box('#5f7a63', [1.04, 0.04, 0.04], [subway, 0.48, -0.75]);
  [-0.5, 0.5].forEach((dx) => {
    kit.cylinder('#5f7a63', 0.03, 0.9, [subway + dx, 0, -0.15], 5);
    kit.ball('#8fbf86', 0.1, [subway + dx, 0.98, -0.15]);
  });

  lamp(kit, 0.2, FACADE + 0.7);
  lamp(kit, 6.9, FACADE + 0.7);
}

function brownstone(kit: Kit, x0: number, x1: number, tone: string, trim: string) {
  const x = (x0 + x1) / 2;
  const width = x1 - x0 - 0.04;
  kit.box(tone, [width, 3.0, 2], [x, 0, FACADE - 1]);
  kit.box(trim, [width + 0.12, 0.16, 2.1], [x, 3.0, FACADE - 1]);
  kit.box(trim, [width, 0.08, 0.06], [x, 0.95, FACADE + 0.02]);
  windows(kit, [x0 + 0.15, x1 - 0.15], [1.2, 2.9], [2, 2], FACADE, trim, [1]);
  kit.box(COLOR.glass, [0.36, 0.4, 0.04], [x0 + 0.42, 0.35, FACADE]);
  const door = x1 - 0.45;
  kit.box(COLOR.door, [0.36, 0.62, 0.05], [door, 0.62, FACADE]);
  kit.box(trim, [0.5, 0.07, 0.12], [door, 1.26, FACADE + 0.04]);
  for (let step = 0; step < 4; step += 1) {
    const depth = 0.18 * (4 - step);
    kit.box(tone, [0.6, 0.155, depth], [door, step * 0.155, FACADE + depth / 2]);
  }
  [-0.32, 0.32].forEach((dx) =>
    kit.add(
      new THREE.BoxGeometry(0.04, 0.04, 0.85),
      COLOR.metal,
      [door + dx, 0.62, FACADE + 0.4],
      [-0.62, 0, 0]
    )
  );
}

function sideStreet(kit: Kit) {
  const z1 = ZONE[1] ?? 7.4;
  const z2 = ZONE[2] ?? 12.7;
  brownstone(kit, z1, z1 + 1.75, '#a98571', '#c3b4a4');
  brownstone(kit, z1 + 1.75, z1 + 3.5, '#b5917b', '#d1c0ae');

  const bodega = z1 + 3.5;
  const x = (bodega + z2) / 2;
  const width = z2 - bodega - 0.04;
  kit.box('#e2d7c3', [width, 2.2, 2], [x, 0, FACADE - 1]);
  kit.box('#cfc2ad', [width + 0.1, 0.14, 2.1], [x, 2.2, FACADE - 1]);
  kit.box(COLOR.light, [width - 0.5, 0.72, 0.04], [x - 0.1, 0.12, FACADE]);
  kit.box(COLOR.door, [0.34, 0.86, 0.05], [z2 - 0.32, 0, FACADE]);
  awning(kit, x, width - 0.1, 1.15, '#8fae94');
  kit.box('#c3b4a4', [width - 0.4, 0.26, 0.05], [x, 1.55, FACADE + 0.02]);
  [0, 0.42].forEach((dx, index) => {
    kit.box('#b39d8c', [0.36, 0.22, 0.3], [bodega + 0.35 + dx, 0, FACADE + 0.25]);
    const fruit = index ? '#e9a69e' : '#e6bd52';
    [-0.1, 0, 0.1].forEach((fx) =>
      kit.ball(fruit, 0.06, [bodega + 0.35 + dx + fx, 0.26, FACADE + 0.25])
    );
  });

  tree(kit, z1 + 0.9, CURB - 0.15, 0.95);
  tree(kit, z1 + 2.9, CURB - 0.15, 1.05);
  for (let xx = z1 + 0.4; xx < z2; xx += 0.9) {
    kit.box(COLOR.lane, [0.45, 0.012, 0.07], [xx, -0.03, 2.9]);
  }
  kit.box('#a39d92', [0.6, 0.02, 0.25], [z2 - 1.6, 0, 2.0]);
}

function fireEscape(kit: Kit, x: number, levels: number[]) {
  levels.forEach((y, index) => {
    kit.box(COLOR.metal, [1.1, 0.04, 0.5], [x, y, FACADE + 0.25]);
    kit.box(COLOR.metal, [1.1, 0.03, 0.03], [x, y + 0.4, FACADE + 0.5]);
    for (let bar = -0.5; bar <= 0.51; bar += 0.25) {
      kit.box(COLOR.metal, [0.02, 0.4, 0.02], [x + bar, y, FACADE + 0.5]);
    }
    const next = levels[index + 1];
    if (next !== undefined) {
      const rise = next - y;
      kit.add(
        new THREE.BoxGeometry(0.06, Math.hypot(rise, 0.8), 0.18),
        COLOR.metal,
        [x + (index % 2 ? 0.15 : -0.15), y + rise / 2, FACADE + 0.28],
        [0, 0, index % 2 ? 0.75 : -0.75]
      );
    }
  });
}

function bulbSpots(): THREE.Vector3[] {
  const from = new THREE.Vector3((ZONE[2] ?? 12.7) + 0.4, 2.55, FACADE + 0.05);
  const to = new THREE.Vector3((ZONE[3] ?? 18) - 0.5, 2.3, FACADE + 0.05);
  return Array.from({ length: 13 }, (_, index) => {
    const t = index / 12;
    return from
      .clone()
      .lerp(to, t)
      .add(new THREE.Vector3(0, -Math.sin(Math.PI * t) * 0.45, 0.25 * Math.sin(Math.PI * t)));
  });
}

function backAlley(kit: Kit) {
  const z2 = ZONE[2] ?? 12.7;
  const z3 = ZONE[3] ?? 18;
  kit.slab('#d8cdbb', [z2, z3], [CURB, 4.5], -0.04);
  for (let x = z2 + 0.2; x < z3; x += 0.55) {
    for (let z = CURB + 0.25; z < 4.4; z += 0.45) {
      if ((x * 7 + z * 3) % 1 > 0.55) kit.box('#cfc4b1', [0.36, 0.012, 0.26], [x, -0.03, z]);
    }
  }
  kit.box('#b98a79', [2.6, 3.8, 2], [z2 + 1.3, 0, FACADE - 1]);
  kit.box('#bf9282', [z3 - z2 - 2.6, 3.4, 2], [(z2 + 2.6 + z3) / 2, 0, FACADE - 1]);
  windows(kit, [z2 + 0.2, z2 + 2.4], [1.0, 3.6], [2, 3], FACADE, '#a57768', [3]);
  fireEscape(kit, z2 + 1.3, [1.2, 2.2, 3.2]);
  windows(kit, [z2 + 2.8, z3 - 0.3], [1.4, 3.2], [2, 2], FACADE, '#a27a6b', [0]);

  const dumpster = z2 + 3.1;
  kit.box('#9fae9f', [1.0, 0.62, 0.55], [dumpster, 0.06, FACADE + 0.32]);
  kit.add(
    new THREE.BoxGeometry(1.04, 0.05, 0.6),
    '#8c9b8c',
    [dumpster, 0.72, FACADE + 0.28],
    [-0.18, 0, 0]
  );
  [-0.38, 0.38].forEach((dx) =>
    kit.cylinder(COLOR.metal, 0.05, 0.08, [dumpster + dx, 0, FACADE + 0.5], 6)
  );
  kit.box('#cfc4b1', [0.3, 0.26, 0.3], [dumpster + 0.75, 0, FACADE + 0.25]);

  const bulbs = bulbSpots();
  bulbs.forEach((spot, index) => {
    kit.ball('#f7dc8c', 0.065, [spot.x, spot.y - 0.08, spot.z]);
    const next = bulbs[index + 1];
    if (!next) return;
    const d = next.clone().sub(spot);
    kit.add(
      new THREE.BoxGeometry(d.length(), 0.015, 0.015),
      COLOR.metal,
      [(spot.x + next.x) / 2, (spot.y + next.y) / 2, (spot.z + next.z) / 2],
      [0, Math.atan2(-d.z, d.x), Math.atan2(d.y, Math.hypot(d.x, d.z))]
    );
  });

  const door = z3 - 0.55;
  kit.box('#6f5546', [0.5, 1.08, 0.06], [door, 0, FACADE + 0.01]);
  kit.box(COLOR.light, [0.34, 0.94, 0.04], [door, 0, FACADE + 0.04]);
  kit.box('#f6e6b0', [0.7, 0.012, 0.9], [door, -0.012, FACADE + 0.5]);
  kit.box(COLOR.metal, [0.3, 0.05, 0.2], [door, 1.18, FACADE + 0.1]);
}

function offTheMap(kit: Kit) {
  const z3 = ZONE[3] ?? 18;
  kit.slab(COLOR.dirt, [z3, EDGE_X], [FACADE - 0.2, CURB + 0.2], -0.02);
  kit.slab('#efe8dc', [z3, EDGE_X], [CURB + 0.2, 4.5], -0.04);
  kit.slab(COLOR.paper, [EDGE_X, WORLD_TO + 12], [-30, 8], -0.035);
  kit.slab('#f6f1e8', [z3, EDGE_X], [-30, FACADE - 0.2], -0.03);

  const wall = [1.9, 2.2, 1.6, 2.05, 1.3, 1.75, 1.1, 0.8];
  wall.forEach((height, index) => {
    const x = z3 + 0.3 + index * 0.62;
    kit.box(index % 2 ? '#d6ccbb' : '#cfc2ad', [0.64, height, 0.5], [x, 0, FACADE - 0.25]);
    if (index % 3 === 1)
      kit.box('#c9b9a8', [0.3, 0.16, 0.06], [x - 0.1, height * 0.55, FACADE + 0.02]);
  });
  [0.25, 1.4, 3.6].forEach((dx, index) =>
    kit.add(
      new THREE.BoxGeometry(0.22, 0.12, 0.16),
      '#cfc2ad',
      [z3 + dx, 0.05, FACADE + 0.3 + index * 0.12],
      [0, index * 0.6, 0.2]
    )
  );

  const vine = (x: number, top: number) => {
    for (let y = 0.1; y < top; y += 0.16) {
      kit.ball(y % 0.48 < 0.16 ? COLOR.leaf : '#9fae86', 0.07, [
        x + Math.sin(y * 5) * 0.12,
        y,
        FACADE + 0.02,
      ]);
    }
  };
  vine(z3 + 0.55, 1.8);
  vine(z3 + 1.95, 1.9);
  vine(z3 + 3.45, 1.1);

  const arch = z3 + 2.75;
  kit.box('#c4b3a0', [0.78, 1.25, 0.56], [arch, 0, FACADE - 0.25]);
  kit.add(
    new THREE.CylinderGeometry(0.39, 0.39, 0.56, 10, 1, false, 0, Math.PI),
    '#c4b3a0',
    [arch, 1.25, FACADE - 0.25],
    [Math.PI / 2, 0, Math.PI / 2]
  );
  kit.box(COLOR.door, [0.5, 1.12, 0.04], [arch, 0, FACADE + 0.04]);
  kit.add(
    new THREE.CylinderGeometry(0.25, 0.25, 0.04, 10, 1, false, 0, Math.PI),
    COLOR.door,
    [arch, 1.12, FACADE + 0.04],
    [Math.PI / 2, 0, Math.PI / 2]
  );
  kit.box(COLOR.metal, [0.03, 0.22, 0.03], [arch + 0.55, 1.3, FACADE + 0.05]);
  kit.box(COLOR.metal, [0.2, 0.03, 0.03], [arch + 0.47, 1.52, FACADE + 0.05]);
  kit.box(COLOR.light, [0.14, 0.18, 0.14], [arch + 0.55, 1.1, FACADE + 0.08]);
  kit.cone(COLOR.metal, 0.11, 0.08, [arch + 0.55, 1.28, FACADE + 0.08], 4);
  kit.box('#f6e6b0', [1.0, 0.012, 0.8], [arch + 0.2, -0.01, FACADE + 0.45]);

  const tufts: [number, number][] = [
    [0.2, 0.95],
    [0.9, 1.4],
    [1.6, 0.9],
    [2.4, 1.6],
    [3.2, 1.05],
    [3.9, 1.5],
    [4.6, 0.85],
    [5.2, 1.3],
  ];
  tufts.forEach(([dx, z]) => {
    kit.cone('#a3ae8a', 0.06, 0.32, [z3 + dx, 0, z], 4);
    kit.cone(COLOR.leaf, 0.05, 0.24, [z3 + dx + 0.08, 0, z + 0.05], 4);
  });
  kit.ball(COLOR.leafDark, 0.32, [z3 + 4.4, 0.2, FACADE + 0.1], [1.2, 0.8, 1]);
  kit.ball(COLOR.leaf, 0.26, [z3 + 4.85, 0.16, FACADE + 0.25], [1.2, 0.8, 1]);

  for (let z = -6; z < 5.5; z += 0.36) {
    kit.box(COLOR.edge, [0.05, 0.014, 0.2], [EDGE_X, -0.025, z]);
  }
  const ring = (radius: number) => {
    const steps = Math.round(radius * 18);
    for (let step = 0; step < steps; step += 1) {
      const angle = (step / steps) * Math.PI * 2;
      kit.box(
        '#ece4d6',
        [0.08, 0.01, 0.03],
        [EDGE_X + 1.9 + Math.cos(angle) * radius * 0.7, -0.028, -0.6 + Math.sin(angle) * radius],
        (-angle + Math.PI / 2) % Math.PI
      );
    }
  };
  ring(1.4);
  ring(0.7);
}

export function buildWorld(material: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const zones = [ground, skyline, mainDrag, sideStreet, backAlley, offTheMap];
  zones.forEach((zone) => {
    const kit = new Kit();
    zone(kit);
    group.add(kit.build(material));
  });
  return group;
}
