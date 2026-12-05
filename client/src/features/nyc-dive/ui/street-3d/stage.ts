import * as THREE from 'three';
import { puffAt, PUFFS, type CatPose } from '../cat-pose';
import type { Mark, Trail } from '../street-strip';
import { buildCat } from './cat';
import { disposeTree, flatMaterial, pawShape } from './kit';
import { buildWorld, COLOR, EDGE_X, OFF_MAP_FROM, WORLD_FROM, WORLD_TO, worldX } from './world';

const FOV = 30;
const MAX_WIDE_FOV = 56;
const FOG_NEAR = 2.2;
const FOG_FAR = 15;
const EYE = new THREE.Vector3(-2.2, 3.7, 8.8);
const LOOK_Y = 0.7;
const LOOK_Z = -0.4;
const LEAD = 0.1;
const MAX_PAWS = 64;
const PRINT_SCALE = 0.36;
const STAMP_SCALE = 0.44;
const POP = 0.012;
const AWAKE_MS = 900;
const TURN_BACK_MS = 250;
const REST_MS = 1600;
const IDLE_GAP_MS = 3400;
const IDLE_ROUNDS = 2;
const BLINK_MS = 220;
const FLICK_AT_MS = 1100;
const FLICK_MS = 600;
const FLICK = [0, 22, -8, 0];

export interface StreetScene {
  trail: Trail | null;
  marks: readonly Mark[];
  sniffing: boolean;
  idleKey: string | null;
}

