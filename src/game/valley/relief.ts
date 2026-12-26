import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {World} from './world';
import type {Mark} from '../../services/storage';
import {PI, TAU, group, cos, sin, ivory, gold, lagoon, scarlet} from './kit';
import {checkers, stash} from './worksite';
import {badge} from './friends';

type Print = Mark & {turn: number};
type Batch = {mesh: T.InstancedMesh; count: number};

// One instanced batch per shape. Every impression has a sidewall, a rounded
// edge and a cast shadow. A 300-mark painting costs the same draw calls as one.
export function relief(w: World, parent: T.Group, width: number, height: number, base: number) {
  const garden = w.id === 'C01';
  const {k} = w;
  const blocks = new Map<string, Batch>();
  const matrix = new T.Matrix4(),
    euler = new T.Euler(),
    rotation = new T.Quaternion();
  const position = new T.Vector3(),
    scale = new T.Vector3(),
    ink = new T.Color();
  function plates(key: string) {
    const shape = new T.Shape();
    if (key === 'stripe') {
      const left = new RoundedBoxGeometry(0.118, 0.022, 0.154, 1, 0.011);
      const a = left.clone().translate(0, 0.014, -0.304);
      const b = left.clone().translate(0, 0.014, 0.304);
      left.dispose();
      const pair = mergeGeometries([a, b]);
      a.dispose();
      b.dispose();
      return pair;
    }
    if (key === 'star') {
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 0.287 : 0.573,
          a = PI / 2 + (i * PI) / 5;
        if (i === 0) shape.moveTo(r * cos(a), r * sin(a));
        else shape.lineTo(r * cos(a), r * sin(a));
      }
    } else if (key === 'leaf') {
      shape.moveTo(0.376, 0.445);
      shape.bezierCurveTo(-0.041, 0.394, -0.689, 0.252, -0.318, -0.302);
      shape.bezierCurveTo(0.218, -0.471, 0.519, -0.253, 0.376, 0.445);
    } else if (key === 'sun') {
      for (let j = 0; j < 16; j++) {
        const r = j % 2 ? 0.317 : 0.527,
          a = (j * PI) / 8;
        if (j === 0) shape.moveTo(r * cos(a), r * sin(a));
        else shape.lineTo(r * cos(a), r * sin(a));
      }
    }
    shape.closePath();
    return new T.ExtrudeGeometry(shape, {
      depth: 0.103,
      bevelSize: 0.027,
      bevelThickness: 0.023,
      bevelSegments: 3,
      curveSegments: 16,
    }).rotateX(-PI / 2);
  }
  const add = (
    key: string,
    geo: () => T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    c: string | number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    let set = blocks.get(key);
    if (!set) {
      const material = k.keep(
        new T.MeshStandardMaterial({roughness: key === 'stripe' ? 0.221 : 0.385, metalness: 0.093}),
      );
      const m = new T.InstancedMesh(geo(), material, 300);
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      m.frustumCulled = false;
      m.receiveShadow = true;
      m.castShadow = key !== 'stripe';
      m.count = 0;
      m.userData.ignoreHit = true;
      set = {mesh: m, count: 0};
      blocks.set(key, set);
      parent.add(m);
    }
    if (set.count >= 300) return;
    const q = set.count++;
    position.set(x, y, z);
    scale.set(sx, sy, sz);
    rotation.setFromEuler(euler.set(rx, ry, rz, 'YXZ'));
    set.mesh.setColorAt(q, ink.set(c));
    set.mesh.setMatrixAt(q, matrix.compose(position, rotation, scale));
  };
  const petal = () => {
    const parts = Array.from({length: 7}, (_, i) => {
      const a = (i * TAU) / 7;
      return new T.SphereGeometry(1, 10, 6)
        .scale(0.157, 0.114, 0.272)
        .translate(0, 0, 0.234)
        .rotateY(a)
        .toNonIndexed();
    });
    const g = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    return g;
  };
  const stem = () => new T.CylinderGeometry(0.038, 0.053, 0.741, 9);
  const pea = () => new T.SphereGeometry(1, 10, 8);
  const vein = () => new T.CapsuleGeometry(0.026, 0.763, 3, 8);
  const show = (items: Print[]) => {
    for (const g of blocks.values()) g.count = 0;
    items.forEach(({x, y, shape, color, turn}, j) => {
      const u = (x - 0.5) * width,
        v = (y - 0.5) * height,
        h = base + 0.025 + (j % 17) * 0.0011;
      if (garden && shape !== 'stripe') {
        const top = h + 0.663 + 0.102 * sin(j * 4.719);
        add('root', pea, u, h + 0.047, v, 0.439, 0.119, 0.397, 0x68a23d);
        add('stem', stem, u, h + 0.344, v, 0.971, (top - h) / 0.74, 0.95, 0x387a42);
        add('bud', pea, u - 0.104, h + 0.357, v, 0.08, 0.176, 0.074, 0x87bc53, 0, 0.073, 0.862);
        if (shape === 'leaf') {
          add('leaf', () => plates('leaf'), u, top - 0.04, v, 1, 1, 1, color, 0.238, 0.171, 0.183);
          add('leaf-edge', vein, u, top + 0.088, v, 0.764, 1, 0.654, 0xa6ebe3, 0, -PI / 4, PI / 2);
        } else {
          if (shape === 'sun') add('sun', () => plates('sun'), u, top, v, 1, 1, 1, color, 0.66, j * 0.31);
          else add('flower', petal, u, top, v, 1, 1, 1, color, 0.441, j * 0.31);
          add(
            'centre',
            pea,
            u,
            top + 0.106,
            v + 0.052,
            0.193,
            0.141,
            0.193,
            shape === 'star' ? 0xffd455 : ivory,
            0.446,
          );
        }
      } else {
        add(
          shape,
          shape === 'flower' ? petal : () => plates(shape),
          u,
          shape === 'stripe' ? base + 0.001 + (j % 29) * 0.00046 : h,
          v,
          1,
          1,
          1,
          color,
          0,
          -turn,
        );
        if (shape === 'leaf')
          add('vein', vein, u, h + 0.124, v, 0.812, 1, 0.746, 0xb5f1ca, 0, -PI / 4, PI / 2);
        if (shape === 'sun' || shape === 'flower')
          add('centre', pea, u, h + 0.139, v, 0.278, 0.077, 0.278, 0xffde49);
      }
    });
    for (const {mesh, count} of blocks.values()) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    w.invalidate(true);
  };
  return show;
}

