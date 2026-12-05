import * as THREE from 'three';
import type { MotionValue } from 'motion/react';
import { arcOfBlocks, labelBearing, RING_BLOCKS, viewCenter, type FromHome } from '../globe';
import {
  laneStart,
  PIN_DELAY,
  PIN_SECONDS,
  ROAD_SECONDS,
  ZONE_NAMES,
  type Lane,
} from '../walk-map';
import { buildGlobe, buildTown, groundAt, localPoint, RADIUS } from './globe-world';
import { disposeTree, flatMaterial, labelTexture, missTexture } from './kit';
import type { Fonts } from './table';
import type { Stage, StageEvents } from './use-stage-canvas';

const FOV = 26;
const TILT = THREE.MathUtils.degToRad(18);
const FILL = 0.94;
const DRIFT_FROM = 0.35;
const DRIFT_SECONDS = 7;
const PIN_SCALE = 1.9;
const MIN_ARC = 5;
const DOT_DEGREES = 2.2;
const MIN_LABEL_FACING = 0.3;
const LABEL = '#6b6457';

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeBack = (t: number) => {
  const c = 1.56;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function zoneLabel(text: string, font: string): { texture: THREE.CanvasTexture; aspect: number } {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const size = 44;
  if (context) context.font = `700 ${size}px ${font}`;
  const width = Math.ceil((context?.measureText(text).width ?? size * 5) + size * 0.6);
  canvas.width = width;
  canvas.height = Math.ceil(size * 1.5);
  if (context) {
    context.font = `700 ${size}px ${font}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.lineJoin = 'round';
    context.lineWidth = 10;
    context.strokeStyle = 'rgba(255,253,250,0.9)';
    context.strokeText(text, width / 2, canvas.height / 2);
    context.fillStyle = LABEL;
    context.fillText(text, width / 2, canvas.height / 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { texture, aspect: width / canvas.height };
}

/**
 * The world walk's summary: each walk from home for its blocks, a pin where each answer really
 * is, and the globe turned so home and the pins face the camera together.
 */
export function createGlobeSummaryStage(
  canvas: HTMLCanvasElement,
  lanes: readonly Lane[],
  clock: MotionValue<number>,
  fonts: Fonts,
  events: StageEvents
): Stage {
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
  const sun = new THREE.DirectionalLight('#fff6ea', 1.3);
  sun.position.set(-3, 8, 4);
  scene.add(sun);

  const bearings = lanes.map((lane) => lane?.bearing ?? 0);
  const material = flatMaterial();
  const globe = buildGlobe(material);
  globe.add(buildTown(material, bearings));
  const pinAt = (lane: Exclude<Lane, null>): FromHome =>
    'miss' in lane
      ? { bearing: lane.bearing, arc: MIN_ARC }
      : (lane.at ?? { bearing: lane.bearing, arc: Math.max(MIN_ARC, arcOfBlocks(lane.blocks)) });
  const framed = new THREE.Group();
  const [cx, cy, cz] = viewCenter(lanes.flatMap((lane) => (lane ? [pinAt(lane)] : [])));
  framed.quaternion.setFromUnitVectors(new THREE.Vector3(cx, cy, cz), new THREE.Vector3(0, 1, 0));
  framed.add(globe);
  const spin = new THREE.Group();
  spin.add(framed);
  scene.add(spin);

  const up = new THREE.Vector3(0, 1, 0);
  const spot = new THREE.Vector3();
  const onSurface = (object: THREE.Object3D, bearing: number, arc: number, lift = 0) => {
    localPoint(bearing, arc, spot);
    object.quaternion.setFromUnitVectors(up, spot);
    object.position.copy(spot).multiplyScalar(groundAt(spot) + lift);
  };

  const between = labelBearing(bearings);
  const bounds = [0, ...RING_BLOCKS.map(arcOfBlocks), arcOfBlocks(100)];
  const facing = new THREE.Vector3();
  ZONE_NAMES.forEach((name, zone) => {
    const arc = zone === 0 ? 12 : ((bounds[zone] ?? 0) + (bounds[zone + 1] ?? 0)) / 2;
    // Labels draw over the globe, so one round the back would show through it.
    localPoint(between, arc, facing).applyQuaternion(framed.quaternion);
    if (facing.y < MIN_LABEL_FACING) return;
    const { texture, aspect } = zoneLabel(name, fonts.hand);
    const label = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false })
    );
    const height = 0.42;
    label.scale.set(height * aspect, height, 1);
    onSurface(label, between, arc, 0.12);
    label.renderOrder = 1;
    globe.add(label);
  });

  const dotGeometry = new THREE.CylinderGeometry(0.028, 0.028, 0.02, 8);
  const pinHead = new THREE.IcosahedronGeometry(0.075, 1);
  const pinTip = new THREE.ConeGeometry(0.06, 0.12, 8).rotateX(Math.PI);
  const missDisc = new THREE.CylinderGeometry(0.085, 0.085, 0.025, 20);
  const missTop = missTexture();

  const routeDots = lanes.flatMap((lane, index) => {
    if (!lane || 'miss' in lane) return [];
    const end = Math.max(MIN_ARC, arcOfBlocks(lane.blocks));
    const count = Math.max(1, Math.floor(end / DOT_DEGREES));
    return Array.from({ length: count }, (_, at) => {
      const place = new THREE.Object3D();
      onSurface(place, lane.bearing, (at + 0.5) * DOT_DEGREES, 0.004);
      return { index, share: (at + 0.5) / count, place, color: lane.color };
    });
  });
  const dots = new THREE.InstancedMesh(
    dotGeometry,
    new THREE.MeshLambertMaterial({ flatShading: true }),
    Math.max(1, routeDots.length)
  );
  dots.count = routeDots.length;
  const tint = new THREE.Color();
  routeDots.forEach((dot, at) => dots.setColorAt(at, tint.set(dot.color)));
  globe.add(dots);

  const pins = lanes.map((lane, index) => {
    if (!lane) return null;
    const { bearing, arc } = pinAt(lane);
    const marker = new THREE.Group();
    const inner = new THREE.Group();
    marker.add(inner);
    if (!('miss' in lane)) {
      const color = new THREE.MeshLambertMaterial({ color: lane.color, flatShading: true });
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
      inner.add(tip, head, label);
      onSurface(marker, bearing, arc);
    } else {
      const disc = new THREE.Mesh(missDisc, [
        new THREE.MeshLambertMaterial({ color: '#fffdfa' }),
        new THREE.MeshBasicMaterial({ map: missTop }),
        new THREE.MeshLambertMaterial({ color: '#fffdfa' }),
      ]);
      disc.position.y = 0.0125;
      inner.add(disc);
      onSurface(marker, bearing, arc);
    }
    // A pin round the back stays off, or its number would show through the globe.
    marker.visible = localPoint(bearing, arc, facing).applyQuaternion(framed.quaternion).y >= 0;
    globe.add(marker);
    return { index, inner };
  });

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.up.set(0, 0, -1);
  let distance = 12;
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
      dot.place.scale.setScalar(dot.share <= road ? 1 : 0);
      dot.place.updateMatrix();
      dots.setMatrixAt(at, dot.place.matrix);
    });
    dots.instanceMatrix.needsUpdate = true;
    pins.forEach((pin) => {
      if (!pin) return;
      const pop = clamp01((t - laneStart(pin.index) - PIN_DELAY) / PIN_SECONDS);
      pin.inner.visible = pop > 0;
      pin.inner.scale.setScalar(Math.max(0.001, easeBack(pop) * PIN_SCALE));
      pin.inner.position.y = (1 - pop) * 0.18;
    });
    const drift = shownAt === null ? 0 : clamp01((now - shownAt) / 1000 / DRIFT_SECONDS);
    spin.rotation.y = DRIFT_FROM * (1 - (3 * drift * drift - 2 * drift * drift * drift));
    camera.position.set(0, Math.cos(TILT), Math.sin(TILT)).multiplyScalar(distance);
    camera.lookAt(0, 0, 0);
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
    resize(width, height) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      const half = THREE.MathUtils.degToRad(FOV / 2);
      const fit = Math.min(half, Math.atan(Math.tan(half) * camera.aspect));
      distance = (RADIUS * 1.06) / Math.sin(fit) / FILL;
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
