import * as THREE from "three";
import type { Finish } from "@/lib/ornaments";

export const treeHeight = 5.55;

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function buildFir() {
  const rand = seededRandom(2026);
  const fillRandom = seededRandom(157);
  const positions: number[] = [];
  const colors: number[] = [];
  const attachments: THREE.Vector3[] = [];
  const bulbs: THREE.Vector3[] = [];
  const deep = new THREE.Color("#0b291b");
  const moss = new THREE.Color("#375c35");
  const bright = new THREE.Color("#709352");
  const frost = new THREE.Color("#a8b7a0");
  const color = new THREE.Color();
  const axis = new THREE.Vector3();
  const cross = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const root = new THREE.Vector3();
  const tip = new THREE.Vector3();
  const offset = new THREE.Vector3();

  function needles(
    from: THREE.Vector3, to: THREE.Vector3, size: number, count: number, exposed: boolean, random = rand,
  ) {
    axis.subVectors(to, from).normalize();
    cross.set(-axis.z, 0, axis.x);
    if (cross.lengthSq() < 0.001) cross.set(1, 0, 0);
    cross.normalize();
    normal.crossVectors(axis, cross).normalize();

    for (let i = 0; i < count; i++) {
      const along = (i + random()) / count;
      const angle = i * 2.39996 + random() * 0.9;
      const spread = size * (0.48 + random() * 0.62) * (1 - 0.46 * along);
      root.lerpVectors(from, to, along);
      tip.copy(root)
        .addScaledVector(axis, spread * 0.65)
        .addScaledVector(cross, Math.cos(angle) * spread)
        .addScaledVector(normal, Math.sin(angle) * spread);
      offset.copy(cross).multiplyScalar(Math.sin(angle) * spread * 0.11)
        .addScaledVector(normal, -Math.cos(angle) * spread * 0.11);
      positions.push(
        root.x + offset.x, root.y + offset.y, root.z + offset.z,
        root.x - offset.x, root.y - offset.y, root.z - offset.z,
        tip.x, tip.y, tip.z,
      );

      const light = random();
      color.copy(deep).lerp(moss, 0.17 + along * 0.25 + light * 0.55);
      colors.push(color.r, color.g, color.b, color.r, color.g, color.b);
      if (exposed && light > 0.975 && tip.y > root.y) color.lerp(frost, 0.63);
      else color.lerp(bright, light * (exposed ? 0.42 : 0.15));
      colors.push(color.r, color.g, color.b);
    }
  }

  for (let row = 0; row < 13; row++) {
    const fraction = row / 13;
    const elevation = 0.84 + row * 0.34;
    const count = Math.round(11 - fraction * 6);
    for (let branch = 0; branch < count; branch++) {
      const angle = row * 1.91 + (branch + rand() * 0.37) / count * Math.PI * 2;
      const length = (0.28 + 1.76 * Math.pow(1 - fraction, 0.88)) * (0.79 + rand() * 0.25);
      const dir = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
      const side = new THREE.Vector3(-dir.z, 0, dir.x);
      const start = new THREE.Vector3(0, elevation + (rand() - 0.5) * 0.23, 0);

      function at(t: number) {
        const point = start.clone().addScaledVector(dir, length * t);
        point.y += length * (0.27 * t - 0.47 * t * t + 0.12 * t * t * t);
        return point;
      }

      needles(at(0.06), at(0.58), 0.28, 64, false);
      needles(at(0.54), at(1.05), 0.235, 56, true);
      for (let twig = 0; twig < 10; twig++) {
        const t = 0.15 + twig * 0.083;
        const from = at(t);
        const scale = (0.19 + rand() * 0.12) * length * (1 - t * 0.73);
        const to = from.clone().addScaledVector(side, scale * (twig % 2 ? 1 : -1))
          .addScaledVector(dir, scale * (0.57 + rand() * 0.55));
        to.y += (rand() - 0.29) * 0.20;
        needles(from, to, 0.125 + Math.min(length, 1.8) * 0.044, 30, t > 0.4);
      }

      // Fill the gaps between tiers while keeping the main branch and ornament coordinates.
      for (let twig = 0; twig < 10; twig++) {
        const t = 0.08 + twig * 0.083;
        const spread = length * (0.17 + fillRandom() * 0.12) * (1 - t * 0.6);
        const from = at(t);
        const to = from.clone().addScaledVector(dir, spread * 0.7)
          .addScaledVector(side, spread * (twig % 2 ? 1 : -1));
        to.y += (twig % 4 < 2 ? 1 : -1) * (0.1 + fillRandom() * 0.18);
        needles(from, to, 0.16 + length * 0.03, 26, t > 0.5, fillRandom);
      }

      if (row < 12) {
        const attachment = at(0.89).addScaledVector(dir, 0.13);
        attachments.push(attachment);
        if (rand() > 0.23) {
          const bulb = at(0.9 + rand() * 0.13).addScaledVector(dir, 0.1);
          bulb.y += (rand() - 0.55) * 0.23;
          bulbs.push(bulb);
        }
      }
    }
  }

  needles(new THREE.Vector3(0, 4.85, 0), new THREE.Vector3(0, 5.44, 0), 0.21, 100, true);
  for (let shoot = 0; shoot < 7; shoot++) {
    const angle = shoot * Math.PI * 2 / 7;
    const top = new THREE.Vector3(Math.cos(angle) * 0.22, 5.27 + fillRandom() * 0.13, Math.sin(angle) * 0.22);
    needles(new THREE.Vector3(0, 4.95, 0), top, 0.14, 30, true, fillRandom);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const foliage = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.83, side: THREE.DoubleSide,
  }));

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.11, 5.22, 10),
    new THREE.MeshStandardMaterial({ color: "#392c20", roughness: 0.9 }),
  );
  trunk.position.y = 2.63;
  return { foliage, trunk, attachments, bulbs };
}

