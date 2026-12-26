import * as T from 'three';
import {Kit, PI, group, cos, sin, coal} from './kit';
import {supports} from './riverside';
import {JOINT, ARM} from './traffic';
export function drawbridge(k: Kit, scene: T.Object3D) {
  const {box, cyl, ring, ball, put, pipe, finish: mat, timber: wood} = k;
  const ivory = mat(0xfff2d5, 0.29),
    tyreRidge = 0x252e31,
    oak = wood(0xbd8c58),
    darkOak = wood(0x945333),
    lightOak = wood(),
    paint = (c: number) => mat(c, 0.24, 0.16);
  // A second scale study. Two hinged leaves replace the fixed beams and the three loose planks.
  const liftSet = group(scene),
    foundation = group(liftSet);
  const enamel = paint(0xcc341d),
    railGreen = wood(0x185844, 0.5),
    honey = wood(0xe1a462, 0.57),
    brass = mat(0xe1a842, 0.27, 0.66),
    aged = mat(0x915121, 0.51, 0.46),
    blackened = mat(0x21332d, 0.45, 0.47);
  const joint = JOINT,
    armLength = ARM,
    deckWidth = 2.64,
    hingeHeight = 0.0175;
  const arms: T.Group[] = [];
  for (const s of [-1, 1]) {
    const arm = group(liftSet, s * joint, hingeHeight, 0);
    arms.push(arm);
    supports(k, arm, s);
    const lip = 0.034,
      stripeWidth = (armLength - lip) / 10;
    for (let i = 0; i < 10; i++) {
      const x = -s * (lip + (i + 0.5) * stripeWidth);
      box(arm, x, -0.071, 0, stripeWidth - 0.012, 0.142, deckWidth, i % 3 === 0 ? honey : lightOak, 0.032);
      for (const side of [-1, 1]) cyl(arm, x, 0.001, side * 1.164, 0.036, 0.012, brass, 0, 0, 0, 0.036, 16);
    }
    for (const side of [-1, 1]) {
      const za = side * 1.206;
      box(arm, (-s * armLength) / 2, -0.199, za, armLength, 0.201, 0.248, railGreen, 0.059);
      box(
        arm,
        -s * (armLength / 2 + 0.022),
        -0.195,
        side * 1.33,
        armLength - 0.045,
        0.14,
        0.043,
        railGreen,
        0.019,
      );
      for (let t of [0.18, 0.84, 1.5, 2.16, 2.72]) {
        cyl(arm, -s * t, -0.195, side * 1.36, 0.049, 0.033, brass, PI / 2);
        ball(arm, -s * t, -0.195, side * 1.376, 0.038, 0.037, 0.014, brass);
      }
      box(foundation, s * 3.016, 0.028, side * 1.334, 0.597, 0.141, 0.351, aged, 0.045);
      box(foundation, s * 2.957, -0.088, side * 1.326, 0.562, 0.297, 0.343, blackened, 0.09);
      cyl(foundation, s * joint, hingeHeight, side * 1.345, 0.191, 0.415, brass, PI / 2);
      cyl(arm, 0, 0, side * 1.567, 0.156, 0.048, aged, PI / 2);
      cyl(arm, 0, 0, side * 1.603, 0.133, 0.041, brass, PI / 2);
      cyl(arm, 0, 0, side * 1.633, 0.069, 0.047, aged, PI / 2, 0, 0, 0.069, 6);
      ring(arm, 0, 0, side * 1.624, 0.115, 0.014, brass);
    }
    box(arm, (-s * armLength) / 2, -0.204, 0, armLength - 0.09, 0.15, 0.206, oak, 0.033);
    box(arm, -s * (armLength - 0.079), -0.195, 0, 0.144, 0.13, 2.24, oak, 0.04);
    for (const d of [0.67, 1.35, 2.05]) box(arm, -s * d, -0.174, 0, 0.092, 0.086, 2.36, darkOak, 0.027);
    box(foundation, s * (joint + 0.082), -0.071, 0, 0.209, 0.154, 2.29, darkOak, 0.036);
    for (let i = 0; i < 3; i++)
      box(
        foundation,
        s * (joint + 0.027),
        -0.111 - i * 0.31,
        1.937,
        0.355,
        0.315,
        1.107,
        [0xb2a78a, 0xb0a588, 0xc6b999][i],
        0.09,
      );
  }
  // An actual wheel on a brass gearbox, angled upwards so that a small hand can see it.
  const pedal = group(foundation, -3.34, 0.747, 3.587);
  pedal.rotation.x = -0.775;
  pedal.rotation.y = -0.142;
  const winch = group(liftSet, -3.34, 0.747, 3.587);
  winch.rotation.x = -0.775;
  winch.rotation.y = -0.142;
  const wheel = group(winch, 0, 0, 0.225);
  wheel.scale.setScalar(0.95);
  box(foundation, -3.38, 0.045, 3.344, 1.14, 0.18, 0.954, oak, 0.073);
  box(foundation, -3.38, 0.399, 3.302, 0.628, 0.742, 0.602, railGreen, 0.081);
  box(foundation, -3.38, 0.652, 3.297, 0.754, 0.271, 0.621, honey, 0.061);
  pipe(
    foundation,
    [
      [-3.38, 0.637, 3.329],
      [-3.27, 0.381, 2.667],
      [-3.164, 0.207, 1.827],
      [-2.91, 0.028, 1.594],
    ],
    0.055,
    aged,
  );
  cyl(pedal, 0, 0, -0.133, 0.337, 0.46, aged, PI / 2);
  cyl(pedal, 0, 0, 0.086, 0.289, 0.045, brass, PI / 2);
  cyl(pedal, 0, 0, 0.132, 0.141, 0.329, brass, PI / 2);
  ring(wheel, 0, 0, 0, 0.711, 0.096, enamel);
  for (let i = 0; i < 3; i++) {
    let t = i * ((2 * PI) / 3) - 0.807;
    box(wheel, 0.37 * cos(t), 0.37 * sin(t), 0.002, 0.637, 0.137, 0.124, enamel, 0.059, 0, 0, t);
  }
  cyl(wheel, 0, 0, 0, 0.205, 0.201, enamel, PI / 2);
  cyl(wheel, 0, 0, 0.12, 0.157, 0.087, brass, PI / 2);
  ball(wheel, 0, 0, 0.156, 0.092, 0.092, 0.033, aged);
  const handle = group(wheel, 0.707 * cos(-0.807), 0.707 * sin(-0.807), 0.04);
  cyl(handle, 0, 0, 0.052, 0.117, 0.113, brass, PI / 2);
  cyl(handle, 0, 0, 0.205, 0.084, 0.223, ivory, PI / 2, 0, 0, 0.122);
  ball(handle, 0, 0, 0.313, 0.122, 0.122, 0.071, ivory);
  // Stepped waterline and belting on the tug. The bow points downstream, along +Z.
  const tug = group(liftSet, 0, -1.073, 0),
    hullPaint = paint(0xdd4726),
    blueGreen = paint(0x118c89),
    tugGlass = paint(0x214652);
  function hull(rows: number[][], material: T.Material, cap = false) {
    const vertices: number[] = [],
      idx: number[] = [],
      segments = 48;
    for (let r = 0; r < rows.length; r++) {
      const [y, beam, length] = rows[r];
      for (let j = 0; j < segments; j++) {
        const a = (j * PI * 2) / segments,
          ca = cos(a),
          sa = sin(a);
        const xi = Math.sign(sa) * Math.pow(Math.abs(sa), 0.755) * (1 - 0.2 * ca),
          zi = Math.sign(ca) * Math.pow(Math.abs(ca), 0.788);
        vertices.push(xi * beam, y + Math.pow(Math.max(0, ca), 4) * 0.076, zi * length);
        if (r > 0) {
          const t = r * segments + j,
            u = r * segments + ((j + 1) % segments);
          idx.push(t - segments, u - segments, t, u - segments, u, t);
        }
      }
    }
    if (cap) {
      const a = vertices.length / 3;
      vertices.push(0, rows.at(-1)![0], 0);
      for (let j = 0; j < segments; j++) idx.push(a, a - segments + j, a - segments + ((j + 1) % segments));
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(idx);
    geometry.computeVertexNormals();
    put(tug, geometry, material, 0, 0, 0);
  }
  hull(
    [
      [-0.29, 0.463, 0.76],
      [-0.089, 0.63, 0.936],
      [0.078, 0.713, 1.009],
      [0.291, 0.749, 1.081],
      [0.431, 0.729, 1.036],
    ],
    hullPaint,
  );
  hull(
    [
      [0.327, 0.741, 1.074],
      [0.344, 0.768, 1.093],
      [0.399, 0.77, 1.106],
      [0.42, 0.733, 1.071],
    ],
    blackened,
  );
  hull(
    [
      [0.41, 0.75, 1.076],
      [0.447, 0.724, 1.032],
      [0.46, 0.693, 1.016],
    ],
    honey,
    true,
  );
  box(tug, 0, 0.608, -0.055, 1.145, 0.304, 1.353, ivory, 0.141, 0, 0, 0, 4);
  box(tug, 0, 0.758, 0.042, 1.07, 0.089, 1.144, blueGreen, 0.042);
  box(tug, 0, 1.012, 0.035, 0.999, 0.545, 1.046, ivory, 0.11, 0, 0, 0, 4);
  for (const s of [-1, 1]) {
    for (const side of [-1, 1]) {
      box(tug, s * 0.203, 1.035, 0.036 + side * 0.527, 0.345, 0.305, 0.052, brass, 0.029);
      box(tug, s * 0.203, 1.035, 0.036 + side * 0.548, 0.271, 0.242, 0.042, tugGlass, 0.049);
      box(tug, s * 0.5, 1.035, 0.036 + side * 0.2, 0.037, 0.324, 0.32, brass, 0.023);
      box(tug, s * 0.521, 1.035, 0.036 + side * 0.2, 0.035, 0.252, 0.246, tugGlass, 0.05);
      ring(tug, s * 0.767, 0.294, side * 0.494, 0.134, 0.048, tyreRidge, 0, PI / 2);
      pipe(
        tug,
        [
          [s * 0.577, 0.522, side * 0.496],
          [s * 0.716, 0.503, side * 0.493],
          [s * 0.77, 0.425, side * 0.502],
        ],
        0.022,
        ivory,
      );
    }
    cyl(tug, s * 0.378, 0.528, -0.832, 0.053, 0.141, brass);
  }
  box(tug, 0, 1.312, 0.038, 1.152, 0.153, 1.189, blueGreen, 0.084, 0, 0, 0, 5);
  cyl(tug, 0, 1.392, -0.116, 0.226, 0.109, aged);
  cyl(tug, 0, 1.564, -0.116, 0.164, 0.341, brass, 0, 0, 0, 0.149);
  cyl(tug, 0, 1.751, -0.116, 0.19, 0.107, hullPaint);
  cyl(tug, 0, 1.81, -0.116, 0.139, 0.017, coal);
  const life = group(tug, 0.411, 0.696, 0.651);
  life.rotation.y = 0.39;
  ring(life, 0, 0, 0, 0.164, 0.049, ivory);
  for (let i = 0; i < 4; i++) {
    const tube = put(life, new T.TorusGeometry(0.164, 0.051, 10, 10, 0.61), hullPaint, 0, 0, 0);
    tube.rotation.z = (i * PI) / 2 - 0.305;
  }
  for (let i = 0; i < 3; i++) {
    ring(
      tug,
      0,
      0.013 - i * 0.005,
      0,
      1.03 + i * 0.113,
      0.018 - i * 0.003,
      [0xaff3df, 0x83e5d5, 0x62cebd][i],
      PI / 2,
    ).scale.set(0.777, 1.126, 0.63);
  }

  for (const node of [wheel, foundation, ...arms, tug]) k.bake(node);
  return {liftSet, arms, wheel, tug, handle};
}