export interface StreetStage {
  setScene: (scene: StreetScene) => void;
  resize: (width: number, height: number) => void;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

function flickAt(ms: number): number {
  const t = (ms - FLICK_AT_MS) / FLICK_MS;
  if (t <= 0 || t >= 1) return 0;
  const eased = 0.5 - Math.cos(Math.PI * t) / 2;
  const at = eased * (FLICK.length - 1);
  const index = Math.floor(at);
  const from = FLICK[index] ?? 0;
  const to = FLICK[index + 1] ?? 0;
  return from + (to - from) * (at - index);
}

export function createStreetStage(
  canvas: HTMLCanvasElement,
  pose: CatPose,
  events: { onFirstFrame: () => void; onLost: () => void }
): StreetStage {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'low-power',
  });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));

  const scene = new THREE.Scene();
  const sky = new THREE.Color(COLOR.sky);
  const paper = new THREE.Color(COLOR.paper);
  const background = sky.clone();
  const fog = new THREE.Fog(background, 0, 1);
  scene.background = background;
  scene.fog = fog;

  scene.add(new THREE.HemisphereLight('#fffaf0', '#d9cdb9', 2.1));
  const sun = new THREE.DirectionalLight('#fff6ea', 1.5);
  sun.position.set(-3, 7, 5);
  scene.add(sun, sun.target);

  const material = flatMaterial();
  const world = buildWorld(material);
  scene.add(world);

  const cat = buildCat();
  scene.add(cat.root);

  const paws = new THREE.InstancedMesh(
    pawShape(),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }),
    MAX_PAWS
  );
  paws.frustumCulled = false;
  paws.count = 0;
  scene.add(paws);

  const puffMaterials = Array.from(
    { length: PUFFS },
    () => new THREE.MeshLambertMaterial({ color: '#c9bba3', transparent: true, depthWrite: false })
  );
  const puffGeometry = new THREE.IcosahedronGeometry(0.06, 0);
  const puffs = puffMaterials.map((puffMaterial) => {
    const puff = new THREE.Mesh(puffGeometry, puffMaterial);
    puff.visible = false;
    scene.add(puff);
    return puff;
  });

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  const span = 2 * EYE.length() * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const eye = EYE.clone();

  let state: StreetScene = { trail: null, marks: [], sniffing: false, idleKey: null };
  let visible = true;
  let frame = 0;
  let awakeUntil = 0;
  let lastX = pose.x.get();
  let turn = 0;
  let movedAt = 0;
  let heading = 0;
  let lastTime = 0;
  let firstFrame = true;
  let idleRounds = 0;
  let idleStart: number | null = null;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  let lost = false;

  const pawMatrix = new THREE.Matrix4();
  const pawTurn = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(-Math.PI / 2, -Math.PI / 2, 0, 'YXZ')
  );
  const pawColor = new THREE.Color();
  const pawSpot = new THREE.Vector3();
  const pawSize = new THREE.Vector3();

  function placePaw(index: number, spot: number, z: number, size: number, color: string) {
    pawSpot.set(worldX(spot), 0.03 + index * 0.0004, z);
    pawSize.setScalar(Math.max(0.0001, size));
    pawMatrix.compose(pawSpot, pawTurn, pawSize);
    paws.setMatrixAt(index, pawMatrix);
    paws.setColorAt(index, pawColor.set(color));
  }

  function updatePaws(x: number) {
    let index = 0;
    for (const mark of state.marks) {
      if (index >= MAX_PAWS) break;
      placePaw(index, mark.spot, 0.12, STAMP_SCALE, mark.color);
      index += 1;
    }
    const trail = state.trail;
    if (trail) {
      for (const print of trail.prints) {
        if (index >= MAX_PAWS) break;
        const t = (x - print.showAt) / POP;
        const size = t < 0 ? 0 : PRINT_SCALE * (1 + 0.7 * (1 - Math.min(1, t)));
        placePaw(index, print.spot, print.side * 0.1, size, trail.color);
        index += 1;
      }
      if (trail.stamp !== null && index < MAX_PAWS) {
        const stamp = pose.stamp.get();
        placePaw(
          index,
          trail.stamp,
          0,
          stamp <= 0 ? 0 : STAMP_SCALE * (1.9 - 0.9 * stamp),
          trail.color
        );
        index += 1;
      }
    }
    paws.count = index;
    paws.instanceMatrix.needsUpdate = true;
    if (paws.instanceColor) paws.instanceColor.needsUpdate = true;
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
      puff.position.set(
        nose.x + 0.08 + index * 0.08 + t * 0.12,
        nose.y + index * 0.07 + t * 0.14,
        nose.z + 0.08
      );
    });
  }

  function idleNow(now: number) {
    if (idleStart === null) return { blink: 0, flick: 0 };
    const ms = now - idleStart;
    const blink = ms < BLINK_MS ? 1 - Math.abs((ms / BLINK_MS) * 2 - 1) : 0;
    return { blink, flick: flickAt(ms) };
  }

  function scheduleIdle(delay: number) {
    clearTimeout(idleTimer);
    if (idleRounds >= IDLE_ROUNDS) return;
    idleTimer = setTimeout(() => {
      idleRounds += 1;
      idleStart = performance.now();
      wake(FLICK_AT_MS + FLICK_MS + 50);
      scheduleIdle(IDLE_GAP_MS);
    }, delay);
  }

  function render(now: number) {
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0;
    lastTime = now;
    const spot = pose.x.get();
    const x = worldX(spot);
    if (Math.abs(spot - lastX) > 1e-6) {
      heading = spot < lastX ? Math.PI : 0;
      movedAt = now;
    } else if (now - movedAt > TURN_BACK_MS) heading = 0;
    turn += (heading - turn) * Math.min(1, dt * 10);
    lastX = spot;

    const { blink, flick } = idleNow(now);
    cat.pose({
      x,
      turn,
      lift: pose.lift.get(),
      squash: pose.squash.get(),
      nod: pose.nod.get(),
      dip: pose.dip.get(),
      blink,
      flick,
    });
    updatePaws(spot);
    updatePuffs();

    const width = span * camera.aspect;
    const wanted = x + width * LEAD;
    const lookX = Math.min(
      Math.max(wanted, WORLD_FROM + width / 2),
      Math.max(WORLD_FROM + width / 2, WORLD_TO - width / 2)
    );
    camera.position.set(lookX + eye.x, LOOK_Y + eye.y, LOOK_Z + eye.z);
    camera.lookAt(lookX, LOOK_Y, LOOK_Z);
    const off = smooth(OFF_MAP_FROM + 2, EDGE_X + 1, lookX);
    background.copy(sky).lerp(paper, off);
    fog.color.copy(background);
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

  const onMove = () => {
    idleStart = null;
    wake();
    scheduleIdle(REST_MS);
  };
  const unsubscribe = [
    pose.x.on('change', onMove),
    ...[pose.lift, pose.squash, pose.nod, pose.dip, pose.sniff, pose.stamp].map((value) =>
      value.on('change', () => wake())
    ),
  ];

  const onVisibility = () => {
    visible = document.visibilityState === 'visible' && onScreen;
    if (visible) wake(60);
  };
  let onScreen = true;
  document.addEventListener('visibilitychange', onVisibility);

  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    events.onLost();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  return {
    setScene(next) {
      if (next.idleKey !== state.idleKey) {
        idleRounds = 0;
        idleStart = null;
        scheduleIdle(REST_MS);
      }
      state = next;
      wake(60);
    },
    resize(width, height) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      const cap = Math.tan(THREE.MathUtils.degToRad(MAX_WIDE_FOV / 2)) / camera.aspect;
      const fit = Math.min(half, cap);
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(fit));
      eye.copy(EYE).multiplyScalar(half / fit);
      fog.near = eye.length() + FOG_NEAR;
      fog.far = eye.length() + FOG_FAR;
      camera.updateProjectionMatrix();
      wake(60);
    },
    setVisible(next) {
      onScreen = next;
      onVisibility();
    },
    dispose() {
      cancelAnimationFrame(frame);
      clearTimeout(idleTimer);
      unsubscribe.forEach((stop) => stop());
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      disposeTree(scene);
      renderer.dispose();
    },
  };
}
