import * as T from 'three';
import type {World} from './world';
import {Kit, PI, TAU, group, cos, sin, ivory, scarlet, gold, clamp} from './kit';
import {streamers, stash, checkers, lantern, festival} from './worksite';
import {village} from './coast';
import {friend, badge} from './friends';

function grandstand(k: Kit, root: T.Object3D, x: number, z: number) {
  const g = group(root, x, 0, z),
    {box, cyl} = k;
  const dark = 0x15445a;
  for (let i = 0; i < 3; i++) {
    const h = 0.304 + i * 0.44;
    box(g, 0, h, -i * 0.867, 5.98, 0.26, 0.934, i === 1 ? 0xffb947 : 0x157989, 0.081);
    for (const s of [-1, 1]) box(g, 2.74 * s, h / 2, -i * 0.867, 0.22, h, 0.684, dark);
  }
  for (let i = -1; i < 2; i++) {
    const actor = friend(k, g, (['rabbit', 'bear', 'duck'] as const)[i + 1]);
    actor.root.scale.setScalar(0.804);
    actor.root.position.set(i * 1.438, 0.895, -0.857);
    actor.root.rotation.y = -i * 0.295;
    actor.paws[i === 1 ? 1 : 0].rotation.z = i === 1 ? 2.11 : -2.11;
  }
  for (const s of [-1, 1]) {
    cyl(g, s * 2.84, 1.642, -1.99, 0.081, 3.546, dark);
    box(g, s * 2.84, 2.836, -1.475, 0.106, 1.482, 0.15, ivory, 0.04, 0.725);
  }
  for (let j = -5; j <= 5; j++) {
    const c = j % 2 ? ivory : scarlet;
    box(g, j * 0.553, 3.512, -1.194, 0.562, 0.17, 2.247, c, 0.056, 0.143);
    cyl(g, j * 0.553, 3.271, -0.096, 0.279, 0.137, c, PI / 2, 0, 0, 0.274, 21);
  }
  k.bake(g, true);
  return g;
}

