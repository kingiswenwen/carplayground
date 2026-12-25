import * as T from 'three';
import {Kit, vec, group, cos, sin, TAU, PI, clamp, scarlet, ivory} from './kit';
import type {XYZ} from './kit';
export function cable(k: Kit, root: T.Object3D, radius: number, color: number) {
  const mat = k.finish(color, 0.56, 0.29);
  const path = new T.CatmullRomCurve3([vec(), vec(1, 0), vec(2, 0)]);
  const geo = new T.TubeGeometry(path, 32, radius, 10);
  const mesh = k.put(root, geo, mat);
  mesh.frustumCulled = false;
  mesh.userData.ignoreHit = true;
  const p = geo.getAttribute('position'),
    n = geo.getAttribute('normal');
  const m = vec();
  function recurve(points: T.Vector3[]) {
    path.points = points;
    path.updateArcLengths();
    const frame = path.computeFrenetFrames(32, false);
    for (let i = 0; i <= 32; i++) {
      const vertex = path.getPointAt(i / 32);
      for (let j = 0; j <= 10; j++) {
        const a = (j * TAU) / 10;
        m.copy(frame.normals[i]).multiplyScalar(-cos(a)).addScaledVector(frame.binormals[i], sin(a));
        const index = i * 11 + j;
        n.setXYZ(index, m.x, m.y, m.z);
        const size = radius * (1 + 0.032 * cos(i * 1.97 + a * 3));
        p.setXYZ(index, vertex.x + m.x * size, vertex.y + m.y * size, vertex.z + m.z * size);
      }
    }
    p.needsUpdate = true;
    n.needsUpdate = true;
    geo.computeBoundingSphere();
  }
  function hang(from: T.Vector3, to: T.Vector3, sag: number) {
    const points = [from];
    for (let i = 1; i < 8; i++) {
      const q = i / 8,
        v = from.clone().lerp(to, q);
      v.y = Math.max(radius + 0.024, v.y - 4 * q * (1 - q) * sag);
      points.push(v);
    }
    points.push(to);
    recurve(points);
  }
  return {mesh, recurve, hang};
}
export function hook(k: Kit, parent: T.Object3D) {
  const link = group(parent);
  const brass = k.finish(0xfebb41, 0.32, 0.614);
  const red = k.finish(scarlet, 0.272, 0.23);
  const arc: XYZ[] = [
    [0, 0.241, 0],
    [-0.223, 0.072, 0],
    [-0.286, -0.141, 0],
    [-0.157, -0.304, 0],
    [0.061, -0.329, 0],
    [0.195, -0.219, 0],
    [0.212, -0.056, 0],
  ];
  k.pipe(link, arc, 0.091, red);
  k.ball(link, 0.211, -0.053, 0, 0.09, 0.141, 0.086, red);
  k.cyl(link, 0.019, 0.269, 0, 0.155, 0.192, red, PI / 2);
  k.cyl(link, 0.019, 0.269, 0.105, 0.09, 0.065, brass, PI / 2);
  k.cyl(link, 0, 0.455, 0, 0.109, 0.186, brass);
  k.ring(link, 0.021, 0.623, 0, 0.136, 0.053, red);
  const pin = k.box(link, 0.095, 0.128, 0.029, 0.043, 0.33, 0.074, ivory, 0.021, 0, 0, 0.74);
  return {link, pin};
}
export function mudPool(k: Kit, root: T.Object3D, x: number, z: number, width: number, length: number) {
  const g = group(root, x, 0, z);
  const mat = new T.MeshPhysicalMaterial({
    color: 0x854324,
    roughness: 0.312,
    clearcoat: 0.67,
    clearcoatRoughness: 0.283,
    bumpMap: k.granite,
    bumpScale: 0.028,
  });
  const puddle = new T.CircleGeometry(1, 81).rotateX(-PI / 2),
    p = puddle.attributes.position;
  for (let i = 1; i < p.count; i++) {
    const a = (TAU * (i - 1)) / (p.count - 1);
    const q = 1 + 0.095 * sin(a * 6) + 0.061 * cos(a * 11) + 0.041 * sin(a * 4.03);
    p.setXYZ(i, p.getX(i) * width * 0.5 * q, 0.006, p.getZ(i) * length * 0.5 * q);
  }
  const glaze = k.put(g, puddle, mat, 0, 0.039, 0);
  glaze.castShadow = false;
  const wet = k.finish(0x64351d, 0.34, 0.046);
  for (let i = 0; i < 105; i++) {
    const a = k.random() * TAU,
      b = 0.71 + 0.45 * k.random();
    const r = (0.042 + 0.171 * k.random()) * clamp((1.31 - b) * 2.8, 0.09, 1);
    const clump = k.ball(
      g,
      cos(a) * width * 0.5 * b,
      0.027,
      sin(a) * length * 0.5 * b,
      r * 1.411,
      r * 0.474,
      r,
      i % 2 ? wet : 0x905032,
      false,
    );
    clump.rotation.y = TAU * k.random();
  }
  k.bake(g);
  return g;
}
