import * as T from 'three';
import {Kit, group, PI, cos, sin, ivory, fir, scarlet, lagoon, clamp, TAU} from './kit';
import {badge} from './friends';
import {Garden, treeLine, landscape, fence, type Path} from './meadow';
import {World} from './world';
export type Emblem = 'star' | 'leaf' | 'heart' | 'sun' | 'moon';
export const emblems: Emblem[] = ['star', 'leaf', 'sun'];
export const signColors = [scarlet, fir, 0xcb7d0e];
export function seal(
  k: Kit,
  root: T.Object3D,
  x: number,
  y: number,
  z: number,
  kind: Emblem,
  r: number,
  color: number,
) {
  const g = group(root, x, y, z);
  k.cyl(g, 0, 0, 0, r, 0.126, k.timber(), PI / 2, 0, 0, r, 42);
  k.cyl(g, 0, 0, 0.069, r * 0.887, 0.055, k.finish(color, 0.32, 0.062), PI / 2, 0, 0, r * 0.887, 42);
  k.ring(g, 0, 0, 0.092, r * 0.931, r * 0.057, k.finish(0xe6b665, 0.31, 0.31));
  badge(k, g, 0, 0, 0.119, kind, ivory, r * 1.42);
  k.bake(g);
  return g;
}
const absentFromTrack = (x: number, z: number) => z > 2.092 || z < -2.93 || Math.abs(x) > 9.98;
export function patio(
  w: World,
  route: Path = (x, z) => Math.max(Math.abs(x) - 7.05, Math.abs(z) - 9.94),
  opens = false,
) {
  const {k, scene} = w;
  const bank = group(scene),
    deck = group(bank),
    plant = new Garden(k, bank);
  landscape(k, bank, route);
  const r = k.random;
  for (let i = 0; i < 44; i++) {
    const a = (i * TAU) / 44,
      h = 2.97 + r() * 5.36;
    const x = sin(a) * (10.88 + r() * 3.56),
      z = cos(a) * (11.932 + r() * 3.36);
    if (z > 0 && Math.abs(x) < 9.64) continue;
    if (i % 4 === 0) plant.oak(x, 0, z, h);
    else plant.pine(x, 0, z, h, i % 3 !== 1);
    plant.bush(x * 0.801, 0.042, z * 0.795, 0.62 + r() * 0.831);
  }
  treeLine(plant);
  for (let i of [-1, 1]) {
    if (opens) continue;
    fence(k, deck, [i * 7.74, 0.04, -3.44], [i * 7.74, 0.04, 6.47]);
    for (let j = 0; j < 27; j++) {
      const z = r() * 13 - 6.02,
        x = i * (7.27 + r() * 0.64);
      if (j % 5 === 0) plant.bush(x, 0.03, z, 0.39 + r() * 0.58);
      else plant.stone(x, 0.108, z, 0.167 + r() * 0.269);
    }
    if (!opens) plant.oak(i * 8.488, 0, -2.21, 6.761);
  }
  plant.sow(
    route,
    () => 0,
    (x, z) =>
      (!['S01', 'P01'].includes(w.id) || absentFromTrack(x, z)) &&
      (!['E01', 'M01', 'M03', 'D02', 'L03'].includes(w.id) || route(x, z) > 0.04) &&
      ((w.id !== 'S01' && w.id !== 'P01') || x < -0.51 || x > 5.15 || z < 1.87 || z > 4.13) &&
      (route(x, z) < -0.31 || route(x, z) > 0.04),
    11,
    10,
  );
  k.bake(deck);
  plant.finish();
  return bank;
}