export function track(w: World) {
  const {k, scene} = w,
    {box, cyl} = k;
  const beach = w.id === 'P01',
    environment = group(scene);
  if (beach) {
    for (let i = 0; i < 8; i++) {
      const slope = k.ball(
        environment,
        -9 + i * 2.424,
        -0.441,
        -5.864,
        3.48,
        1.061 + 0.458 * sin(i * 3.86),
        2.737,
        i % 2 ? 0xffd187 : 0xf3be76,
      );
      slope.rotation.y = i;
    }
    const boards = group(environment, -4.384, 0.051, -3.844);
    for (const s of [-1, 1]) {
      const a = k.piece(boards, 'Surf', s * 0.564, 1.453, 0.085, 0.873, s * -0.218);
      a.rotation.z = -s * 0.243;
    }
    k.piece(environment, 'Life', -2.593, 0.756, -3.581, 0.82, 0.173);
    k.piece(environment, 'Beacon', 5.763, 0.213, -7.063, 0.859, -0.641);
    canopy(k, environment, 1.102, 0.095, -4.131, 1.374);
    stash(k, environment, 'Bench', 1.213, 0.094, -3.681, 1.215, -0.366);
    stash(k, environment, 'Pail', -5.892, 0.006, 1.841, 0.591);
  } else {
    grandstand(k, scene, 1.443, -4.418);
    k.piece(environment, 'Balloon', -6.655, 2.739, -8.992, 1.092);
    for (let i = 0; i < 7; i++) stash(k, environment, 'Tyre', -7.328 + i * 0.872, -0.023, -3.433, 0.792);
    streamers(k, environment, [-8.245, 3.044, -4.62], [-1.541, 3.357, -4.614], 10, 0.664);
    for (const x of [-8.245, -1.541]) cyl(environment, x, 1.603, -4.615, 0.079, 3.508, 0x29506b);
  }
  const stripe = beach ? 0x137c90 : 0xbd3026;
  for (let i = 0; i < 19; i++) {
    for (const s of [-1, 1])
      box(
        environment,
        -1.071 + i * 0.511,
        0.138,
        s * 1.391,
        0.489,
        0.126,
        0.158,
        i % 2 ? ivory : stripe,
        0.035,
        0,
        0,
        0,
        1,
      );
    if (i % 3 === 0) stash(k, environment, 'Cone', -1.017 + i * 0.51, 0.041, -1.858, 0.574);
  }
  checkers(k, environment, 6.375, 0.137, 0, 1.491, 0.532, 8).rotation.y = PI / 2;
  for (let j = -1; j < 2; j++) {
    const bar = group(environment, -3.81 + j * 0.57, 0.342 + j * 0.137, 0);
    bar.rotation.z = 0.438;
    for (const s of [-1, 1])
      box(bar, -0.163, 0.024, s * 0.828, 0.463, 0.065, 0.119, ivory, 0.023, 0, -s * 0.641);
  }
  for (const s of [-1, 1]) {
    cyl(environment, 7.981, 1.734, s * 1.595, 0.096, 3.466, 0x12435b);
    cyl(environment, 7.981, 0.434, s * 1.595, 0.187, 0.886, stripe);
  }
  box(environment, 7.98, 3.392, 0, 0.196, 0.423, 3.561, 0x155a71, 0.074);
  for (let j = -4; j <= 4; j++)
    box(environment, 7.872, 3.397, 0.365 * j, 0.068, 0.324, 0.343, j % 2 ? ivory : stripe, 0.016);
  k.bake(environment, true);
  const gauge = group(scene, -6.116, 0.298, 1.613);
  const leds = Array.from({length: 8}, (_, i) => {
    const f = k.keep(new T.MeshStandardMaterial({color: i < 5 ? 0x1ecc9d : i < 7 ? 0xffbc25 : 0xe54320}));
    f.emissive.copy(f.color);
    f.emissiveIntensity = 0;
    box(gauge, i * 0.284, 0, 0, 0.231, 0.147, 0.179, f, 0.063);
    return f;
  });
  box(gauge, 0.992, -0.126, 0, 2.461, 0.234, 0.334, 0x0c3f54, 0.077);
  const plume = particleSpray(k, scene, 0xf4cb80, 36);
  return (pull: number, landed: boolean, age: number, hit: number, sand: boolean) => {
    leds.forEach((lamp, i) => {
      lamp.emissiveIntensity = pull > (i + 1) * 14 ? 1.031 : 0.014;
    });
    if (landed && sand) plume(age, hit, 0, 0.846);
    else plume(2, 0, 0, 0);
  };
}

export function canopy(k: Kit, root: T.Object3D, x: number, y: number, z: number, scale: number) {
  const g = group(root, x, y, z);
  g.scale.setScalar(scale);
  k.cyl(g, 0, 1.044, 0, 0.051, 2.186, 0xb27434);
  k.cyl(g, 0, 0.099, 0, 0.294, 0.177, ivory);
  for (let j = 0; j < 10; j++) {
    const a = (j * TAU) / 10;
    const panel = k.put(
      g,
      k.define('segment', () => new T.SphereGeometry(1.01, 7, 7, 0, TAU / 10, 0, 1.427)),
      j % 2 ? scarlet : ivory,
      0,
      1.916,
      0,
      0,
      a,
    );
    panel.scale.y = 0.542;
    const edge = k.ball(g, 0, 1.994, 0, 0.319, 0.187, 0.079, j % 2 ? scarlet : ivory);
    const b = a - PI / 2 + PI / 10;
    edge.position.set(0.956 * sin(b), 1.994, 0.956 * cos(b));
    edge.rotation.y = b;
  }
  k.ball(g, 0, 2.465, 0, 0.093, 0.084, 0.091, gold);
  k.ao(g, 0, 0.032, 0, 2.83, 2.83, 0.29);
  return g;
}

