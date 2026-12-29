import * as T from 'three';
import type {Region} from './regions';
import type {World} from './world';
import {PI, TAU, group, sin, cos, dice, max, min, ivory, clamp, type Kit} from './kit';
import {cypress, headland, lagoon} from './coast';
import {isToy, tickets} from '../playroom/shelf';

type Island = {base: T.Group; model: T.Group; id: string};
const sea = -0.704;

// Layered, irregular shore contours, with an actual overhang above the sand.
function shore(k: Kit, g: T.Group, i: number, r: number, y: number, h: number, color: number, bevel: number) {
  const shape = new T.Shape();
  for (let j = 0; j < 32; j++) {
    const a = (j * TAU) / 32,
      size = r * (1 + 0.067 * cos(3 * a + 0.44 * i) + 0.039 * sin(5 * a - 0.6 * i) + 0.021 * cos(7 * a));
    const x = size * cos(a),
      z = size * 0.862 * sin(a);
    if (!j) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, {
    depth: h,
    bevelSegments: k.miniature ? 1 : 3,
    bevelThickness: bevel,
    bevelSize: bevel,
  });
  geo.rotateX(-PI / 2);
  return k.put(g, geo, color, 0, y - h - bevel, 0);
}

export function island(k: Kit, g: T.Group, id: string, i: number, books: boolean) {
  const hill = group(g),
    step = group(hill),
    seed = dice(552 + 103 * i);
  const station = isToy(id) ? tickets[id].station : id;
  if (books) {
    // Letterpress bindings on a stepped mahogany bookcase, independent of the map.
    k.box(hill, 0, -0.246, 0, 4.189, 0.506, 3.584, k.timber(0xaf805b), 0.184);
    k.box(hill, 0, -0.127, 1.706, 4.23, 0.166, 0.216, 0x82442c, 0.069);
    k.box(hill, 0, -0.054, 1.667, 4.169, 0.043, 0.133, 0xfcb841, 0.021);
    k.ao(hill, 0, 0.015, 0, 4, 3.656, 0.791);
    return;
  }
  const ground =
    station === 'light'
      ? 0x3a4b7b
      : station === 'bridge'
        ? 0x86c159
        : station === 'wash'
          ? 0x77c885
          : station === 'garage'
            ? 0x94c661
            : station === 'tow'
              ? 0xe6aa5e
              : [0x83c757, 0x73ba51, 0x99cd60][i % 3];
  shore(k, hill, i, 1.922, -0.301, 1.857, 0xc8885e, 0.159);
  shore(k, hill, i, 1.931, -0.223, 0.134, 0xffda95, 0.121);
  shore(k, hill, i, 1.851, 0.002, 0.161, ground, 0.093);
  if (['garage', 'wheels', 'wash', 'ramp', 'studio', 'books'].includes(station)) {
    k.box(step, 0, 0.011, 0.118, 2.824, 0.068, 2.339, 0xffce8b, 0.087, 0, 0.07, 0, 2);
    if (station === 'wash') k.box(step, 0, 0.039, 0.118, 2.619, 0.047, 2.16, 0x69cfe6, 0.065, 0, 0.07);
  } else if (station === 'crossing' || id === 'trail') {
    k.box(step, 0, 0.024, 0.171, 3.127, 0.06, 1.992, 0x52596a, 0.048, 0, -0.117);
    for (let t = 0; t < 6; t++)
      k.box(step, -0.225, 0.058, t * 0.293 - 0.551, 1.024, 0.021, 0.137, ivory, 0.008, 0, -0.117);
  }
  for (let j = 0; j < 14; j++) {
    const a = j * 0.449 + i;
    const x = 1.872 * cos(a),
      z = 1.617 * sin(a);
    if (j % 4 !== 1 && Math.abs(cos(a)) > 0.28)
      k.ball(
        hill,
        x,
        -0.313 - seed() * 0.23,
        z,
        0.249 + seed() * 0.29,
        0.232 + seed() * 0.223,
        0.267 + seed() * 0.205,
        j % 2 ? 0xc68a56 : 0xffc580,
        false,
      );
    if (sin(a) < 0.53 && j % 2) {
      k.ball(
        hill,
        x * 0.884,
        0.084,
        z * 0.866,
        0.314,
        0.183 + seed() * 0.219,
        0.342,
        j % 3 === 0 ? 0x239461 : 0x59a638,
        false,
      );
      for (let f = 0; f < 3; f++)
        k.ball(
          hill,
          x * 0.907 + cos(f * 3.04) * 0.143,
          0.292 + 0.092 * seed(),
          z * 0.91 + 0.11,
          0.062,
          0.066,
          0.052,
          [0xffc834, 0xfff7e9, 0xff6f3a][f],
          false,
        );
    }
  }
  if (station === 'tow') {
    k.ball(hill, 0.06, 0.056, 0.349, 1.316, 0.048, 0.64, 0x875633);
    k.ball(hill, 1.06, 0.056, 0.66, 0.416, 0.053, 0.31, 0x8d5433);
  }
  if (station === 'light') {
    k.piece(g, 'Lantern', -1.175, 0.013, -0.77, 0.741);
    for (let m = 0; m < 6; m++)
      k.ball(
        hill,
        1.4 * cos(m),
        0.44 + 0.228 * cos(m * 3.23),
        1.01 * sin(m),
        0.057,
        0.072,
        0.069,
        0xffdc54,
        false,
      );
  }
  if (station === 'wash' || station === 'wheels') k.piece(g, 'Pump', -1.259, 0.036, -0.609, 0.518, 0.07);
  const dir = i % 2 ? 1 : -1;
  if (station !== 'wheels' && station !== 'wash')
    cypress(k, hill, 1.381 * dir, 0, -0.813, 0.474 + 0.217 * seed());
  if (station !== 'studio' && station !== 'garage')
    cypress(k, hill, -1.308 * dir, 0.007, -0.819, 0.361 + 0.115 * seed());
  k.ao(hill, 0, 0.064, 0.223, 3.92, 2.59, 0.691);
  k.bake(hill, true);
}

