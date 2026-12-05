import * as THREE from 'three';
import { puffAt, PUFFS, type CatPose } from '../cat-pose';
import { arcOfSpot, type GlobePin } from '../globe';
import { START } from '../street';
import type { Mark, Trail } from '../street-strip';
import { buildCat } from './cat';
import {
  buildGlobe,
  buildTown,
  GLOBE_COLOR,
  groundAt,
  localForward,
  localPoint,
  RADIUS,
} from './globe-world';
import { createIdle } from './idle';
import { disposeTree, flatMaterial, pawShape } from './kit';

const FOV = 30;
const VIEW_WIDTH = [4.6, 9.4] as const;
const VIEW_PER_ASPECT = 2.6;
const EYE = new THREE.Vector3(0, 3.4, 6.6);
const LOOK = new THREE.Vector3(0.5, RADIUS - 0.35, 0);
const CAT_SCALE = 0.62;
const MAX_PAWS = 96;
const PRINT_SCALE = 0.36 * CAT_SCALE;
const STAMP_SCALE = 0.44 * CAT_SCALE;
const PRINT_SIDE = 0.1 * CAT_SCALE;
const POP = 0.012;
const AWAKE_MS = 900;
const TURN_BACK_MS = 250;
const HOME_ARC = 0.4;
const RAD = Math.PI / 180;

export interface GlobeScene {
  trail: Trail | null;
  marks: readonly Mark[];
  pins: readonly GlobePin[];
  sniffing: boolean;
  idleKey: string | null;
  lane: number;
  /** Each round's bearing from home, in round order. */
  bearings: readonly number[];
}