// Tiny ballistic fragments with a shared geometry and a single draw call.
export function particleSpray(k: Kit, root: T.Object3D, color: number, count: number) {
  const batch = new T.InstancedMesh(
    k.define('fleck', () => new T.IcosahedronGeometry(1, 0)),
    k.surface(color),
    count,
  );
  root.add(batch);
  const dummy = new T.Object3D();
  batch.frustumCulled = false;
  batch.visible = false;
  return (age: number, x: number, z: number, power: number) => {
    batch.visible = age >= 0 && age < 0.622 && power > 0;
    if (!batch.visible) return;
    for (let j = 0; j < count; j++) {
      const t = Math.max(0, age - 0.015 * (j % 7));
      const y = t * (1.655 + 1.758 * sin(j * 8.742) ** 2) - 6.69 * t * t;
      dummy.position.set(
        x + cos(j * 3.757) * 0.736 + t * 2.172 * cos(j * 5.786),
        0.223 + power * y,
        z + 0.914 * sin(j * 6.928) + t * 1.665 * sin(j * 0.885),
      );
      dummy.rotation.set(t * 15, j, 0);
      dummy.scale.setScalar((0.024 + (0.082 * (j % 7)) / 7) * clamp(1 - age / 0.622, 0, 1) * power);
      dummy.updateMatrix();
      batch.setMatrixAt(j, dummy.matrix);
    }
    batch.instanceMatrix.needsUpdate = true;
  };
}

export function service(w: World, big: boolean) {
  const {k, scene} = w,
    {box, cyl, ring} = k;
  const bay = group(scene),
    trim = k.finish(big ? 0xda4c29 : 0x146370, 0.346, 0.233),
    ink = 0x173946;
  for (const x of [-4.924, 2.281]) {
    box(bay, x, 2.347, -3.963, 0.672, 4.769, 0.672, trim, 0.091);
    box(bay, x, 0.451, -3.969, 0.788, 0.903, 0.707, ink, 0.084);
    for (let i = 0; i < 4; i++)
      box(bay, x, 0.994 + i * 0.697, -3.641, 0.442, 0.231, 0.054, gold, 0.018, 0, 0, 0.179, 1);
  }
  box(bay, -1.312, 4.542, -3.951, 8.671, 0.536, 1.118, trim, 0.128);
  box(bay, -1.312, 4.414, -3.382, 8.586, 0.131, 0.109, 0xf5c355, 0.032);
  k.piece(bay, 'Wing', -1.314, 4.607, -3.298, 0.92);
  stash(k, bay, 'Chest', -5.617, 0.052, -1.93, 0.871, 0.641);
  stash(k, bay, 'Locker', -6.572, 0.053, -3.732, 1.311, 0.451);
  for (const x of [-5.966, 1.257]) stash(k, bay, 'Cone', x, 0.058, 2.361, 0.761, 0.118);
  for (let j = 0; j < 3; j++) {
    const height = 0.219 + 0.381 * j;
    k.piece(bay, 'Tyre', 3.384, height, -3.054, 0.94);
  }
  k.ao(bay, 3.384, 0.018, -3.054, 1.826, 1.448, 0.638);
  if (big) {
    grandstand(k, scene, 6.486, -4.644);
    streamers(k, scene, [1.836, 4.682, -3.683], [8.646, 3.433, -4.118], 12, 0.857);
  } else {
    stash(k, bay, 'Pump', 5.164, 0.051, -3.127, 1.033, -0.431);
    lantern(k, bay, 6.59, -2.513, 1.205);
  }
  box(bay, -1.324, 0.024, 3.142, 7.041, 0.071, 1.804, ink, 0.03);
  for (let s of [-1, 1]) {
    for (let i = -4; i <= 4; i++)
      box(bay, -1.351 + i * 0.763, 0.083, 3.139 + s * 0.736, 0.669, 0.016, 0.083, ivory, 0.005);
    for (let j = 0; j < 5; j++)
      box(
        bay,
        -1.28 + 0.303 * j - 0.605,
        0.087,
        3.139 + s * 0.242,
        0.138,
        0.016,
        0.358,
        gold,
        0.006,
        0,
        -s * 0.661,
      );
  }
  const dial = group(scene, 1.309, 3.273, -1.963);
  cyl(dial, 0, 0, 0, 0.526, 0.277, trim, PI / 2);
  cyl(dial, 0, 0, 0.169, 0.443, 0.081, ivory, PI / 2);
  ring(dial, 0, 0, 0.187, 0.471, 0.044, k.finish(0xeab05e, 0.176, 0.593));
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.436;
    box(
      dial,
      0.346 * sin(a),
      0.346 * cos(a),
      0.228,
      0.033,
      0.113,
      0.026,
      j > 2 ? scarlet : ink,
      0.011,
      0,
      0,
      -a,
      1,
    );
  }
  const needle = group(dial, 0, 0, 0.263);
  box(needle, 0, 0.139, 0, 0.072, 0.438, 0.046, scarlet, 0.019);
  cyl(needle, 0, 0, 0.039, 0.078, 0.057, ink, PI / 2);
  const pistons = [-1, 1].map((s) => {
    const base = group(scene, -1.242 + s * 0.96, 0, 0.558);
    cyl(base, 0, 0.101, 0, 0.236, 0.19, ink);
    const piston = cyl(base, 0, 0.306, 0, 0.136, 1, 0xb8ccd7);
    const pad = cyl(base, 0, 0.586, 0, 0.22, 0.106, gold);
    return {piston, pad, base};
  });
  k.bake(bay, true);
  return (height: number, mounted: number, run: boolean, visible: boolean) => {
    needle.rotation.z = run ? -1.633 : 1.471 - 1.249 * mounted;
    for (const {piston, pad, base} of pistons) {
      base.visible = visible;
      piston.scale.y = height;
      piston.position.y = height * 0.5 + 0.12;
      pad.position.y = height + 0.111;
    }
  };
}

