import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MISS_INK } from '../hud';
import { PAW_PADS } from '../paw';

const PAPER = '#fffdfa';

export const flatMaterial = () =>
  new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

type Spot = [x: number, y: number, z: number];

export class Kit {
  private parts: THREE.BufferGeometry[] = [];
  private color = new THREE.Color();

  add(
    geometry: THREE.BufferGeometry,
    color: string,
    [x, y, z]: Spot,
    rotation: Spot = [0, 0, 0],
    scale: Spot = [1, 1, 1]
  ): this {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (flat !== geometry) geometry.dispose();
    flat.deleteAttribute('uv');
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
      new THREE.Vector3(...scale)
    );
    flat.applyMatrix4(matrix);
    this.color.set(color);
    const count = flat.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      colors[index * 3] = this.color.r;
      colors[index * 3 + 1] = this.color.g;
      colors[index * 3 + 2] = this.color.b;
    }
    flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.parts.push(flat);
    return this;
  }

  box(color: string, [w, h, d]: Spot, [x, y, z]: Spot, turn = 0): this {
    return this.add(new THREE.BoxGeometry(w, h, d), color, [x, y + h / 2, z], [0, turn, 0]);
  }

  slab(color: string, [x0, x1]: [number, number], [z0, z1]: [number, number], y = 0, h = 0.02) {
    return this.box(color, [x1 - x0, h, z1 - z0], [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  }

  cylinder(color: string, radius: number, height: number, [x, y, z]: Spot, segments = 7): this {
    return this.add(new THREE.CylinderGeometry(radius, radius, height, segments), color, [
      x,
      y + height / 2,
      z,
    ]);
  }

  cone(color: string, radius: number, height: number, [x, y, z]: Spot, segments = 6): this {
    return this.add(new THREE.ConeGeometry(radius, height, segments), color, [
      x,
      y + height / 2,
      z,
    ]);
  }

  ball(color: string, radius: number, spot: Spot, scale: Spot = [1, 1, 1]): this {
    return this.add(new THREE.IcosahedronGeometry(radius, 0), color, spot, [0, 0, 0], scale);
  }

  build(material: THREE.Material): THREE.Mesh {
    const merged = mergeGeometries(this.parts);
    this.parts.forEach((part) => part.dispose());
    this.parts = [];
    merged.computeBoundingSphere();
    return new THREE.Mesh(merged, material);
  }
}

export function disposeTree(root: THREE.Object3D) {
  root.traverse((node) => {
    if (node instanceof THREE.Mesh || node instanceof THREE.Sprite) {
      node.geometry.dispose();
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      materials.forEach((material: THREE.Material & { map?: THREE.Texture | null }) => {
        material.map?.dispose();
        material.dispose();
      });
    }
  });
}

export function blobTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(60,48,36,0.55)');
    gradient.addColorStop(0.55, 'rgba(60,48,36,0.25)');
    gradient.addColorStop(1, 'rgba(60,48,36,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  }
  return new THREE.CanvasTexture(canvas);
}

export function pawShape(): THREE.ShapeGeometry {
  const shapes = PAW_PADS.map(([cx, cy, rx, ry]) => {
    const shape = new THREE.Shape();
    shape.absellipse((cx - 12) / 30, (11 - cy) / 30, rx / 30, ry / 30, 0, Math.PI * 2, false, 0);
    return shape;
  });
  return new THREE.ShapeGeometry(shapes, 6);
}

export function labelTexture(text: string, font: string): THREE.CanvasTexture {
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

export function missTexture(): THREE.CanvasTexture {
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