export function yardLight(k: Kit, parent: T.Object3D, x: number, y: number, z: number) {
  const g = group(parent, x, y, z),
    metal = k.finish(0x394438, 0.32, 0.62);
  k.pipe(
    g,
    [
      [0, 0.24, -0.095],
      [0, 0.36, 0.17],
      [0, 0.284, 0.38],
      [0, 0.075, 0.422],
    ],
    0.028,
    metal,
  );
  k.cyl(g, 0, 0.088, 0.422, 0.111, 0.137, metal);
  k.cyl(g, 0, 0.003, 0.422, 0.236, 0.107, k.finish(0x255b52, 0.36, 0.43), 0, 0, 0, 0.116);
  k.ring(g, 0, -0.049, 0.422, 0.222, 0.018, k.finish(0xb1813c, 0.3, 0.4), PI / 2);
  const bulb = k.keep(
    new T.MeshStandardMaterial({color: 0xfff1bb, emissive: 0xffb128, emissiveIntensity: 0.39}),
  );
  k.ball(g, 0, -0.084, 0.422, 0.109, 0.102, 0.112, bulb);
  const glow = k.halo(g, 0, -0.08, 0.466, 1.01, 0xffbc47, 0.62);
  return (on: boolean) => {
    bulb.emissiveIntensity = on ? 2.4 : 0.044;
    glow.visible = on;
    glow.scale.setScalar(on ? 1.61 : 0);
  };
}
export function cabin(
  k: Kit,
  parent: T.Object3D,
  x: number,
  z: number,
  index: number,
  depth = 5.12,
  kind: Emblem = emblems[index],
  width = 4.375,
) {
  const g = group(parent, x, 0, z),
    shell = group(g),
    w = width / 2,
    D = depth;
  const {box, cyl, timber, finish} = k;
  const oak = timber(0xe4a771),
    tea = timber(0xb87846),
    beech = timber(),
    pine = timber(0xe9ca98),
    m = finish(0x98602a, 0.362, 0.5);
  const shades = [0xc34027, 0x127875, 0xdaa12c];
  const roof = finish(shades[index], 0.427, 0.246);
  const trim = finish([0x892716, 0x105652, 0x915319][index], 0.431, 0.326);
  const bolt = finish(0xf5bd66, 0.275, 0.63);
  const ht = 3.437;
  const inner = ht - 0.145;
  box(shell, 0, 0.002, -D * 0.5, width, 0.052, D, k.rock(0xcebaa4), 0.022);
  box(shell, 0, ht - 1.584, -D, width, 3.084, 0.248, tea, 0.024);
  const count = 12;
  for (let i = 0; i < count; i++) {
    const b = width / count;
    box(
      shell,
      -w + b * (i + 0.5),
      ht * 0.5,
      -D + 0.111,
      b - 0.013,
      ht - 0.125,
      0.111,
      i % 3 === 2 ? oak : pine,
      0.025,
      0,
      0,
      0,
      1,
    );
  }
  const rp = w + 0.306,
    tilt = 0.49,
    len = rp / cos(tilt);
  const gable = new T.Shape()
    .moveTo(-w, 0)
    .lineTo(0, w * Math.tan(tilt))
    .lineTo(w, 0)
    .closePath();
  for (const zz of [-D, 0.0]) {
    k.put(
      shell,
      new T.ExtrudeGeometry(gable, {depth: 0.192, bevelThickness: 0.016, bevelSize: 0.021, bevelSegments: 2}),
      oak,
      0,
      ht - 0.012,
      zz,
    );
  }
  for (const s of [-1, 1]) {
    const u = s * w;
    box(shell, u, ht / 2, -D * 0.5, 0.184, ht, D, tea, 0.043);
    for (let i = 0; i < 11; i++) {
      const z = (-(i + 0.5) * D) / 11;
      box(
        shell,
        u + s * 0.051,
        ht * 0.5,
        z,
        0.17,
        ht - 0.123,
        D / 11 - 0.014,
        i % 2 === 0 ? pine : beech,
        0.023,
        0,
        0,
        0,
        1,
      );
    }
    for (const zz of [0.0, -D]) {
      box(shell, u, 0.29, zz, 0.474, 0.576, 0.491, k.rock(0xf0e6d6), 0.067);
      box(shell, u, ht * 0.5 + 0.15, zz, 0.312, ht - 0.25, 0.367, oak, 0.041);
      box(shell, u, 0.612, zz, 0.389, 0.094, 0.392, tea, 0.037);
      box(shell, u, ht - 0.121, zz, 0.391, 0.266, 0.444, tea, 0.047);
      box(shell, u - s * 0.381, ht - 0.305, zz + 0.011, 1.021, 0.162, 0.166, oak, 0.021, 0, 0, -s * 0.759);
      for (const y of [0.8, ht - 0.3])
        cyl(shell, u, y, zz + 0.196, 0.045, 0.034, bolt, PI / 2, 0, 0, 0.045, 12);
    }
    box(shell, u, ht, -D * 0.5, 0.31, 0.223, D + 0.68, tea, 0.05);
    box(shell, u * 0.586, 0.054, -D * 0.43, 0.099, 0.031, D * 0.798, ivory, 0.013);
    const edge = group(shell, s * rp * 0.5, ht + 0.784, -D * 0.5);
    edge.rotation.z = -s * tilt;
    box(edge, 0, 0, 0, len, 0.174, D + 1.02, trim, 0.036);
    box(edge, 0, 0.073, 0, len, 0.136, D + 0.976, roof, 0.055);
    for (let i = 0; i <= 12; i++) {
      const z = -(D + 0.817) * 0.5 + ((D + 0.817) * i) / 12;
      box(edge, 0, 0.162, z, len + 0.023, 0.107, 0.112, roof, 0.047, 0, 0, 0, 2);
      if (!(i % 2)) cyl(edge, s * (len / 2 - 0.163), 0.224, z, 0.038, 0.022, bolt, 0, 0, 0, 0.038, 10);
    }
    for (const z of [(D + 1.055) / 2, -(D + 1.055) / 2]) {
      box(edge, 0, -0.051, z, len, 0.244, 0.164, beech, 0.046);
      for (let j = 0; j < 3; j++)
        cyl(edge, s * (j * 0.51 + 0.062), -0.04, z + 0.081, 0.045, 0.063, m, PI / 2);
    }
  }
  box(shell, 0, ht + 0.032, 0.158, width + 0.135, 0.295, 0.313, beech, 0.042);
  box(shell, 0, ht + 1.513, -D * 0.5, 0.315, 0.238, D + 1.119, roof, 0.102);
  const emblem = seal(k, g, 0, ht + 0.615, 0.669, kind, 0.645, signColors[index]);
  const lamp = yardLight(k, shell, w - 0.334, ht - 0.536, -0.557);
  const innerLamp = new T.PointLight(0xffbe61, 0, 5.87, 1.66);
  innerLamp.position.set(0, ht - 0.613, -1.66);
  g.add(innerLamp);
  const wheelStop = group(g, 0, 0, -D + 0.964);
  box(wheelStop, 0, 0.124, 0, 2.635, 0.248, 0.31, finish(0x34352d, 0.77), 0.082);
  for (const s of [-1, 1]) {
    box(wheelStop, s * 0.856, 0.147, 0.11, 0.471, 0.158, 0.107, 0xffca37, 0.039);
    cyl(wheelStop, s * 1.16, 0.244, 0, 0.053, 0.029, m);
    k.ao(shell, s * w, 0.04, 0, 1.23, 1.14, 0.68);
  }
  k.ao(shell, 0, 0.063, -D * 0.556, width * 1.525, D * 1.357, 0.71);
  k.ao(shell, 0, 0.06, -D * 0.889, width * 1.282, 1.439, 0.62);
  const door = group(g, 0, 0.041, 0.019);
  const shutters: T.Group[] = [];
  const strip = inner / 12;
  for (let i = 0; i < 12; i++) {
    const a = group(door);
    box(a, 0, 0, 0, width - 0.359, strip - 0.005, 0.132, i % 2 === 0 ? oak : pine, 0.037, 0, 0, 0, 1);
    if (i >= 7 && i <= 9) {
      // Each window is split at the roll-up joints, so the slats follow
      // the ceiling track independently and the glass never floats.
      for (let t = -1; t <= 1; t++) {
        const col = t * 1.116;
        box(a, col, 0, 0.063, 0.98, strip - 0.008, 0.047, trim, 0.013, 0, 0, 0, 1);
        box(
          a,
          col,
          0,
          0.087,
          0.847,
          strip - (i === 8 ? 0.014 : 0.062),
          0.036,
          finish(i === 9 ? 0x649baa : 0x20506a, 0.16, 0.348),
          0.012,
          0,
          0,
          0,
          1,
        );
        box(
          a,
          col - 0.254 + 0.106 * (i - 8),
          0,
          0.108,
          0.044,
          strip - 0.064,
          0.011,
          0x96cfd1,
          0.004,
          0,
          0,
          -0.419,
          1,
        );
      }
    }
    if (i === 2 || i === 3) {
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++)
          box(a, s * 0.982, -0.076 + j * 0.051, 0.082, 0.71, 0.027, 0.035, trim, 0.011, 0, 0, 0, 1);
    }
    for (let s of [-1, 1]) cyl(a, s * (w - 0.375), 0, 0.083, 0.034, 0.043, m, PI / 2, 0, 0, 0.034, 12);
    if (i === 0) {
      box(a, 0, 0.051, 0.081, 0.716, 0.08, 0.053, m);
      box(a, 0, -0.115, 0, width - 0.314, 0.112, 0.159, trim, 0.032);
    }
    k.bake(a);
    shutters.push(a);
  }
  const seals = group(door, 0, 1.568, 0.107);
  box(seals, 0, 0, 0, 0.977, 0.231, 0.124, trim, 0.057);
  box(seals, 0, 0, 0.089, 0.679, 0.124, 0.086, bolt, 0.039);
  for (const s of [-1, 1]) cyl(seals, s * 0.41, 0, 0.079, 0.037, 0.062, bolt, PI / 2, 0, 0, 0.037, 12);
  for (const s of [-1, 1]) {
    box(shell, s * (w - 0.193), 1.914, 0.151, 0.077, 2.771, 0.132, trim, 0.033);
    for (const y of [0.638, 2.726]) {
      box(shell, s * w, y, 0.218, 0.462, 0.132, 0.083, bolt, 0.024);
      cyl(shell, s * w, y, 0.283, 0.051, 0.058, m, PI / 2, 0, 0, 0.051, 8);
    }
    for (let j = 0; j < 3; j++)
      box(
        shell,
        s * (1.096 + j * 0.25),
        3.883 - 0.099 * j,
        0.327,
        0.127,
        0.267,
        0.161,
        trim,
        0.042,
        0,
        0,
        -s * 0.418,
        1,
      );
    const win = group(shell, s * (w + 0.194), 1.767, -D * 0.478);
    win.rotation.y = (s * PI) / 2;
    box(win, 0, 0, 0, 2.087, 1.553, 0.149, beech, 0.071);
    for (const x of [-1, 0, 1]) {
      box(win, x * 0.612, 0, 0.073, 0.534, 1.329, 0.111, finish(0x327191, 0.179, 0.397), 0.05);
      box(win, x * 0.612, 0.104, 0.132, 0.54, 0.074, 0.054, ivory, 0.018);
    }
    box(win, 0, -0.777, 0.086, 2.199, 0.193, 0.38, trim, 0.067);
    box(win, 0, 0.977, 0.199, 2.274, 0.142, 0.77, roof, 0.064, 0.206);
  }
  const floor = k.ao(wheelStop, 0, 0.044, 0, 3.4, 1.212, 0.62);
  floor.userData.ignoreHit = true;
  k.bake(shell);
  k.bake(wheelStop);
  function poseDoor(open: number) {
    const arc = 0.273,
      corner = inner - 0.28;
    shutters.forEach((slat, i) => {
      const a = (i + 0.5) * strip + open * (inner + 0.22),
        da = clamp((a - corner) / arc, 0, PI / 2);
      slat.rotation.x = -da;
      slat.position.set(
        0,
        Math.min(corner, a) + arc * sin(da),
        -arc * (1 - cos(da)) - Math.max(a - corner - PI * 0.5 * arc, 0),
      );
    });
    seals.position.y = 1.508 + open * (inner + 0.22);
    seals.visible = open < 0.401;
    if (seals.visible) seals.scale.setScalar(1 - clamp((open - 0.24) / 0.17, 0, 1));
  }
  function lights(v: boolean) {
    lamp(v);
    innerLamp.intensity = v ? 14.44 : 0;
  }
  poseDoor(0);
  lights(false);
  return {g, emblem, door, shell, wheelStop, poseDoor, lights, half: w - 0.17};
}
export function cottage(k: Kit, root: T.Object3D, x: number, z: number, red = true) {
  const g = group(root, x, 0, z),
    roof = k.finish(red ? scarlet : lagoon, 0.56, 0.135);
  k.box(g, 0, 1.18, 0, 3.67, 2.35, 2.996, k.timber(), 0.056);
  k.box(g, 0, 1.038, 1.528, 0.918, 1.99, 0.161, k.timber(0xba6b3b), 0.086);
  for (const s of [-1, 1]) {
    k.box(g, s, 2.846, 0, 2.428, 0.231, 3.76, roof, 0.082, 0, 0, -s * 0.538);
    k.box(g, s * 1.158, 1.245, 1.516, 0.861, 0.929, 0.116, 0x355662);
    for (const y of [0.779, 1.262, 1.722]) k.box(g, s * 1.158, y, 1.587, 0.943, 0.083, 0.076, ivory);
    k.box(g, s * 1.158, 1.257, 1.593, 0.074, 1.063, 0.06, ivory);
  }
  const side = new T.Shape().moveTo(-1.927, 0).lineTo(0, 1.159).lineTo(1.92, 0).closePath();
  k.put(
    g,
    new T.ExtrudeGeometry(side, {depth: 2.98, bevelEnabled: false}),
    k.timber(0xc7915b),
    0,
    2.27,
    -1.495,
  );
  // Tiles overlap along the slope, including a rounded ridge and framed dormer.
  for (let s of [-1, 1]) {
    const edge = group(g, s, 2.846, 0);
    edge.rotation.z = -s * 0.538;
    for (let i = -4; i <= 4; i++)
      k.box(edge, 0, 0.127, i * 0.404, 2.351, 0.099, 0.119, roof, 0.047, 0, 0, 0, 1);
    k.box(edge, 0, -0.012, 1.87, 2.476, 0.238, 0.151, ivory, 0.039);
    for (let zz of [-1, 1]) k.box(g, s * 1.837, 1.241, zz * 1.464, 0.113, 2.342, 0.193, ivory, 0.042);
    k.box(g, s * 1.14, 0.718, 1.612, 1.157, 0.18, 0.333, red ? scarlet : lagoon, 0.043);
    for (let f = 0; f < 6; f++) {
      k.ball(g, s * 1.164 + 0.161 * (f - 2.5), 0.861, 1.727, 0.129, 0.11, 0.132, 0x339944, false);
      k.ball(
        g,
        s * 1.164 + 0.161 * (f - 2.5),
        0.874,
        0.176 + 1.664,
        0.054,
        0.06,
        0.051,
        [ivory, 0xffbd26, 0xe44727][f % 3],
        false,
      );
    }
  }
  k.cyl(g, 0, 3.463, 0, 0.139, 3.81, roof, PI / 2);
  k.cyl(g, 0, 2.761, 1.51, 0.349, 0.101, ivory, PI / 2);
  k.cyl(g, 0, 2.761, 1.57, 0.257, 0.09, 0x2e5368, PI / 2);
  for (let j = 0; j < 2; j++) k.box(g, 0, 2.76, 1.638, 0.524, 0.054, 0.047, ivory, 0.019, 0, 0, (j * PI) / 2);
  k.ball(g, 0.301, 1.05, 1.662, 0.062, 0.062, 0.065, k.finish(0xe5a331, 0.211, 0.677));
  k.box(g, 0, 0.108, 1.697, 1.253, 0.223, 0.469, k.rock(0xffd591), 0.081);
  k.box(g, -1.221, 3.228, -0.64, 0.572, 1.192, 0.503, k.rock(0xd4a387));
  k.box(g, -1.221, 3.827, -0.64, 0.717, 0.181, 0.621, 0x9b3b26);
  k.ao(g, 0, 0.076, 0, 5, 4.54, 0.68);
  k.bake(g);
  return g;
}