export function recoveryScene(w: World) {
  const {k, scene} = w,
    {box, cyl} = k;
  const dispatch = w.id === 'D03',
    row = group(scene);
  if (dispatch) {
    village(k, scene, 1.905, -11.571, 1.886, 6);
    stash(k, row, 'Locker', -2.52, 0.069, -3.74, 1.236, 0.387);
    stash(k, row, 'Chest', -1.242, 0.081, -3.71, 1.138, 0.212);
    k.piece(row, 'Valve', -4.741, 1.045, -3.421, 0.847);
    box(row, -4.741, 0.796, -3.721, 0.375, 1.767, 0.411, 0xebbf6e);
    for (const s of [-1, 1]) {
      box(row, 3.819 + 1.557 * s, 0.338, -2.693, 2.513, 0.409, 0.165, 0xffa01b, 0.047);
      for (let i = -2; i <= 2; i++)
        box(
          row,
          3.819 + 1.557 * s + i * 0.502,
          0.32,
          -2.596,
          0.172,
          0.422,
          0.051,
          0x174151,
          0.021,
          0,
          0,
          0.564,
          1,
        );
      for (const side of [-1, 1])
        cyl(row, 3.819 + 1.557 * s + side * 1.116, 0.472, -2.714, 0.072, 1.033, 0x425775);
    }
  } else {
    k.piece(row, 'Surf', -4.794, 1.661, -5.993, 0.981, 0.403).rotation.z = 0.219;
    k.piece(row, 'Life', -1.931, 1.124, -3.071, 0.816, 0.136);
    stash(k, row, 'Pail', 6.25, 0.108, -2.111, 0.776, -0.29);
  }
  for (let j = 0; j < 4; j++) {
    const x = 1.871 + j * 1.402;
    stash(k, row, 'Cone', x, 0.029, 2.199, 0.776, 0.213 * j);
  }
  lantern(k, row, -7.048, -2.794, 1.09);
  k.bake(row, true);
  const sign = group(scene, 0.71, 0, -2.77);
  cyl(sign, 0, 1.096, 0, 0.065, 2.141, 0x254b57);
  const signal = group(sign, 0, 1.941, 0);
  box(signal, 0, 0, 0, 1.53, 0.973, 0.184, 0x15495b, 0.073);
  const lamp = k.keep(new T.MeshStandardMaterial({color: gold, emissive: gold, emissiveIntensity: 0.16}));
  badge(k, signal, 0, 0, 0.149, 'arrow', ivory, 0.941).rotation.z = PI;
  for (const i of [-1, 1]) k.ball(signal, 0, 0.333 * i, 0.102, 0.061, 0.063, 0.052, lamp);
  const grit = particleSpray(k, scene, 0x8f5131, 29);
  let last = 0,
    first = -100;
  return (time: number, x: number, amount: number, connected: boolean) => {
    if (amount > 0.163 && last <= 0.163) first = time;
    last = amount;
    lamp.emissiveIntensity = connected ? 1.27 : 0.116;
    lamp.emissive.set(connected ? 0x5cf895 : 0xff6812);
    grit(time - first, x, 0.021, w.quiet ? 0 : 1.24);
  };
}