export interface GlobeStage {
  setScene: (scene: GlobeScene) => void;
  resize: (width: number, height: number) => void;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

const turnToward = (from: number, to: number, share: number) =>
  from + (((to - from + 540) % 360) - 180) * share;

export function createGlobeStage(
  canvas: HTMLCanvasElement,
  pose: CatPose,
  bearings: readonly number[],
  events: { onFirstFrame: () => void; onLost: () => void }
): GlobeStage {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'low-power',
  });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(GLOBE_COLOR.sky);
  scene.add(new THREE.HemisphereLight('#fffaf0', '#d9cdb9', 2.1));
  const sun = new THREE.DirectionalLight('#fff6ea', 1.5);
  sun.position.set(-3, 7, 5);
  scene.add(sun);

  const material = flatMaterial();
  const globe = buildGlobe(material);
  scene.add(globe);
  let town = buildTown(material, bearings);
  globe.add(town);

  const pinHead = new THREE.IcosahedronGeometry(0.075, 1);
  const pinTip = new THREE.ConeGeometry(0.06, 0.12, 8).rotateX(Math.PI);
  const pinGroup = new THREE.Group();
  globe.add(pinGroup);

  const holder = new THREE.Group();
  holder.scale.setScalar(CAT_SCALE);
  scene.add(holder);
  const cat = buildCat();
  holder.add(cat.root);

  const paws = new THREE.InstancedMesh(
    pawShape(),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }),
    MAX_PAWS
  );
  paws.frustumCulled = false;
  paws.count = 0;
  globe.add(paws);

  const puffMaterials = Array.from(
    { length: PUFFS },
    () => new THREE.MeshLambertMaterial({ color: '#c9bba3', transparent: true, depthWrite: false })
  );
  const puffGeometry = new THREE.IcosahedronGeometry(0.06 * CAT_SCALE, 0);
  const puffs = puffMaterials.map((puffMaterial) => {
    const puff = new THREE.Mesh(puffGeometry, puffMaterial);
    puff.visible = false;
    scene.add(puff);
    return puff;
  });

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  const eye = EYE.clone();

  let state: GlobeScene = {
    trail: null,
    marks: [],
    pins: [],
    sniffing: false,
    idleKey: null,
    lane: 0,
    bearings,
  };
  const bearingOfLane = (lane: number) => state.bearings[lane] ?? 0;
  let bearing: number | null = null;
  let visible = true;
  let onScreen = true;
  let frame = 0;
  let awakeUntil = 0;
  let lastSpot = pose.x.get();
  let turn = 0;
  let heading = 0;
  let movedAt = 0;
  let lastTime = 0;
  let ground = RADIUS;
  let firstFrame = true;
  let lost = false;

  const point = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const side = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const pawMatrix = new THREE.Matrix4();
  const pawTurn = new THREE.Matrix4().makeRotationFromEuler(
    new THREE.Euler(-Math.PI / 2, -Math.PI / 2, 0, 'YXZ')
  );
  const pawColor = new THREE.Color();
  const pawSize = new THREE.Vector3();

  function placePaw(
    index: number,
    laneBearing: number,
    spot: number,
    offset: number,
    size: number,
    color: string
  ) {
    const arc = arcOfSpot(spot);
    localPoint(laneBearing, arc, point);
    localForward(laneBearing, arc, forward);
    side.crossVectors(forward, point);
    const height = groundAt(point) + 0.008 + index * 0.0003;
    basis.makeBasis(forward, point, side);
    pawMatrix.multiplyMatrices(basis, pawTurn);
    pawMatrix.scale(pawSize.setScalar(Math.max(0.0001, size)));
    pawMatrix.setPosition(point.multiplyScalar(height).addScaledVector(side, offset));
    paws.setMatrixAt(index, pawMatrix);
    paws.setColorAt(index, pawColor.set(color));
  }

  function updatePaws(spot: number, laneBearing: number) {
    let index = 0;
    for (const mark of state.marks) {
      if (index >= MAX_PAWS) break;
      placePaw(index, bearingOfLane(mark.lane), mark.spot, 0, STAMP_SCALE, mark.color);
      index += 1;
    }
    const trail = state.trail;
    if (trail) {
      for (const print of trail.prints) {
        if (index >= MAX_PAWS) break;
        const t = (spot - print.showAt) / POP;
        const size = t < 0 ? 0 : PRINT_SCALE * (1 + 0.7 * (1 - Math.min(1, t)));
        placePaw(index, laneBearing, print.spot, print.side * PRINT_SIDE, size, trail.color);
        index += 1;
      }
      if (trail.stamp !== null && index < MAX_PAWS) {
        const stamp = pose.stamp.get();
        const size = stamp <= 0 ? 0 : STAMP_SCALE * (1.9 - 0.9 * stamp);
        placePaw(index, laneBearing, trail.stamp, 0, size, trail.color);
        index += 1;
      }
    }
    paws.count = index;
    paws.instanceMatrix.needsUpdate = true;
    if (paws.instanceColor) paws.instanceColor.needsUpdate = true;
  }

  const up = new THREE.Vector3(0, 1, 0);
  const pinSpot = new THREE.Vector3();
  function setPins(pins: readonly GlobePin[]) {
    pinGroup.children.forEach((child) => {
      child.traverse((part) => {
        if (part instanceof THREE.Mesh) (part.material as THREE.Material).dispose();
      });
    });
    pinGroup.clear();
    for (const pin of pins) {
      const color = new THREE.MeshLambertMaterial({ color: pin.color, flatShading: true });
      const marker = new THREE.Group();
      const tip = new THREE.Mesh(pinTip, color);
      tip.position.y = 0.06;
      const head = new THREE.Mesh(pinHead, color);
      head.position.y = 0.15;
      marker.add(tip, head);
      marker.scale.setScalar(1.6 * CAT_SCALE);
      localPoint(pin.bearing, pin.arc, pinSpot);
      marker.quaternion.setFromUnitVectors(up, pinSpot);
      marker.position.copy(pinSpot).multiplyScalar(groundAt(pinSpot));
      pinGroup.add(marker);
    }
  }

  function setTown(next: readonly number[]) {
    globe.remove(town);
    town.geometry.dispose();
    town = buildTown(material, next);
    globe.add(town);
  }

  function updatePuffs() {
    const sniff = state.sniffing ? pose.sniff.get() : 0;
    const nose = sniff > 0 ? cat.nose() : null;
    puffs.forEach((puff, index) => {
      const t = 1 - (1 - puffAt(sniff, index)) ** 2;
      puff.visible = nose !== null && t > 0 && t < 1;
      if (!nose || !puff.visible) return;
      puffMaterials[index]!.opacity = t < 0.5 ? t * 1.4 : (1 - t) * 1.4;
      puff.scale.setScalar(0.4 + 1.2 * t);
      const k = CAT_SCALE;
      puff.position.set(
        nose.x + (0.08 + index * 0.08 + t * 0.12) * k,
        nose.y + (index * 0.07 + t * 0.14) * k,
        nose.z + 0.08 * k
      );
    });
  }

  function render(now: number) {
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0;
    lastTime = now;
    const spot = pose.x.get();
    const arc = arcOfSpot(spot);
    const wanted = bearingOfLane(state.lane);
    if (bearing === null) bearing = wanted;
    else if (arc < HOME_ARC) bearing = turnToward(bearing, wanted, Math.min(1, dt * 5));

    if (Math.abs(spot - lastSpot) > 1e-6) {
      heading = spot < lastSpot ? Math.PI : 0;
      movedAt = now;
    } else if (now - movedAt > TURN_BACK_MS) heading = 0;
    turn += (heading - turn) * Math.min(1, dt * 10);
    lastSpot = spot;

    localPoint(bearing, arc, point);
    localForward(bearing, arc, forward);
    side.crossVectors(forward, point);
    basis.makeBasis(forward, point, side).transpose();
    globe.quaternion.setFromRotationMatrix(basis);
    const under = groundAt(point);
    ground = dt === 0 ? under : ground + (under - ground) * Math.min(1, dt * 14);
    holder.position.set(0, ground, 0);

    const { blink, flick } = idle.at(now);
    cat.pose({
      x: (arc * RAD * RADIUS) / CAT_SCALE,
      turn,
      lift: pose.lift.get(),
      squash: pose.squash.get(),
      nod: pose.nod.get(),
      dip: pose.dip.get(),
      blink,
      flick,
    });
    cat.root.position.x = 0;
    updatePaws(spot, bearing);
    updatePuffs();

    camera.position.copy(LOOK).add(eye);
    camera.lookAt(LOOK);
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      events.onFirstFrame();
    }
  }

  function tick(now: number) {
    frame = 0;
    if (!visible || lost) return;
    render(now);
    if (now < awakeUntil) frame = requestAnimationFrame(tick);
    else lastTime = 0;
  }

  function wake(ms = AWAKE_MS) {
    awakeUntil = Math.max(awakeUntil, performance.now() + ms);
    if (!frame && visible && !lost) frame = requestAnimationFrame(tick);
  }

  const idle = createIdle(wake);
  const unsubscribe = [
    pose.x.on('change', () => {
      idle.moved();
      wake();
    }),
    ...[pose.lift, pose.squash, pose.nod, pose.dip, pose.sniff, pose.stamp].map((value) =>
      value.on('change', () => wake())
    ),
  ];

  const onVisibility = () => {
    visible = document.visibilityState === 'visible' && onScreen;
    if (visible) wake(60);
  };
  document.addEventListener('visibilitychange', onVisibility);

  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    events.onLost();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  return {
    setScene(next) {
      if (next.idleKey !== state.idleKey) idle.restart();
      const turning = next.lane !== state.lane && pose.x.get() - START < 1e-3;
      const pinKey = (scene: GlobeScene) => scene.pins.map((pin) => pin.key).join();
      if (next.bearings.join() !== state.bearings.join()) setTown(next.bearings);
      if (pinKey(next) !== pinKey(state)) setPins(next.pins);
      state = next;
      wake(turning ? 1400 : 60);
    },
    resize(width, height) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const want = Math.min(
        VIEW_WIDTH[1],
        Math.max(VIEW_WIDTH[0], camera.aspect * VIEW_PER_ASPECT)
      );
      const seen = 2 * Math.tan((FOV / 2) * RAD) * camera.aspect * EYE.length();
      eye.copy(EYE).multiplyScalar(want / seen);
      camera.fov = FOV;
      camera.updateProjectionMatrix();
      wake(60);
    },
    setVisible(next) {
      onScreen = next;
      onVisibility();
    },
    dispose() {
      cancelAnimationFrame(frame);
      idle.dispose();
      unsubscribe.forEach((stop) => stop());
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      disposeTree(scene);
      renderer.dispose();
    },
  };
}