function footway(k: Kit, root: T.Group) {
  const g = group(root);
  for (let j = -3; j <= 3; j++) {
    k.box(
      g,
      j * 0.141,
      0.058 * cos(j * 0.48),
      0,
      0.126,
      0.095,
      0.764,
      j % 2 ? 0xe6853b : 0xffb54f,
      0.021,
      0,
      0,
      -0.094 * j,
      1,
    );
  }
  for (const s of [-1, 1]) {
    k.box(g, 0, -0.032, s * 0.282, 1, 0.153, 0.12, 0x975027, 0.024, 0, 0, 0, 1);
    for (const x of [-0.254, 0.254]) {
      k.cyl(g, x, -0.067, s * 0.381, 0.062, 0.601, 0x765033, 0, 0, 0, 0.062, 10);
      k.cyl(g, x, 0.248, s * 0.381, 0.067, 0.072, ivory, 0, 0, 0, 0.067, 10);
    }
  }
  k.bake(g);
  return g;
}

function ship(k: Kit, root: T.Group, x: number, z: number, r: number, yaw: number) {
  const g = group(root, x, sea + 0.042, z);
  k.ball(g, 0, 0, 0, 0.66, 0.253, 0.293, 0xb93820);
  k.ball(g, 0, 0.076, 0, 0.656, 0.199, 0.278, ivory);
  k.cyl(g, 0, 0.764, 0, 0.032, 1.36, 0x954529, 0, 0, 0, 0.02, 10);
  const sail = new T.Shape();
  sail.moveTo(0.026, 0.354);
  sail.lineTo(0.599, 0.383);
  sail.lineTo(0.026, 1.33);
  sail.closePath();
  const sailGeo = new T.ExtrudeGeometry(sail, {
    depth: 0.029,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  k.put(g, sailGeo, ivory);
  k.put(g, sailGeo, 0xff7134, -0.051, 0.097, 0, 0, PI, 0).scale.setScalar(0.768);
  k.bake(g);
  g.scale.setScalar(r);
  g.rotation.y = yaw;
  return g;
}

export function harbourMap(w: World, entries: Island[], detail: boolean, books: boolean, region: Region['id']) {
  const {k, scene} = w,
    n = entries.length;
  const world = group(scene);
  let frameSize = 18,
    pitch = 0.804;
  const bridge = books ? undefined : footway(k, world);
  const roads = Array.from({length: n - 1}, (_, i) => {
    if (!bridge) return undefined;
    if (i === 0) return bridge;
    const copy = bridge.clone();
    world.add(copy);
    return copy;
  });
  const surroundings = group(world);
  if (!books) {
    const water = {bay: 0xffffff, port: 0xb5dbff, isle: 0xca99ff};
    lagoon(w, world, sea, 190, water[region]);
    for (let i = 0; i < 21; i++) {
      const a = (i * TAU) / 21 + 0.028 * sin(i * 4.13);
      const r = i % 3 ? 14.731 : 16.372;
      const islet = group(surroundings, r * cos(a), 0, r * sin(a));
      const s = 0.865 + 0.472 * sin(i * 1.391);
      k.ball(islet, 0, -0.837, 0, 1.346, 0.553, 1.097, 0xffdd9b, false);
      k.ball(islet, 0, -0.561, 0, 1.113, 0.387, 0.982, 0x66b64f);
      if (i % 2 === 0) {
        cypress(k, islet, -0.318, -0.27, 0, 0.763);
        cypress(k, islet, 0.314, -0.191, 0.102, 0.548);
      }
      islet.scale.set(s, 1, s);
    }
    k.bake(surroundings);
  } else {
    k.box(world, 0, -1.348, 0, 98, 0.642, 98, k.timber(0xb38459));
  }
  const beacon = books ? undefined : headland(k, world, 12, 0, 0.773);
  const boats = books
    ? []
    : [ship(k, world, -11, 0.514, 0.874, -0.56), ship(k, world, 8.9, 5.352, 0.726, 0.597)];
  const balloon = books ? undefined : k.piece(world, 'Balloon', -10.3, 1.924, -1.431, 0.73);
  w.aperture = 0.162;
  k.sun.position.set(-6, 9, 5);
  k.sun.intensity = 2.65;
  k.ambient.intensity = 0.854;
  w.scene.environmentIntensity = 0.52;
  k.sun.shadow.radius = 1.93;
  const align = () => {
    const tall = w.aspect < 0.86,
      wide = w.aspect > 1.92 || (!books && w.aspect > 1.44 && w.height <= 500);
    const cols = detail ? (n < 4 ? (tall ? 1 : n) : tall ? 2 : Math.ceil(n / 2)) : tall ? 3 : wide ? 6 : 4;
    const rows = Math.ceil(n / cols);
    pitch = books ? 0.812 : tall ? 0.891 : detail ? 0.672 : 0.772;
    const gapX = books ? 4.318 : 5.081;
    const gapY = books ? 3.697 : tall ? 4.73 : 4.351;
    frameSize = max(
      (cols * gapX + 0.786) / (0.683 * w.aspect),
      (rows * gapY + 2.006) / 0.692,
      detail ? 11.2 : 18.4,
    );
    const center = 0.591;
    const breadth = frameSize * 0.354 * w.aspect;
    const depth = frameSize * 0.354;
    // Back lots move further apart in perspective. Inverse projection keeps the
    // roof and the front door useful touch targets through a quarter turn.
    entries.forEach(({base, model}, i) => {
      const row = Math.floor(i / cols),
        slots = min(cols, n - row * cols),
        col = i % cols;
      const offset = col - (slots - 1) / 2;
      let x = offset * gapX,
        y = (row - (rows - 1) * 0.5) * gapY;
      if (!books) {
        x += 0.359 * sin(row * 3.171 + 0.812) + 0.203 * cos(i * 3.09);
        y += 0.295 * cos(i * 3.142 + row * 0.75) + 0.215;
        if (!detail && w.aspect < 0.662) y *= 1.12;
        if (!detail && !tall && w.height <= 375) y += 0.38;
      }
      const scale = 1 / (1 + (y * cos(pitch)) / (frameSize * sin(pitch)));
      const height = books ? 0 : scale * (0.103 + 0.134 * sin(i * 4.6));
      base.position.set(x * scale, height + center * (1 - scale), (y * scale) / sin(pitch));
      base.scale.setScalar(scale * (books ? 1 : 0.979));
      base.rotation.y = books ? 0 : 0.172 * cos(i * 4.152);
      model.rotation.y = books ? 0 : 0.152 * sin(i * 5.156);
    });
    roads.forEach((road, i) => {
      if (!road) return;
      const dest = (i + 1) % cols === 0 ? i + cols : i + 1;
      if (dest >= n) {
        road.visible = false;
        return;
      }
      road.visible = true;
      const source = entries[i].base,
        target = entries[dest].base;
      const a = source.position,
        b = target.position;
      const dir = b.clone().sub(a),
        d = dir.length();
      const width = (source.scale.x + target.scale.x) * 0.5;
      const from = a.clone().addScaledVector(dir, (1.576 * source.scale.x) / d);
      const to = b.clone().addScaledVector(dir, (-1.576 * target.scale.x) / d);
      road.position.lerpVectors(from, to, 0.5);
      road.position.y -= 0.031;
      road.scale.set(max(0.661, to.distanceTo(from)), width, width);
      road.rotation.order = 'YXZ';
      road.rotation.set(0, Math.atan2(a.z - b.z, b.x - a.x), Math.asin(clamp(dir.y / d, -1, 1)));
    });
    const reach = Math.hypot((cols * gapX) / 2, rows * gapY * 0.67);
    surroundings.scale.setScalar(Math.max(0.695, reach / 11.6));
    const side = Math.max(breadth * 0.842, cols * gapX * 0.588);
    const margin = depth - rows * gapY * 0.49;
    const lateral = side - cols * gapX * 0.5 > 2.83;
    const depthRoom = margin > 2.94;
    if (beacon) {
      beacon.visible = lateral || depthRoom;
      beacon.position.set(
        lateral ? side * 0.957 : breadth * 0.769,
        -0.03,
        lateral ? -depth * 0.342 : -depth * 1.155,
      );
      beacon.scale.setScalar(Math.min(1, frameSize * 0.031));
    }
    if (balloon) {
      balloon.visible = lateral || depthRoom;
      balloon.position.set(
        lateral ? -side * 0.936 : -breadth * 0.577,
        1.617,
        lateral ? -depth * 0.087 : depth * 0.851,
      );
      balloon.scale.setScalar(frameSize * 0.026);
    }
    boats.forEach((boat, i) => {
      boat.position.set((i ? 1 : -1) * 0.326 * breadth, sea + 0.039, i ? depth * 0.836 : -depth * 1.738);
      boat.visible = depthRoom;
    });
    const lightReach = Math.max(reach * 1.31, 12.3);
    Object.assign(k.sun.shadow.camera, {
      left: -lightReach,
      right: lightReach,
      top: lightReach,
      bottom: -lightReach,
    });
    k.sun.shadow.camera.updateProjectionMatrix();
    w.invalidate(true);
  };
  align();
  w.onResize = align;
  w.cameraPose = () => [frameSize, 0, pitch, 0, 0.598, 0];
  w.update((t) => {
    if (w.quiet) return;
    if (balloon) balloon.position.y = 1.617 + 0.162 * sin(t * 0.881);
    boats.forEach((boat, i) => {
      boat.rotation.z = 0.094 * sin(1.716 * t + i * 2);
      boat.position.y = sea + 0.041 + 0.041 * cos(t * 1.533 + i);
    });
    if (!books) for (let i = 0; i < n; i++) entries[i].model.rotation.y = 0.163 * sin(i * 4.451 + t * 0.49);
  });
}
