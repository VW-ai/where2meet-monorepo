import * as THREE from 'three';
import type { MotionValue } from 'motion/react';
import { MISS_INK } from '../hud';
import { PAW_PADS } from '../paw';
import {
  AVENUES,
  EDGE,
  laneStart,
  laneY,
  MAP_L,
  MAP_R,
  MAP_W,
  mapHeight,
  mapX,
  PARKS,
  PIN_DELAY,
  PIN_SECONDS,
  ROAD_SECONDS,
  ROW,
  TOP,
  ZONE_FILL,
  ZONE_NAMES,
  zoneFrom,
  zoneTo,
  type Lane,
} from '../walk-map';
import { blobTexture, disposeTree, flatMaterial, Kit } from './kit';
import type { Stage, StageEvents } from './use-stage-canvas';

const UNIT = 100;
const TEXTURE_SCALE = 6;
const THICK = 0.09;
const FOV = 26;
const ELEVATION = THREE.MathUtils.degToRad(60);
const FILL = 0.96;
const PIN_SCALE = 1.35;
const DRIFT_FROM = 0.12;
const DRIFT_SECONDS = 7;
const DOT_GAP = 7;
const PAPER = '#fffdfa';
const LABEL = '#6b6457';

export interface Fonts {
  hand: string;
  rounded: string;
  body: string;
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeBack = (t: number) => {
  const c = 1.56;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function boardTexture(lanes: readonly Lane[], fonts: Fonts): THREE.CanvasTexture {
  const height = mapHeight(lanes.length);
  const canvas = document.createElement('canvas');
  canvas.width = MAP_W * TEXTURE_SCALE;
  canvas.height = height * TEXTURE_SCALE;
  const context = canvas.getContext('2d');
  if (context) {
    context.scale(TEXTURE_SCALE, TEXTURE_SCALE);
    context.fillStyle = PAPER;
    context.fillRect(0, 0, MAP_W, height);
    ZONE_FILL.forEach((fill, zone) => {
      context.fillStyle = fill;
      context.fillRect(zoneFrom(zone), 0, zoneTo(zone) - zoneFrom(zone), height);
    });
    context.strokeStyle = PAPER;
    context.lineWidth = 4;
    AVENUES.flat().forEach((x) => {
      context.beginPath();
      context.moveTo(x, TOP - 8);
      context.lineTo(x, height);
      context.stroke();
    });
    context.strokeStyle = '#cbbfa9';
    context.lineWidth = 1.5;
    context.setLineDash([4, 5]);
    context.beginPath();
    context.moveTo(EDGE, 0);
    context.lineTo(EDGE, height);
    context.stroke();
    context.strokeStyle = '#ece4d6';
    context.lineWidth = 1.2;
    context.setLineDash([2, 4]);
    [
      [22, height / 3],
      [10, height / 6],
    ].forEach(([rx = 0, ry = 0]) => {
      context.beginPath();
      context.ellipse(290, height / 2, rx, ry, 0, 0, Math.PI * 2);
      context.stroke();
    });
    context.setLineDash([]);
    context.strokeStyle = PAPER;
    context.lineWidth = 7;
    lanes.forEach((_, index) => {
      context.beginPath();
      context.moveTo(0, laneY(index));
      context.lineTo(MAP_R + 6, laneY(index));
      context.stroke();
    });
    context.fillStyle = LABEL;
    context.textAlign = 'center';
    context.font = `700 15px ${fonts.hand}`;
    ZONE_NAMES.forEach((name, zone) => {
      context.fillText(name, (zoneFrom(zone) + Math.min(MAP_R, zoneTo(zone))) / 2, 20);
    });
    context.textAlign = 'right';
    context.font = `600 12px ${fonts.body}`;
    lanes.forEach((lane, index) => {
      if (!lane) return;
      context.fillText('miss' in lane ? 'lost' : String(lane.blocks), MAP_W - 10, laneY(index) + 4);
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function labelTexture(text: string, font: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = PAPER;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `700 40px ${font}`;
    context.fillText(text, 32, 35);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function missTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const context = canvas.getContext('2d');
  if (context) {
    context.scale(4, 4);
    context.fillStyle = PAPER;
    context.beginPath();
    context.arc(12, 12, 12, 0, Math.PI * 2);
    context.fill();
    context.translate(12, 12);
    context.rotate(Math.PI / 2);
    context.scale(0.75, 0.75);
    context.translate(-12, -12);
    context.strokeStyle = MISS_INK;
    context.lineWidth = 1.6;
    PAW_PADS.forEach(([x, y, rx, ry]) => {
      context.beginPath();
      context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      context.stroke();
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const toWorld = (x: number, y: number, height: number) =>
  new THREE.Vector3((x - MAP_W / 2) / UNIT, 0, (y - height / 2) / UNIT);

function cityKit(lanes: number, height: number): Kit {
  const kit = new Kit();
  const tones = [
    ['#e4dccd', '#ddd2c0', '#e2d7c3'],
    ['#dcc8b6', '#e2d2c2', '#d6c3b1'],
    ['#d6b8a8', '#ccb09f', '#dcc3b4'],
  ];
  const blockHeights = [0.09, 0.07, 0.05];
  const columns = [0, ...AVENUES.flat(), EDGE - 4];
  for (let row = 0; row <= lanes; row += 1) {
    const top = row === 0 ? TOP - 4 : laneY(row - 1) + 5;
    const bottom = row === lanes ? height : laneY(row) - 5;
    if (bottom - top < 6) continue;
    for (let column = 1; column < columns.length - 1; column += 1) {
      const left = (columns[column] ?? 0) + 3;
      const right = (columns[column + 1] ?? 0) - 3;
      if (right - left < 8) continue;
      const middle = (left + right) / 2;
      const zone = Math.min(2, Math.floor(((middle - MAP_L) / (MAP_R - MAP_L)) * 4));
      if (
        PARKS.some(
          ([px, prow]) =>
            Math.abs(px - middle) < 20 && TOP + prow * ROW > top && TOP + prow * ROW < bottom
        )
      )
        continue;
      const seed = (row * 7 + column * 3) % 5;
      if (seed === 1 || seed === 3) continue;
      const lift = (blockHeights[zone] ?? 0.05) * (0.7 + (seed / 5) * 0.6);
      const spot = toWorld(middle, (top + bottom) / 2, height);
      kit.box(
        tones[zone]?.[(row + column) % 3] ?? '#ddd2c0',
        [(right - left) / UNIT, lift, (bottom - top) / UNIT],
        [spot.x, 0, spot.z]
      );
    }
  }
  PARKS.forEach(([x, row]) => {
    const spot = toWorld(x, TOP + row * ROW, height);
    kit.cylinder('#8c7a68', 0.008, 0.06, [spot.x, 0, spot.z], 5);
    kit.ball('#a3ae8a', 0.055, [spot.x, 0.09, spot.z]);
  });
  kit.box('#ece6dc', [MAP_W / UNIT, THICK, height / UNIT], [0, -THICK, 0]);
  return kit;
}

function aim(
  camera: THREE.PerspectiveCamera,
  target: THREE.Vector3,
  distance: number,
  yaw: number
) {
  camera.position.set(
    target.x + Math.sin(yaw) * Math.cos(ELEVATION) * distance,
    target.y + Math.sin(ELEVATION) * distance,
    target.z + Math.cos(yaw) * Math.cos(ELEVATION) * distance
  );
  camera.lookAt(target);
}

function fitDistance(
  camera: THREE.PerspectiveCamera,
  target: THREE.Vector3,
  height: number,
  yaw: number
) {
  const x = MAP_W / UNIT / 2;
  const z = height / UNIT / 2;
  const corners = [-x, x].flatMap((cx) =>
    [-z, z].flatMap((cz) => [0, -THICK].map((cy) => new THREE.Vector3(cx, cy, cz)))
  );
  const spot = new THREE.Vector3();
  let near = 1;
  let far = 30;
  for (let step = 0; step < 24; step += 1) {
    const distance = (near + far) / 2;
    aim(camera, target, distance, yaw);
    camera.updateMatrixWorld();
    const reach = Math.max(
      ...corners.map((corner) => {
        spot.copy(corner).project(camera);
        return Math.max(Math.abs(spot.x), Math.abs(spot.y));
      })
    );
    if (reach > FILL) near = distance;
    else far = distance;
  }
  return far;
}

export function createTableStage(
  canvas: HTMLCanvasElement,
  lanes: readonly Lane[],
  clock: MotionValue<number>,
  fonts: Fonts,
  events: StageEvents
): Stage {
  const height = mapHeight(lanes.length);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fffaf0', '#d9cdb9', 2.1));
  const sun = new THREE.DirectionalLight('#fff6ea', 1.4);
  sun.position.set(-2, 6, 4);
  scene.add(sun);

  const material = flatMaterial();
  scene.add(cityKit(lanes.length, height).build(material));

  const top = new THREE.Mesh(
    new THREE.PlaneGeometry(MAP_W / UNIT, height / UNIT),
    new THREE.MeshBasicMaterial({ map: boardTexture(lanes, fonts) })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.001;
  scene.add(top);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry((MAP_W / UNIT) * 1.12, (height / UNIT) * 1.2),
    new THREE.MeshBasicMaterial({
      map: blobTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0.04, -THICK - 0.02, 0.06);
  scene.add(shadow);

  const dotGeometry = new THREE.CylinderGeometry(0.013, 0.013, 0.012, 8);
  const pinHead = new THREE.IcosahedronGeometry(0.075, 1);
  const pinTip = new THREE.ConeGeometry(0.06, 0.12, 8).rotateX(Math.PI);
  const missDisc = new THREE.CylinderGeometry(0.085, 0.085, 0.025, 20);
  const missTop = missTexture();

  const routeDots = lanes.flatMap((lane, index) => {
    if (!lane || 'miss' in lane) return [];
    const end = mapX(lane.blocks);
    const count = Math.max(0, Math.floor((end - 2 - MAP_L) / DOT_GAP) + 1);
    return Array.from({ length: count }, (_, at) => ({
      index,
      share: (at + 0.5) / count,
      spot: toWorld(MAP_L + at * DOT_GAP, laneY(index), height).setY(0.006),
      color: lane.color,
    }));
  });
  const dots = new THREE.InstancedMesh(
    dotGeometry,
    new THREE.MeshLambertMaterial({ flatShading: true }),
    Math.max(1, routeDots.length)
  );
  dots.count = routeDots.length;
  const tint = new THREE.Color();
  routeDots.forEach((dot, at) => dots.setColorAt(at, tint.set(dot.color)));
  scene.add(dots);
  const dotMatrix = new THREE.Matrix4();

  const reveals = lanes.map((lane, index) => {
    const y = laneY(index);
    const group = new THREE.Group();
    scene.add(group);
    let pin: THREE.Object3D | null = null;
    if (lane && !('miss' in lane)) {
      const color = new THREE.MeshLambertMaterial({ color: lane.color, flatShading: true });
      const end = mapX(lane.blocks);
      const marker = new THREE.Group();
      marker.position.copy(toWorld(end, y + 3, height));
      const tip = new THREE.Mesh(pinTip, color);
      tip.position.y = 0.06;
      const head = new THREE.Mesh(pinHead, color);
      head.position.y = 0.15;
      const label = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: labelTexture(String(index + 1), fonts.rounded),
          depthTest: false,
        })
      );
      label.scale.setScalar(0.12);
      label.position.y = 0.155;
      label.renderOrder = 2;
      marker.add(tip, head, label);
      group.add(marker);
      pin = marker;
    } else if (lane) {
      const marker = new THREE.Group();
      marker.position.copy(toWorld(MAP_L, y, height));
      const disc = new THREE.Mesh(missDisc, [
        new THREE.MeshLambertMaterial({ color: PAPER }),
        new THREE.MeshBasicMaterial({ map: missTop }),
        new THREE.MeshLambertMaterial({ color: PAPER }),
      ]);
      disc.position.y = 0.0125;
      marker.add(disc);
      group.add(marker);
      pin = marker;
    }
    return { index, pin };
  });

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40);
  const target = new THREE.Vector3(0, -0.02, 0.1);
  let distance = 6;
  let frame = 0;
  let visible = true;
  let onScreen = true;
  let shownAt: number | null = null;
  let awakeUntil = 0;
  let firstFrame = true;
  let lost = false;

  function place(now: number) {
    const t = clock.get();
    routeDots.forEach((dot, at) => {
      const road = easeOut(clamp01((t - laneStart(dot.index)) / ROAD_SECONDS));
      const shown = dot.share <= road ? 1 : 0;
      dotMatrix.makeScale(shown, shown, shown);
      dotMatrix.setPosition(dot.spot);
      dots.setMatrixAt(at, dotMatrix);
    });
    dots.instanceMatrix.needsUpdate = true;
    reveals.forEach(({ index, pin }) => {
      if (pin) {
        const pop = clamp01((t - laneStart(index) - PIN_DELAY) / PIN_SECONDS);
        pin.visible = pop > 0;
        const k = easeBack(pop) * PIN_SCALE;
        pin.scale.set(Math.max(0.001, k), Math.max(0.001, k), Math.max(0.001, k));
        pin.position.y = (1 - pop) * 0.18;
      }
    });
    const drift = shownAt === null ? 0 : clamp01((now - shownAt) / 1000 / DRIFT_SECONDS);
    const yaw = DRIFT_FROM * (1 - (3 * drift * drift - 2 * drift * drift * drift));
    aim(camera, target, distance, yaw);
  }

  function tick(now: number) {
    frame = 0;
    if (!visible || lost) return;
    place(now);
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      shownAt = now;
      awakeUntil = Math.max(awakeUntil, now + DRIFT_SECONDS * 1000 + 100);
      events.onFirstFrame();
    }
    if (now < awakeUntil) frame = requestAnimationFrame(tick);
  }

  function wake(ms = 120) {
    awakeUntil = Math.max(awakeUntil, performance.now() + ms);
    if (!frame && visible && !lost) frame = requestAnimationFrame(tick);
  }

  const unsubscribe = clock.on('change', () => wake());
  const onVisibility = () => {
    visible = document.visibilityState === 'visible' && onScreen;
    if (visible) wake();
  };
  document.addEventListener('visibilitychange', onVisibility);
  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    events.onLost();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  return {
    resize(width, heightPx) {
      renderer.setSize(width, heightPx, false);
      camera.aspect = width / heightPx;
      camera.updateProjectionMatrix();
      distance = Math.max(
        fitDistance(camera, target, height, 0),
        fitDistance(camera, target, height, DRIFT_FROM)
      );
      wake();
    },
    setVisible(next) {
      onScreen = next;
      onVisibility();
    },
    dispose() {
      cancelAnimationFrame(frame);
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      missTop.dispose();
      disposeTree(scene);
      renderer.dispose();
    },
  };
}
