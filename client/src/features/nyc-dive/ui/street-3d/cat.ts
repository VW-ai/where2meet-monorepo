import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { LOGO_OUTLINE, LOGO_PATH } from '../cat-logo-path';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { blobTexture, flatMaterial, Kit } from './kit';

export const CAT_HEIGHT = 0.78;
const FUR = '#26282d';
const PAPER = '#fffdfa';
const STRIDE = 0.4;
const SWING = 0.45;
const LOOK = 1.1;
const HEAD_SCALE = 1.3;
const FACE_TOP = 300;
const FACE_BOTTOM = 932;
const FACE_W = 0.5;
const FACE_H = (FACE_W * (FACE_BOTTOM - FACE_TOP)) / 1024;
const EYES = [258, 770];
const EYE_Y = 560;
const EYE_RX = 150;
const EYE_RY = 140;

export interface CatState {
  x: number;
  turn: number;
  lift: number;
  squash: number;
  nod: number;
  dip: number;
  blink: number;
  flick: number;
}

function faceTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = Math.round((width * (FACE_BOTTOM - FACE_TOP)) / 1024);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) {
    context.scale(width / 1024, width / 1024);
    context.translate(0, -FACE_TOP);
    context.fillStyle = PAPER;
    context.fill(new Path2D(LOGO_OUTLINE));
    context.globalCompositeOperation = 'destination-out';
    context.fill(new Path2D(LOGO_PATH), 'evenodd');
    context.lineWidth = 26;
    context.stroke(new Path2D(LOGO_OUTLINE));
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const faceU = (x: number) => (x / 1024 - 0.5) * FACE_W;
const faceV = (y: number) => (0.5 - (y - FACE_TOP) / (FACE_BOTTOM - FACE_TOP)) * FACE_H;

export interface Cat {
  root: THREE.Group;
  nose: () => THREE.Vector3;
  pose: (state: CatState) => void;
}

export function buildCat(): Cat {
  const fur = new THREE.MeshLambertMaterial({ color: FUR, flatShading: true });
  const lidMaterial = new THREE.MeshBasicMaterial({ color: FUR });
  const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material = fur) =>
    new THREE.Mesh(geometry, material);

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.62),
    new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  root.add(shadow);

  const torso = mesh(new THREE.IcosahedronGeometry(0.5, 1));
  torso.scale.set(0.64, 0.32, 0.3);
  torso.position.set(-0.02, 0.42, 0);
  body.add(torso);

  const legGeometry = mergeGeometries([
    new THREE.CylinderGeometry(0.048, 0.04, 0.32, 6).translate(0, -0.16, 0).toNonIndexed(),
    new THREE.IcosahedronGeometry(0.055, 0).translate(0.015, -0.31, 0),
  ]);
  const legs = (
    [
      [0.19, 0.09],
      [0.19, -0.09],
      [-0.2, 0.09],
      [-0.2, -0.09],
    ] as const
  ).map(([x, z]) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.37, z);
    pivot.add(mesh(legGeometry));
    body.add(pivot);
    return pivot;
  });

  const tailBase = new THREE.Group();
  tailBase.position.set(-0.3, 0.46, 0);
  body.add(tailBase);
  const tailBends = [-0.5, -0.6, -0.5, -0.6];
  const tail = tailBends.reduce<THREE.Group[]>((chain, bend, index) => {
    const joint = new THREE.Group();
    joint.rotation.z = bend;
    const segment = mesh(
      new THREE.CylinderGeometry(0.03, 0.036, 0.17, 5).translate(0, 0.085, 0).rotateZ(Math.PI / 2)
    );
    joint.add(segment);
    const parent = chain[index - 1];
    if (parent) joint.position.set(-0.16, 0, 0);
    (parent ?? tailBase).add(joint);
    return [...chain, joint];
  }, []);

  const head = new THREE.Group();
  head.position.set(0.27, 0.5, 0);
  head.scale.setScalar(HEAD_SCALE);
  body.add(head);
  const front = 0.12 + 0.12 + 0.004;

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(FACE_W, FACE_H),
    new THREE.MeshBasicMaterial({ map: faceTexture(), transparent: true, depthWrite: false })
  );
  face.rotation.y = Math.PI / 2;
  face.position.set(front, 0.08, 0);
  head.add(face);

  const lids = EYES.map((eyeX) => {
    const height = ((2 * EYE_RY) / (FACE_BOTTOM - FACE_TOP)) * FACE_H;
    const lid = new THREE.Mesh(
      new THREE.PlaneGeometry(((2 * EYE_RX) / 1024) * FACE_W, height).translate(0, -height / 2, 0),
      lidMaterial
    );
    lid.rotation.y = Math.PI / 2;
    lid.position.set(front + 0.003, 0.08 + faceV(EYE_Y - EYE_RY), -faceU(eyeX));
    lid.visible = false;
    head.add(lid);
    return lid;
  });

  const hat = 0.275;
  const crown = new Kit()
    .add(new RoundedBoxGeometry(0.24, 0.32, FACE_W + 0.04, 2, 0.1), FUR, [0.12, 0.12, 0])
    .add(new THREE.ConeGeometry(0.065, 0.14, 8), FUR, [0.12, hat + 0.07, 0])
    .add(new THREE.IcosahedronGeometry(0.03, 0), FUR, [0.12, hat + 0.15, 0]);
  [-1, 1].forEach((side) =>
    crown.add(
      new THREE.ConeGeometry(0.13, 0.26, 4),
      FUR,
      [0.13, 0.36, side * 0.17],
      [side * 0.3, 0, 0],
      [0.35, 1, 1]
    )
  );
  [0.045, 0.085].forEach((y) =>
    crown.add(
      new THREE.CylinderGeometry(
        0.067 * (1 - y / 0.14) + 0.002,
        0.067 * (1 - (y - 0.014) / 0.14) + 0.002,
        0.014,
        8
      ),
      PAPER,
      [0.12, hat + y, 0]
    )
  );
  for (let index = 0; index < 9; index += 1) {
    const angle = (index / 9) * Math.PI * 2;
    crown.ball(PAPER, 0.014, [0.12 + Math.cos(angle) * 0.07, hat + 0.008, Math.sin(angle) * 0.07]);
  }
  head.add(crown.build(flatMaterial()));

  const noseSpot = new THREE.Vector3(front + 0.05, 0.02, 0);

  return {
    root,
    nose: () => head.localToWorld(noseSpot.clone()),
    pose({ x, turn, lift, squash, nod, dip, blink, flick }) {
      const phase = (x * Math.PI) / STRIDE;
      const swing = Math.sin(phase) * SWING;
      legs.forEach((leg, index) => {
        leg.rotation.z = index === 0 || index === 3 ? swing : -swing;
      });
      root.position.x = x;
      root.rotation.y = turn;
      body.position.y = lift * CAT_HEIGHT - Math.abs(Math.sin(phase)) * 0.03;
      body.scale.y = squash;
      shadow.scale.setScalar(1 - Math.min(0.4, lift * 1.6));
      head.rotation.z = (-nod * Math.PI) / 180;
      head.rotation.y = -LOOK * Math.cos(turn);
      head.position.y = 0.5 - dip * CAT_HEIGHT;
      tailBase.rotation.x = Math.sin(phase * 0.5) * 0.3;
      tailBase.rotation.z = (flick * Math.PI) / 180;
      tail.forEach((joint, index) => {
        joint.rotation.x = index > 0 ? Math.sin(phase * 0.5 - index * 0.6) * 0.12 : 0;
      });
      lids.forEach((lid) => {
        lid.visible = blink > 0.01;
        lid.scale.y = Math.max(0.01, blink);
      });
    },
  };
}