export function atelier(w: World, table: T.Group) {
  const {k} = w,
    {box, cyl, ring} = k;
  const g = group(table),
    plants = w.id === 'C01',
    tracks = w.id === 'A02';
  const trim = k.finish(plants ? 0x1d8362 : tracks ? 0x194f62 : 0x196e86, 0.341, 0.16);
  const brass = k.finish(0xf1ad46, 0.19, 0.678);
  const copper = k.finish(0xbb672f, 0.264, 0.411);
  const frontProps = group(table);
  for (const s of [-1, 1]) {
    const edge = s < 0 ? frontProps : g;
    box(g, 0, 0.409, 6.26 * s, 15.676, 0.511, 0.193, trim, 0.072);
    box(g, s * 7.819, 0.388, 0, 0.173, 0.423, 12.65, brass, 0.067);
    box(g, s * 6.297, 0.706, 0, 0.202, 0.236, 7.326, trim, 0.073);
    box(g, 0, 0.706, s * 3.615, 12.831, 0.226, 0.186, trim, 0.061);
    box(g, s * 6.338, 0.803, 0, 0.094, 0.084, 7.352, brass, 0.04);
    for (let j = 0; j < 9; j++)
      cyl(g, s * 6.322, 0.872, 0.782 * (j - 4), 0.048, 0.064, copper, 0, 0, 0, 0.049, 10);
    if (plants) {
      for (let j = -1; j <= 1; j++)
        stash(k, edge, 'Flowerpot', s * 7.121, 0.593, j * 1.751, 1.167, 0.211 * j);
    } else if (tracks) {
      for (let j = 0; j < 3; j++) k.piece(edge, 'Tyre', 7.108 * s, 0.813 + j * 0.361, -2.614, 0.94);
      stash(k, edge, 'Cone', s * 7.024, 0.596, 1.812, 0.973);
      checkers(k, g, s * 5.916, 0.739, 0, 6.793, 0.398, 22).rotation.y = PI / 2;
    } else {
      const rail = group(edge, s * 7.029, 0.602, -0.111);
      for (let j = -1; j < 2; j++) {
        const color = [scarlet, lagoon, gold][j + 1];
        const pencil = group(rail, j * 0.269, 0.126, 0.314 * j);
        cyl(pencil, 0, 0, 0, 0.113, 3.019, color, PI / 2, 0, 0, 0.113, 6);
        cyl(pencil, 0, 0, 1.704, 0.111, 0.361, 0xffdd9f, PI / 2, 0, 0, 0.023, 6);
        cyl(pencil, 0, 0, 1.899, 0.033, 0.112, 0x243144, PI / 2, 0, 0, 0.002, 7);
        cyl(pencil, 0, 0, -1.421, 0.126, 0.154, brass, PI / 2, 0, 0, 0.126, 13);
        cyl(pencil, 0, 0, -1.577, 0.116, 0.166, 0xf48a8d, PI / 2);
      }
    }
  }
  if (plants) {
    stash(k, g, 'Pail', -5.636, 0.624, -4.738, 1.246);
    for (let j = -1; j <= 1; j++) {
      const rack = group(g, j * 2.541, 0.596, -4.834);
      cyl(rack, 0, 0.23, 0, 0.589, 0.421, 0xab4c28);
      ring(rack, 0, 0.446, 0, 0.563, 0.071, ivory, PI / 2);
      for (let i = 0; i < 6; i++) {
        const a = (TAU * i) / 6;
        k.ball(rack, 0.286 * cos(a), 0.659, 0.281 * sin(a), 0.136, 0.37, 0.118, 0x439849).rotation.z =
          0.651 * cos(a);
      }
      k.ball(rack, 0, 1.011, 0, 0.235, 0.251, 0.234, [scarlet, ivory, gold][j + 1]);
    }
  } else if (tracks) {
    box(g, -1.158, 0.683, -4.868, 8.42, 0.161, 1.467, trim, 0.073);
    for (let j = 0; j < 7; j++) {
      const x = -4.621 + j * 1.17;
      box(g, x, 0.788, -4.841, 0.466, 0.087, 1.114, j % 2 ? gold : ivory, 0.029, 0, 0.298, 0, 1);
    }
  } else {
    for (let j = -1; j <= 1; j++) {
      const holder = group(g, -1.642 + j * 2.943, 0.592, -4.767);
      holder.rotation.y = -0.117 * j;
      box(holder, 0, 0.682, 0, 2.184, 1.461, 0.277, trim, 0.083);
      box(holder, 0, 0.702, 0.151, 2.014, 1.293, 0.073, 0xffecb7, 0.033);
      if (j === -1) {
        for (let petal = 0; petal < 6; petal++) {
          const a = (petal * PI) / 3;
          cyl(holder, 0.283 * cos(a), 0.72 + 0.283 * sin(a), 0.227, 0.174, 0.071, scarlet, PI / 2);
        }
        cyl(holder, 0, 0.72, 0.27, 0.138, 0.06, gold, PI / 2);
      } else badge(k, holder, 0, 0.74, 0.211, j === 0 ? 'star' : 'sun', j === 0 ? lagoon : gold, 1.065);
      box(holder, 0, 0.094, 0.032, 2.399, 0.179, 0.737, brass, 0.083);
    }
  }
  k.bake(g, true);
  k.bake(frontProps, true);
  return (tall: boolean) => {
    frontProps.visible = !tall;
  };
}
