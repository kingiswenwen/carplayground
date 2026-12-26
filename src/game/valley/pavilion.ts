import * as T from 'three';
import {Kit, PI, TAU, group, sin, cos, tile, ivory} from './kit';
import {headland, village, cypress} from './coast';

// The building stays at the quay. Only the display table turns on its bearing.
export function pavilion(k: Kit) {
  const room = new T.Group(),
    arcade = group(room),
    wall = group(arcade, 0, -0.17, -5.62);
  const {box, ring, cyl, pipe, finish} = k;
  const ink = 0x183b54,
    teal = 0x138e91,
    red = 0xcd3821,
    marine = 0x186c78;
  const enamel = finish(0x08777f, 0.288, 0.273),
    brass = finish(0xeaa142, 0.291, 0.673),
    glow = finish(0xffe188, 0.23, 0.21);
  glow.emissive.set(0xffdc7d).multiplyScalar(1.8);
  const checks = tile(128, 128, (c) => {
    c.fillStyle = '#f6edcd';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#163d51';
    c.fillRect(0, 0, 64, 64);
    c.fillRect(64, 64, 64, 64);
  });
  checks.repeat.x = 11;
  const checker = k.keep(new T.MeshStandardMaterial({map: checks, roughness: 0.421}));
  const floor = group(room);
  for (let i = 0; i < 52; i++) {
    const a = (i * TAU) / 52;
    box(
      floor,
      3.277 * sin(a),
      -0.157,
      3.277 * cos(a),
      0.286,
      0.049,
      0.317,
      i % 2 ? 0x28697a : 0xf1e4cd,
      0.012,
      0,
      a,
      0,
      1,
    );
  }
  for (const [r, y, m] of [
    [3.03, -0.069, enamel],
    [3.07, -0.114, brass],
    [3.465, -0.158, enamel],
    [3.556, -0.17, brass],
  ] as const) {
    const mesh = k.put(floor, new T.TorusGeometry(r, 0.042, 8, 122), m, 0, y, 0, PI / 2);
    mesh.castShadow = false;
  }
  k.bake(floor);
  for (const s of [-1, 1]) {
    const side = group(wall, s * 4.278, 0, 0);
    box(side, 0, 2.895, 0, 2.723, 5.79, 0.461, teal, 0.065);
    for (let i = -6; i < 7; i++)
      box(side, i * 0.196, 1.399, 0.231, 0.063, 2.802, 0.071, marine, 0.018, 0, 0, 0, 1);
    box(side, 0, 1.416, 0.269, 2.693, 0.113, 0.124, ivory, 0.036);
    box(side, 0, 1.518, 0.287, 2.673, 0.076, 0.12, red, 0.014);
    const edge = group(wall, 5.51 * s, 0, 0.016);
    edge.rotation.y = -s * 1.24;
    box(edge, s * 3, 2.892, 0, 6.07, 5.784, 0.348, marine, 0.06);
    for (let j = 0; j < 4; j++) {
      box(edge, s * (j * 1.54 + 0.5), 2.803, 0.183, 0.093, 5.613, 0.077, teal);
    }
    for (const x of [3.147, 5.345]) {
      const pillar = group(wall, s * x, 0, 0.37);
      box(pillar, 0, 2.316, 0, 0.382, 4.632, 0.433, enamel, 0.118);
      box(pillar, -0.024 * s, 2.321, 0.216, 0.169, 4.643, 0.053, ivory, 0.024);
      for (const h of [0.383, 0.61, 3.051, 3.268]) {
        cyl(pillar, 0, h, 0, 0.316, 0.153, brass, 0, 0, 0, 0.316, 19);
      }
      cyl(pillar, 0, 0.215, 0, 0.357, 0.42, ink);
    }
    const window = group(side, 0, 2.919, 0.264);
    box(window, 0, 0, 0, 1.652, 1.838, 0.171, ink, 0.076);
    for (let l = 0; l < 3; l++)
      for (let j = 0; j < 2; j++)
        box(
          window,
          (j - 0.5) * 0.712,
          (l - 1) * 0.518,
          0.113,
          0.65,
          0.445,
          0.057,
          0x88cfda,
          0.023,
          0,
          0,
          0,
          1,
        );
    box(window, 0, -0.97, 0.064, 1.96, 0.16, 0.403, brass);
    // three stone courses in the opening, and a brass canopy rail
    box(wall, s * 2.741, 2.803, -0.018, 0.595, 5.605, 0.29, 0x1d7a80, 0.112);
    box(wall, s * 2.435, 1.239, 0.037, 0.116, 2.471, 0.389, brass);
    box(wall, s * 2.534, 1.128, 0.053, 0.094, 2.269, 0.344, ivory);
    const lamp = group(wall, s * 2.355, 3.966, 1.31);
    cyl(lamp, 0, 0.814, 0, 0.025, 1.599, ink);
    cyl(lamp, 0, 0.14, 0, 0.207, 0.261, brass, 0, 0, 0, 0.118);
    cyl(lamp, 0, -0.049, 0, 0.422, 0.282, red, 0, 0, 0, 0.177);
    cyl(lamp, 0, -0.209, 0, 0.412, 0.065, glow);
    k.ball(lamp, 0, -0.235, 0, 0.127, 0.103, 0.126, glow);
    const rack = group(arcade, s * 4.267, 0, -2.93);
    rack.rotation.y = -s * 0.512;
    if (s > 0) {
      k.piece(room, 'Pump', 3.735, -0.143, -2.889, 0.792, -0.33);
      k.ao(arcade, 3.74, -0.158, -2.89, 1.972, 1.482, 0.56);
    } else {
      box(rack, 0, 0.358, 0, 1.436, 1.045, 0.891, red, 0.115);
      box(rack, 0, 0.899, 0, 1.51, 0.127, 0.965, k.timber(), 0.055);
      for (let l = 0; l < 4; l++) {
        box(rack, 0, 0.04 + l * 0.203, 0.452, 1.281, 0.186, 0.053, 0xdd4930, 0.024);
        box(rack, 0, 0.079 + l * 0.203, 0.493, 0.789, 0.05, 0.078, ivory, 0.021);
      }
      for (let j = -1; j <= 1; j++) {
        cyl(rack, j * 0.405, 1.177, 0, 0.154, 0.441, [0xf8bf2e, 0xe44123, 0x2672aa][j + 1]);
        cyl(rack, j * 0.405, 1.409, 0, 0.16, 0.064, ivory);
      }
      k.ao(arcade, -4.277, -0.158, -2.944, 2.047, 2.169, 0.59);
      const stack = group(arcade, -3.291, 0.013, -2.102);
      for (let j = 0; j < 3; j++) {
        ring(stack, (j % 2) * 0.045, j * 0.289, 0, 0.427, 0.159, 0x233140, PI / 2);
        ring(stack, (j % 2) * 0.045, j * 0.289, 0, 0.574, 0.014, 0x405573, PI / 2);
      }
      k.ao(arcade, -3.33, -0.158, -2.102, 1.674, 1.731, 0.714);
    }
  }
  const arch = new T.Shape();
  arch.moveTo(-2.48, 2.37);
  arch.bezierCurveTo(-2.23, 4.239, 2.23, 4.239, 2.48, 2.37);
  arch.lineTo(2.48, 7);
  arch.lineTo(-2.48, 7);
  k.put(
    wall,
    new T.ExtrudeGeometry(arch, {
      steps: 1,
      curveSegments: 32,
      depth: 0.24,
      bevelThickness: 0.045,
      bevelSize: 0.061,
      bevelSegments: 3,
    }),
    marine,
    0,
    0,
    -0.066,
  );
  for (const s of [-0.014, 0.104, 0.184]) {
    const points: [number, number, number][] = [];
    for (let j = 0; j <= 22; j++) {
      const t = (j / 22) * PI;
      points.push([(2.432 + s) * cos(t), 2.382 + (1.379 + s) * sin(t), 0.217]);
    }
    pipe(wall, points, s === 0.104 ? 0.072 : 0.051, s === 0.104 ? ivory : brass);
  }
  for (let i = 0; i < 43; i++) {
    const t = (i / 42) * PI;
    k.ball(wall, 2.779 * cos(t), 2.387 + 1.736 * sin(t), 0.23, 0.052, 0.052, 0.052, glow, false);
  }
  box(wall, 0, 4.611, 0.133, 11.504, 0.661, 0.496, enamel, 0.076);
  box(wall, 0, 4.592, 0.402, 11.512, 0.405, 0.068, checker, 0);
  box(wall, 0, 4.859, 0.419, 11.532, 0.089, 0.083, brass);
  box(wall, 0, 6.982, 0.029, 12, 4.254, 0.443, teal);
  box(wall, 0, 5.363, 1.704, 12, 0.282, 3.91, marine, 0.043);
  k.piece(room, 'Wing', 0, 4.014, -5.048, 0.881);
  for (let j = 0; j < 10; j++) {
    const x = (j - 4.5) * 0.545;
    cyl(wall, x, 0.508, -0.321, 0.03, 1.017, marine, 0, 0, 0, 0.033, 9);
  }
  box(wall, 0, 0.898, -0.276, 5.416, 0.102, 0.128, brass);
  box(wall, 0, 0.584, -0.276, 5.416, 0.039, 0.054, marine);
  k.bake(arcade);
  // The open door looks out onto the same beacon visible from the title screen.
  const beyond = group(room, 0, -0.487, -8.946);
  k.box(beyond, 0, -0.731, -6, 31, 0.473, 24, 0x118a9a, 0);
  for (let i = 0; i < 31; i++)
    k.box(
      beyond,
      3.734 * sin(i * 3.294),
      -0.49,
      -6.821 + 7.813 * cos(i * 8.79),
      0.274 + 0.08 * sin(i * 0.4),
      0.021,
      0.057,
      0xa2f5df,
      0.008,
      0,
      0.113,
      0,
      1,
    );
  headland(k, beyond, 2.015, -5.89, 0.67);
  village(k, beyond, -4.483, -7.894, 0.831, 6);
  k.ball(beyond, -4.347, -0.348, -7.319, 4.951, 0.461, 1.766, 0x6faf38);
  const hill = group(beyond);
  for (let i = -7; i < 8; i++) {
    k.ball(hill, i * 1.771, 0.098, -12.723, 3, 1.544 + 0.7 * sin(i * 3.711), 2.38, 0x58a667, false);
    if (i % 2) cypress(k, hill, i * 1.481, 0.147, -10.81, 0.814);
  }
  k.bake(hill);
  k.bake(beyond);
  k.piece(room, 'Balloon', -1.411, 3.128, -12.589, 0.626);
  return room;
}
