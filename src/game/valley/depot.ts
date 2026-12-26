import * as T from 'three';
import {cabin, seal, signColors, emblems} from './buildings';
import {group, PI, sin, cos, ivory, scarlet, gold, type Kit} from './kit';
import {cypress, village} from './coast';
import {streamers, stash, lantern, pool, checkers, festival} from './worksite';
import {laneX, sill} from './parking-lot';
import type {World} from './world';

// Intercity buses park under barrel vaults with independent rising gates.
// There are no invisible moving walls, the hinge is outboard of the driving line.
export function terminal(
  k: Kit,
  root: T.Object3D,
  x: number,
  z: number,
  i: number,
  depth: number,
  city: boolean,
) {
  const g = group(root, x, 0, z);
  const shell = group(g),
    {box, cyl, finish} = k;
  const trim = finish(city ? 0x196474 : 0x9d4628, 0.33, 0.24),
    coat = finish(city ? [0xf58922, 0x16a795][i] : [0xda4024, 0x177668][i], 0.285, 0.24),
    gold = finish(0xf7b139, 0.254, 0.611),
    nickel = finish(0xcedddd, 0.239, 0.735);
  const glass = k.keep(
    new T.MeshStandardMaterial({
      color: city ? 0x5dd8e4 : 0xffca6f,
      transparent: true,
      opacity: 0.51,
      metalness: 0.22,
      roughness: 0.18,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  const w = 2.143,
    mid = -depth / 2;
  const lamp = k.keep(
    new T.MeshStandardMaterial({color: 0xffedc8, emissive: 0xffdc96, emissiveIntensity: 0.274}),
  );
  box(shell, 0, 0, mid, 4.371, 0.068, depth, 0xb1b5a7, 0.029);
  box(shell, 0, 1.435, -depth, 4.274, 2.87, 0.127, trim, 0.05);
  box(shell, 0, 1.724, -depth + 0.064, 3.921, 1.987, 0.184, 0x334e59, 0.06);
  for (let j = -2; j <= 2; j++)
    box(shell, j * 0.734, 1.689, -depth + 0.134, 0.664, 1.826, 0.176, 0x6eb9c3, 0.062);
  box(shell, 0, 2.856, -depth + 0.072, 4.072, 0.148, 0.272, ivory, 0.063);
  for (const s of [-1, 1]) {
    box(shell, s * w, 0.351, mid, 0.208, 0.703, depth, trim, 0.066);
    box(shell, s * w, 1.902, mid, 0.114, 2.375, depth, glass, 0.042);
    box(shell, s * w, 2.942, mid, 0.359, 0.287, depth + 0.178, coat, 0.087);
    box(shell, s * 1.689, 0.064, mid, 0.156, 0.085, 0.884 * depth, ivory, 0.027);
    for (let j = 0; j < 5; j++) {
      const u = (-j * depth) / 4;
      const post = group(shell, s * w, 0, u);
      cyl(post, 0, 1.57, 0, j % 4 ? 0.089 : 0.174, 3.164, nickel, 0, 0, 0, j % 4 ? 0.092 : 0.147, 14);
      cyl(post, 0, 0.26, 0, 0.211, 0.518, trim, 0, 0, 0, 0.213, 16);
      for (const v of [0.548, 2.535, 2.822]) cyl(post, 0, v, 0, 0.2, 0.109, gold, 0, 0, 0, 0.19, 16);
      if (j === 0) {
        box(post, 0, 1.359, 0, 0.288, 1.663, 0.361, coat, 0.093);
        box(post, 0, 1.354, 0.176, 0.067, 1.291, 0.032, ivory, 0.014);
      }
    }
    box(shell, s * 1.633, 2.963, mid, 0.127, 0.113, depth - 0.18, lamp, 0.031);
  }
  // Curved, thin pressed roof with scalloped longitudinal ribs
  const over = depth + 0.555;
  const roof = group(shell, 0, 3.048, mid + 0.046);
  const skin = new T.CylinderGeometry(2.359, 2.359, over, 48, 1, true, -PI / 2, PI);
  const vault = k.put(roof, skin, city ? glass : coat, 0, 0, 0, -PI / 2);
  vault.scale.z = 0.486;
  for (let j = 0; j < 8; j++) {
    const end = j === 0 || j === 7;
    const z = over * (j / 7 - 0.5);
    const rib = k.put(
      roof,
      k.define('vault:' + end, () => new T.TorusGeometry(2.35, end ? 0.172 : 0.067, 9, 44, PI)),
      end ? coat : ivory,
      0,
      0,
      z,
    );
    rib.scale.y = 0.486;
  }
  for (let j = -2; j <= 2; j++) {
    const a = j * 0.524;
    box(roof, sin(a) * 2.363, cos(a) * 1.15, 0, 0.114, 0.099, over, gold, 0.032, 0, 0, -a);
  }
  box(roof, 0, 0.055, over / 2, 4.722, 0.383, 0.416, trim, 0.126);
  box(roof, 0, 0.248, over / 2 + 0.111, 4.711, 0.097, 0.172, ivory, 0.041);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      box(roof, s * (0.985 + j * 0.341), 0.05, over / 2 + 0.201, 0.256, 0.119, 0.047, lamp, 0.016);
  }
  const emblem = seal(k, g, 0, 4.053, 0.555, emblems[i], 0.632, signColors[i]);
  const wheelStop = group(g, 0, 0.083, -depth + 0.951);
  box(wheelStop, 0, 0.057, 0, 2.782, 0.256, 0.303, 0x1b2733, 0.084);
  for (let j = 0; j < 5; j++)
    box(wheelStop, (j - 2) * 0.534, 0.078, 0.118, 0.331, 0.192, 0.093, 0xffbe39, 0.035);
  const dir = i === 0 ? -1 : 1;
  const base = group(g, 1.919 * dir, 0.918, 0.204);
  const door = group(base);
  box(door, -dir * 1.803, 0, 0, 3.639, 0.253, 0.124, ivory, 0.052);
  for (let j = 0; j < 7; j++)
    box(door, -dir * (0.209 + 0.499 * j), 0, 0, 0.22, 0.254, 0.141, scarlet, 0.024, 0, 0, -dir * 0.187, 1);
  cyl(door, 0, 0, 0, 0.264, 0.238, trim, PI / 2);
  cyl(door, 0, 0, 0.141, 0.152, 0.104, gold, PI / 2);
  const dial = group(shell, dir * 1.996, 1.748, 0.269);
  box(dial, 0, 0, 0, 0.405, 0.754, 0.33, 0x203945, 0.114);
  const go = k.keep(new T.MeshStandardMaterial({color: 0x09785b, emissive: 0x18efa7})),
    stop = k.keep(new T.MeshStandardMaterial({color: 0xcd3b27, emissive: 0xff2e1b}));
  k.ball(dial, 0, 0.154, 0.161, 0.132, 0.13, 0.092, stop);
  k.ball(dial, 0, -0.163, 0.161, 0.132, 0.13, 0.092, go);
  k.ao(shell, 0, 0.048, mid, 5.38, depth * 1.3, 0.536);
  k.bake(door);
  k.bake(wheelStop);
  k.bake(shell);
  const poseDoor = (open: number) => {
    door.rotation.z = -dir * 1.537 * open;
    go.emissiveIntensity = open > 0.8 ? 1.82 : 0.035;
    stop.emissiveIntensity = open > 0.8 ? 0.02 : 1.123;
  };
  poseDoor(0);
  return {
    g,
    emblem,
    door,
    shell,
    wheelStop,
    poseDoor,
    lights: (on: boolean) => {
      lamp.emissiveIntensity = on ? 2.061 : 0.259;
    },
    half: w - 0.16,
  };
}

export function parkingCourt(w: World, long: boolean, night: boolean) {
  const {k, scene} = w,
    city = w.id === 'D02',
    party = w.id === 'E01';
  const floor = group(scene),
    {box, cyl} = k;
  const roadway = new T.MeshStandardMaterial({
    color: night ? 0x617690 : city ? 0x546775 : long ? 0xb5a58c : party ? 0xd49f75 : 0x77919a,
    roughness: 0.813,
    bumpMap: k.grit,
    bumpScale: 0.012,
  });
  box(floor, 0, -0.16, 4.621, 13.967, 0.357, 10.316, roadway, 0.168);
  for (let s of [-1, 1]) {
    const x = s * 2.45;
    for (let j = 0; j < 15; j++)
      box(
        floor,
        7.054 * s,
        0.101,
        -0.361 + j * 0.704,
        0.405,
        0.214,
        0.682,
        j % 3 === 0 ? 0xffc050 : 0xffe4bc,
        0.064,
        0,
        0,
        0,
        1,
      );
    for (let j = 0; j < 10; j++)
      box(floor, s * (0.533 + j * 0.667), 0.028, 8.374, 0.643, 0.023, 0.084, 0xffd554, 0);
    for (let j = 0; j < 5; j++)
      box(floor, s * 6.437, 0.032, 0.136 + j * 0.557, 0.538, 0.019, 0.277, ivory, 0.007, 0, 0.686 * s, 0, 1);
    for (let j = 0; j < 2; j++)
      box(
        floor,
        x + s * (1.728 + j * 0.234),
        0.036,
        0.748,
        0.081,
        0.022,
        2.412,
        j ? ivory : gold,
        0.01,
        0,
        0,
        0,
        1,
      );
    box(floor, x, 0.032, 1.936, 2.773, 0.016, 0.117, ivory, 0.006);
    if (party) checkers(k, floor, x, 0.042, 0.157, 2.742, 0.427);
    const v = group(floor, x, 0.041, 1.161);
    const shape = new T.Shape()
      .moveTo(0, 0.571)
      .lineTo(-0.541, 0.072)
      .lineTo(-0.187, 0.075)
      .lineTo(-0.184, -0.425)
      .lineTo(0.189, -0.425)
      .lineTo(0.189, 0.072)
      .lineTo(0.536, 0.076)
      .closePath();
    k.put(
      v,
      new T.ExtrudeGeometry(shape, {depth: 0.006, bevelThickness: 0.005, bevelSize: 0.009, bevelSegments: 1}),
      0xfef2cc,
      0,
      0,
      0,
      -PI / 2,
    );
    if (!night) {
      stash(k, floor, 'Cone', s * 1.986, 0.026, 8.275, 0.727, s * 0.64);
      stash(k, floor, 'Cone', s * 6.359, 0.026, 2.748, 0.815, s * 0.09);
    }
  }
  for (let j = 0; j < 4; j++) box(floor, 0, 0.034, 2.045 + j * 1.673, 0.098, 0.014, 0.817, 0xffc14d, 0.004);
  k.bake(floor);
  const decor = group(scene);
  if (city || long) {
    village(k, scene, 3.173, -13.279, city ? 2.36 : 1.677, 6);
    for (const s of [-1, 1]) {
      stash(k, decor, 'Stop', s * 5.445, 0.061, 0.374, 1.126, -s * 0.282);
      stash(k, decor, 'Bench', s * 6.368, 0.026, -1.27, 1.015, -s * 0.846);
      stash(k, decor, 'Suitcase', s * 5.793, 0.046, 1.401, 0.914, 0.069);
      if (!city) stash(k, decor, 'Surf', s * 5.026, 1.703, -1.101, 0.911, 0.722 * s).rotation.z = -0.193 * s;
    }
  } else {
    for (const s of [-1, 1]) {
      stash(k, decor, 'Flowerpot', s * 4.915, 0.026, 0.26, 0.831, s * 0.547);
      if (party) festival(k, decor, s * 5.251, 0.842, 1.291);
      else lantern(k, decor, s * 5.268, 0.897, 1.213, night);
    }
    if (party) {
      streamers(k, scene, [-5, 4.919, -0.11], [4.97, 4.919, -0.11], 15, 0.612);
      for (let s of [-1, 1]) k.piece(scene, 'Balloon', s * 7.69, 3.771, -7.89, 1.413, 0.421);
    }
    if (night) {
      for (const s of [-1, 1]) {
        pool(k, decor, 2.45 * s, 0.051, 1.054, 4.64, 0xffbc4e, 0.453);
        const lamp = new T.PointLight(0xffc466, 11.3, 7.752, 1.871);
        lamp.position.set(s * 4.593, 2.954, 1.053);
        scene.add(lamp);
        for (let j = 0; j < 13; j++)
          k.halo(
            decor,
            s * (3.74 + 2.963 * k.random()),
            0.74 + 3.724 * k.random(),
            k.random() * 3.587 - 1.46,
            0.173,
            0xffe44c,
            0.973,
          );
      }
      streamers(k, scene, [-5.293, 4.799, 0.305], [5.293, 4.799, 0.305], 17, 0.553, false);
      k.ambient.intensity = 0.64;
      k.sun.intensity = 0.887;
      w.scene.environmentIntensity = 0.186;
    }
  }
  for (let s of [-1, 1]) {
    cypress(k, decor, s * 6.086, 0, -3.44, 1.425);
    cypress(k, decor, s * 6.916, 0, -0.415, 0.802);
  }
  k.bake(decor, true);
  const halls = [0, 1].map((i) => {
    const depth = long ? (i ? 4.773 : 6.15) : 5.248;
    const h = long
      ? terminal(k, scene, laneX(i), sill, i, depth, city)
      : cabin(k, scene, laneX(i), sill, i, depth);
    const strip = group(h.g);
    for (const s of [-1, 1]) {
      for (let j = 0; !long && j < 5; j++) {
        const q = s * (0.96 + j * 0.292);
        cyl(
          strip,
          q,
          3.729 - sin(j / 4) * 0.199,
          0.449,
          0.061,
          0.047,
          night ? k.finish(0xffb93f) : 0xffdf9a,
          PI / 2,
          0,
          0,
          0.061,
          10,
        );
      }
    }
    k.bake(strip);
    return h;
  });
  const beacon = halls.map((hall, i) => {
    const shade = k.keep(new T.MeshStandardMaterial({color: signColors[i], emissive: 0x7af8c1}));
    const ring = k.ring(hall.g, 0, 4.048, 0.732, 0.694, 0.065, shade);
    const glow = k.halo(hall.g, 0, 4.051, 0.763, 2.76, 0xffd350, 0.39);
    return (picked: boolean, parked: boolean) => {
      ring.visible = picked || parked;
      glow.visible = picked && !parked;
      shade.emissiveIntensity = parked ? 0.842 : 0.311;
      shade.emissive.setHex(parked ? 0x25ffa0 : 0xffac13);
    };
  });
  return {halls, beacon};
}

export function markingYard(w: World) {
  const {scene, k} = w;
  const rear = group(scene);
  for (let j = -1; j <= 1; j++) {
    const x = j * 4.226;
    for (const s of [-1, 1]) {
      stash(k, rear, 'Cone', x + 1.51 * s, 0.04, -4.921, 0.831);
      k.box(rear, x + s * 1.792, 0.119, -1.663, 0.112, 0.188, 5.469, j % 2 ? ivory : gold, 0.051, 0, 0, 0, 1);
    }
    k.box(rear, x, 0.095, -4.416, 3.556, 0.181, 0.354, 0x142f45, 0.045);
    for (let t = -2; t <= 2; t++)
      k.box(rear, x + 0.672 * t, 0.174, -4.404, 0.39, 0.069, 0.379, 0xffbb24, 0.013, 0, 0, 0, 1);
    const post = group(rear, x, 0, -5.162);
    k.cyl(post, 0, 0.87, 0, 0.072, 1.741, 0x1c5771);
    k.box(post, 0, 1.59, 0, 1.586, 1.353, 0.239, 0x183e56, 0.109);
    seal(k, post, 0, 1.602, 0.155, emblems[j + 1], 0.569, signColors[j + 1]);
  }
  for (let s of [-1, 1]) {
    stash(k, rear, 'Chest', s * 5.614, 0, -6.031, 0.956, s * 0.54);
    lantern(k, rear, 6.351 * s, -4.497, 1.148);
  }
  k.bake(rear, true);
}