export function makeFinishes() {
  return {
    chrome: new THREE.MeshStandardMaterial({ color: "#edf0f7", metalness: 1, roughness: 0.12 }),
    white: new THREE.MeshPhysicalMaterial({
      color: "#fff9ee", metalness: 0.16, roughness: 0.23, clearcoat: 0.65,
    }),
    green: new THREE.MeshPhysicalMaterial({
      color: "#007d55", metalness: 0.68, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.12,
    }),
  } satisfies Record<Finish, THREE.Material>;
}

export function makeCloverGeometry(size: number) {
  const shape = new THREE.Shape();
  for (let leaf = 0; leaf < 4; leaf++) {
    const angle = Math.PI / 4 - leaf * Math.PI / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const rotate = (x: number, y: number): [number, number] => [x * cos - y * sin, x * sin + y * cos];
    if (leaf === 0) shape.moveTo(...rotate(-0.105, 0.105));
    shape.bezierCurveTo(...rotate(-0.44, 0.28), ...rotate(-0.31, 0.64), ...rotate(-0.12, 0.56));
    shape.bezierCurveTo(...rotate(-0.06, 0.55), ...rotate(-0.02, 0.52), ...rotate(0, 0.5));
    shape.bezierCurveTo(...rotate(0.02, 0.52), ...rotate(0.06, 0.55), ...rotate(0.12, 0.56));
    shape.bezierCurveTo(...rotate(0.31, 0.64), ...rotate(0.44, 0.28), ...rotate(0.105, 0.105));
  }
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.073, bevelEnabled: true, bevelSize: 0.032, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 7,
  });
  geometry.center();
  return geometry.scale(size, size, size);
}

export function makeStarGeometry() {
  const shape = new THREE.Shape();
  for (let point = 0; point < 10; point++) {
    const angle = Math.PI / 2 + point * Math.PI / 5;
    const radius = point % 2 ? 0.125 : 0.295;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.025, bevelSegments: 3,
  });
  return geometry.center();
}
