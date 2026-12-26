import * as T from 'three';
import {group, Kit, sin, PI, TAU, cos, ivory, scarlet, gold, fir} from './kit';
export type Animal = 'bear' | 'rabbit' | 'duck';
export function friend(
  k: Kit,
  parent: T.Object3D,
  type: Animal = 'bear',
  hat?: 'driver' | 'engineer' | 'chef' | 'rain' | 'hiker',
) {
  const {ball, ring, box, pipe} = k;
  const host = group(parent),
    body = group(host),
    head = group(body, 0, 1.255, 0),
    paws: T.Group[] = [],
    feet: T.Group[] = [];
  const duck = type === 'duck',
    rabbit = type === 'rabbit';
  const fur = k.finish(rabbit ? 0xfff3df : duck ? 0xffc32a : 0x9f5125, 0.95, 0),
    belly = k.finish(rabbit ? 0xf2d1a1 : 0xf3bc75, 0.87, 0);
  fur.bumpMap = k.grass;
  fur.bumpScale = duck ? 0.003 : 0.016;
  const eye = k.finish(0x2e1913, 0.21, 0.17),
    rose = k.finish(0xea855c, 0.66, 0);
  const scarf = k.finish(rabbit ? 0xdb4e32 : 0x08867d, 0.74, 0);
  ball(body, 0, 0.612, 0, 0.422, 0.489, 0.351, fur);
  if (!duck) ball(body, 0, 0.627, 0.206, 0.279, 0.338, 0.166, belly);
  for (const s of [-1, 1]) {
    const foot = group(body, 0.217 * s, 0.401, 0.012);
    feet.push(foot);
    if (!duck) ball(foot, 0, -0.125, 0, 0.162, 0.248, 0.198, fur);
    ball(foot, 0, duck ? -0.322 : -0.213, 0.082, 0.188, duck ? 0.078 : 0.187, 0.258, duck ? 0xe47719 : fur);
    if (!duck) ball(foot, 0, -0.216, 0.265, 0.119, 0.107, 0.084, belly);
    const paw = group(body, 0.337 * s, 0.889, 0.001);
    paw.rotation.z = s * 0.28;
    ball(paw, 0, -0.187, 0.038, duck ? 0.113 : 0.147, duck ? 0.22 : 0.287, 0.157, fur);
    paws.push(paw);
    if (rabbit) {
      const ear = group(head, 0.213 * s, 0.29, 0.001);
      ear.rotation.z = -s * 0.164;
      ball(ear, 0, 0.243, 0.011, 0.149, 0.36, 0.129, fur);
      ball(ear, 0, 0.252, 0.099, 0.085, 0.281, 0.051, 0xf0a28e);
    } else if (!duck) {
      ball(head, 0.382 * s, 0.275, 0, 0.208, 0.2, 0.179, fur);
      ball(head, 0.382 * s, 0.282, 0.117, 0.106, 0.116, 0.06, 0x64331e);
    }
  }
  const face = group(head);
  ball(face, 0, 0, 0, 0.521, 0.455, 0.44, fur);
  if (duck) {
    for (let i = 0; i < 3; i++)
      ball(face, (i - 1) * 0.11, 0.427, 0.024, 0.062, 0.121, 0.072, fur).rotation.z = -(i - 1) * 0.36;
    box(face, 0, -0.108, 0.446, 0.445, 0.146, 0.315, 0xf28918, 0.071);
    box(face, 0, -0.138, 0.446, 0.405, 0.094, 0.334, 0xe96a14, 0.045);
    ball(body, 0, 0.586, -0.256, 0.292, 0.195, 0.289, fur);
  } else {
    ball(face, 0, -0.115, 0.352, 0.244, 0.197, 0.184, belly);
    ball(face, 0, -0.051, 0.528, rabbit ? 0.062 : 0.093, 0.066, 0.062, rabbit ? rose : eye);
    for (const s of [-1, 1])
      pipe(
        face,
        [
          [0, -0.077, 0.539],
          [0, -0.139, 0.536],
          [s * 0.056, -0.181, 0.522],
          [s * 0.103, -0.142, 0.513],
        ],
        0.008,
        0x512c20,
      );
    ring(body, 0, 0.934, 0, 0.315, 0.083, scarf, PI / 2);
    ball(body, 0.317, 0.93, 0.212, 0.109, 0.103, 0.088, scarf);
    ball(body, 0.4, 0.837, 0.254, 0.068, 0.169, 0.052, scarf).rotation.z = 0.628;
  }
  for (const s of [-1, 1]) {
    ball(face, 0.2 * s, 0.026, 0.405, 0.057, 0.066, 0.044, eye);
    ball(face, 0.2 * s - 0.016, 0.05, 0.445, 0.014, 0.016, 0.011, ivory, false);
    if (!duck)
      ball(face, 0.33 * s, -0.068, 0.34, 0.068, 0.043, 0.018, rabbit ? 0xffb599 : 0xc07040).rotation.y =
        0.63 * s;
  }
  if (hat) {
    const top = group(head, -0.042, 0.348, 0.031);
    top.rotation.z = 0.123;
    const color =
      hat === 'chef' ? ivory : hat === 'driver' ? 0x1a7478 : hat === 'hiker' ? 0xe76527 : 0xffbb21;
    const cap = k.finish(color, 0.462, 0.074);
    if (hat === 'chef') {
      k.cyl(top, 0, 0.079, 0, 0.351, 0.243, ivory);
      for (let i = -1; i <= 1; i++)
        ball(top, i * 0.201, 0.242 + (i ? 0 : 0.064), 0, 0.229, 0.182, 0.276, ivory);
      k.cyl(top, 0, 0.017, 0, 0.359, 0.053, scarlet);
    } else {
      const panel = k.put(
        top,
        k.define('cap', () => new T.SphereGeometry(0.387, 26, 12, 0, TAU, 0, PI * 0.49)),
        cap,
      );
      panel.scale.set(1.014, hat === 'engineer' ? 0.881 : 0.659, 1.016);
      k.cyl(top, 0, 0, 0, 0.398, 0.072, cap, 0, 0, 0, 0.39, 24);
      if (hat === 'rain' || hat === 'hiker') k.cyl(top, 0, -0.042, 0, 0.576, 0.086, cap, 0, 0, 0, 0.398);
      else ball(top, 0, -0.031, 0.269, 0.391, 0.044, 0.313, cap).rotation.x = 0.091;
      if (hat === 'engineer') {
        for (let j = -1; j <= 1; j++) ball(top, j * 0.101, 0.184, 0, 0.037, 0.166, 0.32, cap);
      } else {
        ball(top, 0, 0.265, 0, 0.061, 0.044, 0.061, k.finish(gold, 0.357));
        k.cyl(top, 0, 0.053, 0, 0.397, 0.031, ivory, 0, 0, 0, 0.389);
      }
      k.cyl(top, 0, 0.125, 0.364, 0.092, 0.043, hat === 'driver' ? gold : 0x176584, PI / 2, 0, 0, 0.089, 17);
      badge(k, top, 0, 0.133, 0.391, 'star', ivory, 0.146);
    }
  }
  if (!duck) {
    for (const s of [-1, 1]) {
      ball(body, s * 0.159, 0.733, 0.362, 0.027, 0.029, 0.032, scarf);
      for (let j = 0; j < 3; j++)
        ball(paws[s > 0 ? 1 : 0], (j - 1) * 0.059, -0.368, 0.152, 0.033, 0.041, 0.021, belly, false);
    }
    ring(body, 0, 0.938, 0, 0.368, 0.017, ivory, PI / 2);
  } else {
    for (const s of [-1, 1]) {
      ball(head, s * 0.086, -0.069, 0.572, 0.018, 0.012, 0.013, 0x81401a, false);
      ball(face, s * 0.359, -0.074, 0.324, 0.073, 0.044, 0.028, 0xff9f43);
    }
  }
  k.bake(head);
  return {
    root: host,
    head,
    body,
    paws,
    feet,
    animate(t: number, greet = false, walk = false, still = false) {
      if (still) return;
      const speed = walk ? 14 : 2.3;
      const gait = sin(t * speed);
      head.rotation.set(0.054 * cos(t * 2.2), 0.145 * sin(t * 0.944), 0.082 * cos(t * 1.671));
      body.position.y = walk ? 0.052 * Math.abs(gait) : 0.012 * gait;
      body.rotation.z = walk ? 0.068 * gait : 0;
      for (let i = 0; i < 2; i++) {
        const d = i === 0 ? -1 : 1;
        paws[i].rotation.z = greet && !i ? -2.15 + 0.49 * sin(t * 6) : d * (0.308 + 0.079 * cos(t * 2));
        paws[i].rotation.x = walk ? gait * d * 0.435 : -0.19;
        feet[i].rotation.x = walk ? -gait * d * 0.528 : 0;
      }
    },
  };
}
export function badge(
  k: Kit,
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  symbol: 'star' | 'leaf' | 'sun' | 'heart' | 'moon' | 'arrow',
  color: number = ivory,
  size = 1,
) {
  const t = group(g, x, y, z);
  t.scale.setScalar(size);
  const s = new T.Shape();
  if (symbol === 'sun') {
    k.cyl(t, 0, 0, 0, 0.243, 0.042, color, PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8;
      k.box(t, 0.393 * cos(a), 0.393 * sin(a), 0.009, 0.139, 0.061, 0.035, color, 0.016, 0, 0, a);
    }
    return t;
  }
  if (symbol === 'star') {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.247 : 0.494,
        a = PI / 2 + (i * PI) / 5;
      if (!i) s.moveTo(cos(a) * r, sin(a) * r);
      else s.lineTo(cos(a) * r, sin(a) * r);
    }
  } else if (symbol === 'leaf') {
    s.moveTo(0.328, 0.411);
    s.bezierCurveTo(-0.34, 0.421, -0.496, 0.122, -0.277, -0.25);
    s.bezierCurveTo(0.158, -0.574, 0.43, -0.18, 0.328, 0.411);
    k.pipe(
      t,
      [
        [-0.411, -0.407, 0.057],
        [-0.196, -0.203, 0.056],
        [0.23, 0.239, 0.05],
      ],
      0.024,
      fir,
    );
  } else if (symbol === 'moon') {
    s.moveTo(0.3, 0.404);
    s.bezierCurveTo(-0.636, 0.575, -0.642, -0.57, 0.197, -0.41);
    s.lineTo(0.404, -0.251);
    s.bezierCurveTo(-0.158, -0.281, -0.171, 0.325, 0.3, 0.404);
  } else if (symbol === 'arrow') {
    for (const [i, [a, b]] of [
      [-0.45, -0.093],
      [0.083, -0.093],
      [0.083, -0.282],
      [0.468, 0],
      [0.083, 0.282],
      [0.083, 0.093],
      [-0.45, 0.093],
    ].entries()) {
      if (i === 0) s.moveTo(a, b);
      else s.lineTo(a, b);
    }
  } else {
    s.moveTo(0, -0.412);
    s.bezierCurveTo(-0.811, 0.185, -0.232, 0.524, 0, 0.235);
    s.bezierCurveTo(0.225, 0.551, 0.803, 0.196, 0, -0.412);
  }
  s.closePath();
  k.put(
    t,
    new T.ExtrudeGeometry(s, {depth: 0.031, bevelSize: 0.014, bevelThickness: 0.013, bevelSegments: 3}),
    color,
  );
  return t;
}
export function flag(k: Kit, root: T.Object3D, x: number, z: number, y = 0, col = scarlet) {
  const g = group(root, x, y, z);
  k.cyl(g, 0, 0.98, 0, 0.045, 1.96, k.timber());
  k.ball(g, 0, 1.986, 0, 0.087, 0.087, 0.087, gold);
  const s = new T.Shape().moveTo(0, 0).lineTo(0.776, -0.23).lineTo(0, -0.48).closePath();
  const cloth = k.put(
    g,
    new T.ExtrudeGeometry(s, {depth: 0.024, bevelThickness: 0.01, bevelSize: 0.016, bevelSegments: 2}),
    col,
    0.043,
    1.894,
    -0.012,
  );
  return {g, cloth};
}
