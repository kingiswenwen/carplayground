import * as T from 'three';
import {group, PI, TAU, cos, sin, type Kit, type XYZ, ivory, gold, scarlet, lagoon} from './kit';

export function streamers(k: Kit, parent: T.Object3D, a: XYZ, b: XYZ, count = 11, sag = 0.59, flags = true) {
  const span = group(parent, ...a);
  span.rotation.y = Math.atan2(a[2] - b[2], b[0] - a[0]);
  const width = Math.hypot(a[2] - b[2], a[0] - b[0]);
  const y = (t: number) => t * (b[1] - a[1]) - t * (1 - t) * 4 * sag;
  k.pipe(
    span,
    Array.from({length: 9}, (_, i) => [(width * i) / 8, y(i / 8), 0] as XYZ),
    0.018,
    0x4e3a2f,
  );
  const pitch = width / (count + 1);
  const bulb = k.finish(0xffe683, 0.27, 0.06);
  bulb.emissive.set(0xffc05c).multiplyScalar(1.266);
  for (let i = 0; i < count; i++) {
    const t = (i + 1) / (count + 1);
    const g = group(span, width * t, y(t), 0);
    if (flags) {
      const r = Math.min(0.319, pitch * 0.439);
      const shape = new T.Shape()
        .moveTo(-r, 0)
        .lineTo(-0.06 * r, -1.541 * r)
        .lineTo(r, 0)
        .closePath();
      const geo = k.define(
        'pennant' + r,
        () =>
          new T.ExtrudeGeometry(shape, {
            depth: 0.021,
            bevelSize: 0.014,
            bevelThickness: 0.015,
            bevelSegments: 1,
          }),
      );
      k.put(g, geo, [scarlet, ivory, lagoon, gold][i % 4]);
      g.rotation.x = 0.108 + 0.278 * cos(i * 4.341);
      g.rotation.z = Math.atan2(y(t + 0.01) - y(t - 0.01), 0.02 * width);
      k.box(g, 0, 0, 0, r * 2 + 0.015, 0.041, 0.055, ivory, 0.012, 0, 0, 0, 1);
    } else {
      k.cyl(g, 0, -0.086, 0, 0.061, 0.185, 0x164256, 0, 0, 0, 0.053, 10);
      k.ball(g, 0, -0.216, 0, 0.115, 0.127, 0.117, bulb, false);
      k.halo(g, 0, -0.225, 0.044, 0.765, 0xffce62, 0.42);
    }
  }
  k.bake(span);
  return span;
}

export function lantern(
  k: Kit,
  parent: T.Object3D,
  x: number,
  z: number,
  scale: number,
  lit = false,
  y = 0.04,
) {
  const f = k.piece(parent, 'Lantern', x, y, z, scale);
  k.ao(parent, x, y + 0.011, z, 0.84 * scale, 0.839 * scale, 0.82);
  if (lit) {
    k.halo(parent, x, y + 2.076 * scale, z + 0.106, 2.094 * scale, 0xffb634, 0.661);
    pool(k, parent, x, y + 0.019, z, 3.63 * scale, 0xffaf29, 0.492);
  }
  return f;
}

export function pool(
  k: Kit,
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  size: number,
  color: number,
  opacity: number,
) {
  const m = k.keep(
    new T.MeshBasicMaterial({
      map: k.haloMap,
      transparent: true,
      color,
      blending: T.AdditiveBlending,
      opacity,
      depthWrite: false,
    }),
  );
  const light = k.put(
    parent,
    k.define('pool', () => new T.PlaneGeometry()),
    m,
    x,
    y,
    z,
    -PI / 2,
  );
  light.scale.set(size, size, 1);
  light.castShadow = light.receiveShadow = false;
  return light;
}

export function festival(k: Kit, root: T.Object3D, x: number, z: number, s = 1) {
  const gifts = group(root, x, 0, z);
  gifts.scale.setScalar(s);
  const colors = [0xe63725, 0xffbc09, 0x119cab];
  for (let j = 0; j < 3; j++) {
    const u = cos((j * TAU) / 3 + 0.741) * 0.558,
      v = sin((j * TAU) / 3 + 0.741) * 0.581,
      h = 2.714 + 0.41 * cos(j * 2.81);
    const glass = k.finish(colors[j], 0.226, 0.14);
    k.pipe(
      gifts,
      [
        [0, 0.316, 0],
        [u * 0.426, 0.996, v * 0.564],
        [u, h - 0.572, v],
      ],
      0.01,
      ivory,
    );
    k.ball(gifts, u, h, v, 0.466, 0.578, 0.462, glass);
    k.cyl(gifts, u, h - 0.587, v, 0.073, 0.116, glass, 0, 0, 0, 0.024, 10);
    k.ball(gifts, u - 0.169, h + 0.286, v + 0.363, 0.06, 0.118, 0.026, ivory, false);
  }
  k.box(gifts, 0, 0.228, 0, 0.497, 0.464, 0.497, 0xb24329, 0.073);
  k.box(gifts, 0, 0.235, 0, 0.111, 0.479, 0.521, 0xffce4c);
  k.bake(gifts);
  return gifts;
}

// Loose accessories all cast a footprint, even when a low-power GPU omits a shadow pass.
export function stash(
  k: Kit,
  p: T.Object3D,
  name: Parameters<Kit['piece']>[1],
  x: number,
  y: number,
  z: number,
  s = 1,
  a = 0,
) {
  const item = k.piece(p, name, x, y, z, s, a);
  k.ao(p, x, y + 0.025, z, s * (name === 'Bench' ? 3.514 : 1.972), s * 1.242, 0.597);
  return item;
}

export function checkers(
  k: Kit,
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  width: number,
  depth: number,
  n = 10,
) {
  const r = group(parent, x, y, z);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 2; j++)
      k.box(
        r,
        ((i + 0.5 - n * 0.5) * width) / n,
        0.002,
        ((j - 0.5) * depth) / 2,
        width / n + 0.0001,
        0.012,
        depth / 2,
        (i + j) % 2 ? 0xf7efcf : 0x143344,
        0,
      );
  k.bake(r);
  return r;
}
