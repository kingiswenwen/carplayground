import * as T from 'three';
import {Kit, group, PI, cos, sin, TAU, ivory} from './kit';
import {brush, fillStation} from './waterworks';
import {cable} from './rope';
import {World} from './world';
import {yardLight, cottage} from './buildings';
import {Garden, treeLine, landscape, fence} from './meadow';
export function bathhouse(w: World) {
  const {k, scene} = w;
  const {box, cyl, ball, ring, pipe, finish} = k;
  const station = group(scene),
    roof = group(station),
    deck = group(station);
  const brass = finish(0xe1a244, 0.267, 0.67),
    aqua = finish(0x75d4c7, 0.28, 0.246),
    dark = finish(0x104968, 0.318, 0.34);
  const metal = finish(0xb0c0b9, 0.33, 0.792),
    milk = finish(ivory, 0.317, 0.081);
  const plants = new Garden(k, scene);
  const path = (x: number, z: number) => Math.abs(z + 0.858 * sin(x * 0.357)) - 2.56;
  landscape(k, scene, path);
  treeLine(plants);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const x = s * (3.66 + k.random() * 9),
        z = -5.34 - k.random() * 7.47;
      if (s < 0 || x > 8) plants.pine(x, 0, z, k.random() * 4.684 + 2.618, i > 6);
      plants.bush(x, 0, -4.37 - k.random() * 2.42, 0.423 + k.random() * 0.727);
    }
    plants.oak(s * 8.97, 0, -4.84, 6.85);
    plants.bush(5.325 * s, 0, 3.95, 1.127);
  }
  plants.sow(
    path,
    () => 0,
    (x, z) => Math.abs(x) > 5.11 || Math.abs(z) > 5.12,
  );
  plants.finish();
  const hut = cottage(k, scene, 5.241, -9.772);
  hut.rotation.y = -0.36;
  fence(k, deck, [-7.837, 0.117, -4.126], [2.334, 0.117, -4.126]);
  const moss = finish(0x088b92, 0.446, 0.138);
  box(deck, 0, 0.063, 0, 10.614, 0.159, 9.533, k.rock(0xb3b3a6), 0.077);
  const glint = finish(0xc1d6ce, 0.218, 0.243);
  for (let x = -5; x <= 5; x++)
    for (let z = -5; z <= 5; z++) {
      if (Math.hypot(x, z) < 2.94) continue;
      box(
        deck,
        x * 0.921,
        0.162,
        z * 0.847,
        0.89,
        0.071,
        0.821,
        (x + z) % 3 === 0 ? glint : finish(0xc5cec2, 0.342, 0.179),
        0.022,
        0,
        0,
        0,
        1,
      );
    }
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const a = group(roof, x * 4.48, 0.197, z < 0 ? -3.073 : 0.934);
      box(a, 0, 2.227, 0, 0.421, 4.45, 0.495, dark, 0.118);
      box(a, 0, 2.358, 0.205, 0.328, 4.216, 0.154, aqua, 0.067);
      box(a, 0, 1.967, 0.298, 0.082, 2.876, 0.045, milk, 0.018);
      for (const y of [0.236, 0.662, 3.594, 4.266]) {
        box(a, 0, y, 0, 0.55, 0.181, 0.617, brass, 0.068);
        for (const s of [-1, 1]) cyl(a, 0.144 * s, y, 0.326, 0.046, 0.042, metal, PI / 2, 0, 0, 0.046, 9);
      }
      box(a, 0, 0.311, 0, 0.667, 0.621, 0.688, dark, 0.122);
      box(a, -x * 0.483, 3.946, 0, 1.434, 0.204, 0.215, aqua, 0.071, 0, 0, x * 0.778);
      k.ao(deck, x * 4.48, 0.226, z < 0 ? -3.073 : 0.934, 1.835, 1.617, 0.638);
    }
  for (const s of [-1, 1]) {
    // Brass supply pipe and the back wall racks.
    pipe(
      roof,
      [
        [s * 4.229, 0.285, -2.753],
        [s * 4.229, 3.911, -2.753],
        [s * 3.83, 4.318, -2.753],
        [s * 0.01, 4.318, -2.753],
      ],
      0.087,
      brass,
    );
    for (const y of [0.434, 2.336, 3.862]) cyl(roof, 4.229 * s, y, -2.753, 0.139, 0.134, brass);
    box(roof, s * 4.449, 4.28, -1.024, 0.174, 0.174, 4.087, metal);
  }
  for (let i = -1; i <= 1; i++) yardLight(k, roof, i * 2.852, 4.336, -2.416)(true);
  const rim = cyl(deck, 0, 0.18, 0, 3.51, 0.084, metal, 0, 0, 0, 3.51, 88);
  rim.receiveShadow = true;
  const table = group(scene);
  cyl(table, 0, 0.237, 0, 3.35, 0.126, moss, 0, 0, 0, 3.35, 96);
  cyl(table, 0, 0.295, 0, 3.255, 0.051, finish(0x488d97, 0.211, 0.31), 0, 0, 0, 3.255, 96);
  ring(table, 0, 0.303, 0, 3.304, 0.047, brass, PI / 2);
  ring(table, 0, 0.327, 0, 2.967, 0.026, milk, PI / 2);
  for (const s of [-1, 1]) {
    box(table, 0, 0.338, s * 1.248, 5.151, 0.042, 0.097, 0xffd279, 0.012);
    for (let i = 0; i < 25; i++) {
      const a = i * 0.085 + 0.585 + (s < 0 ? PI : 0);
      box(table, cos(a) * 3.12, 0.323, sin(a) * 3.12, 0.134, 0.044, 0.017, dark, 0.006, 0, -a);
    }
  }
  for (const z of [3.757, -3.772]) {
    box(deck, 0, 0.203, z, 7.551, 0.048, 0.587, dark, 0.022);
    for (let j = -21; j <= 21; j++) box(deck, j * 0.171, 0.234, z, 0.083, 0.058, 0.524, metal, 0.012);
    for (const s of [-1, 1]) box(deck, 0, 0.232, z + 0.242 * s, 7.507, 0.051, 0.052, metal, 0.014);
  }
  const brushes = [];
  for (const x of [-3.084, 3.063]) {
    const g = group(station, x, 2.14, -2.257);
    brush(k, g);
    brushes.push(g);
  }
  const flow = fillStation(w, roof, deck);
  k.bake(table);
  k.bake(deck);
  k.bake(roof);
  const hose = cable(k, scene, 0.054, 0x11665e);
  const drip = group(scene);
  const shine = finish(0xbce4e8, 0.176, 0.12);
  for (let j = 0; j < 26; j++) {
    const a = (j * TAU) / 26,
      r = 3.641 + k.random() * 0.626;
    if (Math.abs(r * sin(a)) > 3.386) continue;
    ball(drip, r * cos(a), 0.209, r * sin(a), 0.383 * k.random() + 0.109, 0.014, 0.157, shine, false);
  }
  k.bake(drip);
  return {table, roof, hose, brushes, flow};
}
export function sponge(k: Kit, parent: T.Object3D) {
  const g = group(parent),
    {box, ball} = k;
  const soap = k.keep(
    new T.MeshStandardMaterial({color: 0xffc23c, bumpMap: k.grass, bumpScale: 0.059, roughness: 0.86}),
  );
  box(g, 0, 0, -0.123, 1.312, 0.873, 0.256, 0x287a62, 0.128, 0.0, 0, 0, 5);
  box(g, 0, 0.04, 0.055, 1.354, 0.91, 0.553, soap, 0.228, 0.0, 0, 0, 6);
  const holes = k.finish(0xd28218, 0.91, 0);
  for (let j = 0; j < 53; j++) {
    const x = (k.random() - 0.5) * 1.166,
      y = 0.04 + (k.random() - 0.5) * 0.693;
    const r = 0.014 + 0.034 * k.random();
    if (Math.abs(x) > 0.52 && Math.abs(y) > 0.217) continue;
    ball(g, x, y, 0.329, r, r * 0.797, 0.007, holes, false);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5;
    ball(g, -0.47 + 0.142 * cos(a), 0.343 + 0.132 * sin(a), 0.305, 0.072, 0.073, 0.071, ivory);
  }
  k.bake(g);
  return g;
}
export function sprayer(k: Kit, parent: T.Object3D) {
  const g = group(parent),
    {ring, cyl, box} = k;
  const metal = k.finish(0xe2ae53, 0.267, 0.673),
    mint = k.finish(0x58c8bc, 0.27, 0.12),
    chrome = k.finish(0xbccdd1, 0.26, 0.71);
  box(g, 0, -0.233, 0, 0.322, 1.143, 0.351, mint, 0.151, 0, 0, 0.263, 4);
  box(g, -0.205, -0.221, 0.03, 0.112, 0.495, 0.157, metal, 0.052, 0, 0, -0.094);
  cyl(g, 0.134, -0.776, 0, 0.172, 0.238, metal, 0.0, 0, 0.26);
  for (let j = 0; j < 4; j++)
    ring(g, 0.041 * j - 0.016, -0.147 - j * 0.144, 0.005, 0.176, 0.018, chrome, PI / 2).rotation.z = 0.25;
  k.bake(g);
  const head = group(g, -0.149, 0.223, 0);
  head.rotation.y = -0.933;
  cyl(head, 0, 0, 0, 0.21, 0.617, mint, PI / 2, 0, 0, 0.422, 40);
  cyl(head, 0, 0, 0.289, 0.412, 0.162, metal, PI / 2, 0, 0, 0.428, 40);
  ring(head, 0, 0, 0.376, 0.391, 0.037, ivory);
  cyl(head, 0, 0, 0.381, 0.369, 0.045, chrome, PI / 2, 0, 0, 0.369, 40);
  for (let j = 0; j < 24; j++) {
    const r = j < 9 ? 0.142 : 0.278,
      a = j * 2.693;
    cyl(head, r * cos(a), r * sin(a), 0.41, 0.027, 0.022, 0x193b3a, PI / 2, 0, 0, 0.027, 8);
  }
  const nozzle = group(head, 0, 0, 0.442);
  k.bake(head);
  return {g, head, nozzle};
}