export function street(w: World) {
  const {k, scene} = w,
    parade = w.id === 'M04',
    market = w.id === 'D01';
  const set = group(scene),
    {box} = k;
  for (const s of [-1, 1]) {
    for (let j = -4; j <= 4; j++) {
      const x = s * (2.338 + (j + 4) * 1.118);
      box(set, x, 0.121, -2.285, 1.091, 0.273, 0.383, j % 2 ? ivory : 0xec6141, 0.049, 0, 0, 0, 1);
      box(set, x, 0.129, -3.544, 1.095, 0.266, 2.13, 0xddcbb4, 0.038, 0, 0, 0, 1);
      box(set, x, 0.076, 2.326, 1.098, 0.207, 0.445, j % 2 ? 0xcbb687 : 0xe1c89b, 0.062, 0, 0, 0, 1);
    }
    for (let j = 0; j < 4; j++) {
      const x = s * (2.237 + 1.648 * j);
      box(set, x, 0.375, 2.44, 0.159, 0.811, 0.184, 0x14495f, 0.057, 0, 0, 0, 1);
      box(set, x, 0.703, 2.44, 0.166, 0.124, 0.192, gold, 0.037, 0, 0, 0, 1);
    }
    lantern(k, set, 7.239 * s, -2.604, 1.32, false, 0.26);
    stash(k, set, 'Flowerpot', s * 2.52, 0.116, 2.787, 0.923, s * 0.37);
    if (parade) {
      festival(k, set, s * 4.535, -3.518, 1.253);
      streamers(k, set, [7.237 * s, 3.343, -2.598], [3.201 * s, 2.951, -4.797], 9, 0.451);
    }
  }
  if (market) {
    canopy(k, set, -5.271, 0.196, -3.599, 1.493);
    stash(k, set, 'Bench', -5.338, 0.247, -3.41, 0.897, 0.136);
    stash(k, set, 'Basket', -3.762, 0.264, -3.17, 0.987, -0.29);
    stash(k, set, 'Suitcase', 4.151, 0.273, -3.317, 1.012, -0.194);
  } else if (!parade) {
    stash(k, set, 'Stop', -3.238, 0.275, -2.81, 1.186, 0.286);
    stash(k, set, 'Bench', -5.377, 0.259, -3.36, 1.096);
    stash(k, set, 'Flowerpot', 5.068, 0.273, -2.781, 1.087);
  }
  village(k, scene, 0.436, -14.236, 2.001, 7);
  k.bake(set, true);
}
