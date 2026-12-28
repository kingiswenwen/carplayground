import {Group} from 'three';
import {lantern, stash, streamers} from './worksite';
import {village} from './coast';
import {carry} from './journey';
import {type Pose, World, type Gesture} from './world';
import {group, vec, PI, TAU, clamp, min, max, abs, sin, cos, ease, smoothstep, hypot, damp} from './kit';
import {Garden, treeLine, landscape, fence} from './meadow';
import {drawbridge} from './drawbridge';
import {channel} from './water';
import {cabin, cottage} from './buildings';
import {friend, flag} from './friends';
import {player, bump, cruise} from './motor';
import type {LocationId} from './trip';

function segment(x: number, z: number, x0: number, z0: number, u: number, v: number) {
  const dx = u - x0,
    dz = v - z0;
  const f = clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz), 0, 1);
  return hypot(x - (x0 + f * dx), z - (z0 + f * dz));
}
export function forkPath(x: number, z: number) {
  return min(
    segment(x, z, 0, 16, 0, 0.88) - 1.844,
    segment(x, z, 0, 0.88, -3.334, -2.25) - 1.673,
    segment(x, z, -3.334, -2.25, -8.32, -11.666) - 1.485,
    segment(x, z, 0.11, 0.807, 3.611, -1.36) - 1.761,
    segment(x, z, 2.536, -2.88, 7.23, -5.07) - 1.592,
  );
}
const signX = 0.512,
  signZ = -2.207;
export function guidepost(w: World, x: number, z: number) {
  const {k, scene} = w,
    {box, cyl, pipe, finish, timber, ball} = k;
  const sign = group(scene, x, 0, z);
  box(sign, 0, 0.913, 0, 0.163, 1.852, 0.178, timber(0xb17446));
  box(sign, 0, 0.209, 0, 0.241, 0.421, 0.245, finish(0xc48543, 0.291, 0.464));
  const plan = group(sign, 0, 1.593, 0);
  plan.rotation.x = -0.204;
  const frames = [-0.56, 0, 0.56].map((t, i) => {
    const leaf = group(plan, t, 0, i === 1 ? 0.009 : 0.044);
    leaf.rotation.y = [-0.245, 0.188, -0.171][i];
    box(leaf, 0, 0, 0, 0.592, 1.124, 0.153, timber(), 0.056);
    box(leaf, 0, 0, 0.074, 0.549, 1.002, 0.045, 0xe0d68f, 0.021);
    return leaf;
  });
  for (const col of [-1, 1]) {
    const g = frames[col + 1];
    for (let j = 0; j < 3; j++)
      ball(g, 0.093 * cos(j * 3.08), 0.148 * col + 0.13 * sin(j * 4.33), 0.094, 0.14, 0.174, 0.033, 0x649844);
  }
  pipe(
    plan,
    [
      [-0.781, -0.246, 0.168],
      [-0.33, 0.196, 0.154],
      [0.026, 0.016, 0.157],
      [0.752, 0.303, 0.204],
    ],
    0.071,
    0x45b4ba,
  );
  const pin = group(plan, 0.102, 0.296, 0.18);
  const red = finish(0xdf3d24, 0.271, 0.15);
  cyl(pin, 0, 0.028, 0, 0.019, 0.312, red, 0, 0, 0, 0.157, 24);
  ball(pin, 0, 0.191, 0, 0.177, 0.174, 0.097, red);
  cyl(pin, 0, 0.211, 0.093, 0.063, 0.069, 0xfff3ca, PI / 2);
  k.bake(sign);
  return sign;
}
// Reuse only the junction scenery on a quick return. World.dispose still
// releases its GPU resources. The next renderer uploads the retained CPU meshes.
// Never retain the canvas, controls, trip or car with this short-lived model.
let parked: ReturnType<typeof buildJunction> | undefined;
let expiry: ReturnType<typeof setTimeout> | undefined;

function clearJunction() {
  parked = undefined;
}

function buildJunction(k: World['k']) {
  const scene = new Group();
  const garden = new Garden(k, scene);
  const banks = group(scene, -4.867, 0, -6.198),
    angle = 2.286;
  banks.rotation.y = angle;
  const frame = group(banks);
  const bridge = drawbridge(k, banks),
    stream = channel(k, banks, 62, false);
  const world = (x: number, z: number) =>
    [
      banks.position.x + cos(angle) * x + sin(angle) * z,
      banks.position.z - sin(angle) * x + cos(angle) * z,
    ] as const;
  const along = (x: number, z: number) => {
    const [u, v] = world(x, z);
    return min(forkPath(u, v), max(abs(u - 4.977) - 3.59, abs(v + 5.605) - 2.678));
  };
  for (const side of [-1, 1]) {
    const land = landscape(k, banks, along, () => 0, 35, 61, side * 20.396);
    const attr = land.geometry.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      const x = attr.getX(i),
        z = attr.getZ(i);
      const slide = sin(z * 0.733 + 0.519) * smoothstep(abs(z), 1.531, 5.611);
      attr.setX(i, x + slide * 0.516);
      attr.setY(
        i,
        attr.getY(i) - smoothstep(abs(z), 1.568, 3.162) * (1 - smoothstep(abs(x), 2.89, 3.808)) * 1.263,
      );
    }
    land.geometry.computeVertexNormals();
    for (let i = -28; i <= 27; i++) {
      const z = i * 0.734;
      if (abs(z) < 3.39) {
        for (let j = 0; j < 3; j++)
          k.box(
            frame,
            3.142 * side,
            -0.22 - 0.429 * j,
            z,
            0.536,
            0.444,
            0.772,
            k.stone,
            0.066,
            0.011,
            0,
            0,
            1,
          );
      }
      const move = sin(z * 0.733 + 0.519) * smoothstep(abs(z), 1.531, 5.611);
      if (abs(z) > 1.62) {
        for (let j = 0; j < 3; j++) {
          const [x0, z0] = world((2.62 + j * 0.392) * side + 0.516 * move, z);
          const r = k.random();
          if (x0 < 1.61 || x0 > 8.81 || z0 > -2.974)
            garden.stone(x0, -0.949 + j * 0.306, z0, 0.294 + r * 0.49, 0.688 + r * 0.437);
        }
        if (!(side < 0 && abs(z - 3.53) < 1.127)) {
          const [x, z0] = world(3.948 * side + 0.516 * move, z);
          if ((x < 1.34 || x > 8.872 || z0 > -2.814) && forkPath(x, z0) > 0.641)
            garden.tuft(x, 0.025, z0, 0.42 + k.random() * 0.495);
        }
      }
    }
  }
  k.bake(frame);
  const cottages = group(scene, 4.617, 0, -3.99);
  cottages.rotation.y = -0.261;
  cottages.scale.setScalar(0.714);
  const sheds = [cabin(k, cottages, -2.441, 0, 0, 4.68), cabin(k, cottages, 2.441, 0, 1, 4.68)];
  sheds[0].poseDoor(0.973);
  sheds[0].lights(true);
  sheds[1].poseDoor(0.138);
  const bear = friend(k, scene, 'bear', 'hiker');
  const [bx, bz] = world(4.649, 0.028);
  bear.root.position.set(bx, 0.016, bz);
  bear.root.rotation.y = 0.482;
  bear.root.scale.setScalar(1.076);
  const station = flag(k, scene, bx - 1.12, bz - 0.281);
  const cabinHill = cottage(k, scene, -10.726, -14.628);
  cabinHill.rotation.y = 0.471;
  const porch = cottage(k, scene, 8.742, -17.242, false);
  porch.scale.setScalar(1.191);
  const riverTest = (x: number, z: number) => (x + 4.867) * cos(angle) - (z + 6.198) * sin(angle);
  const allow = (x: number, z: number) =>
    abs(riverTest(x, z)) > 4.03 &&
    (x < 1.29 || x > 8.83 || z > -2.916) &&
    !(abs(x - signX) < 1.185 && abs(z - signZ) < 1.084);
  garden.sow(forkPath, () => 0, allow, 13, 10);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const x = s * (6.42 + k.random() * 9.14),
        z = -6.77 - k.random() * 12.21;
      if ((x < 1.34 || x > 8.872 || z < -9.55) && abs(riverTest(x, z)) > 4.53 && forkPath(x, z) > 2.547)
        garden.pine(x, -0.045, z, 2.721 + 5.423 * k.random(), i > 6);
    }
    for (let i = 0; i < 12; i++) {
      const x = s * (3.785 + k.random() * 4.13),
        z = k.random() * 7.823;
      if (allow(x, z) && !(x < 0 && z < 3.821) && forkPath(x, z) > 0.717)
        garden.bush(x, 0.088, z, 0.446 + k.random() * 0.821);
    }
    fence(k, scene, [s * 3.339, 0.084, 3.561], [s * 3.589, 0.084, 8.43]);
    for (let j = 0; j < 57; j++) {
      const x = (2.125 + k.random() * 1.336) * s,
        z = 1.774 + k.random() * 5.852;
      if (forkPath(x, z) > 0.138) {
        garden.tuft(x, 0.073, z, 0.225 + k.random() * 0.286);
        if (j % 2 === 0) garden.flower(x, 0.066, z, 0.261 + k.random() * 0.36, j % 3 ? 0xfffbdb : 0xffcc54);
        if (j % 3 === 0) garden.stone(x, 0.081, z, 0.1 + k.random() * 0.391);
      }
    }
  }
  garden.oak(-9.61, 0, -6.577, 7.334);
  garden.oak(8.879, 0, -2.197, 7.641);
  garden.oak(-9.798, 0, 1.954, 6.132);
  garden.oak(10.42, 0, 2.118, 6.215);
  garden.pine(9.71, 0, -5.21, 5.41);
  treeLine(garden, (x, z) => abs(riverTest(x, z)) < 4.4);
  const scenery = group(scene);
  village(k, scene, -1.387, -20.644, 1.847, 8);
  for (const s of [-1, 1]) {
    lantern(k, scenery, s * 3.383, 3.536, 1.109);
    stash(k, scenery, 'Flowerpot', 2.678 * s, 0.088, 2.876, 0.837);
  }
  k.piece(scenery, 'Pump', 7.684, 0.039, -1.917, 0.878, -0.482);
  k.piece(scenery, 'Life', -3.877, 0.948, -0.603, 0.732, 0.469);
  k.cyl(scenery, -3.911, 0.554, -0.788, 0.115, 1.314, 0x1b6c75);
  streamers(k, scenery, [-2.012, 3.229, -8.217], [1.576, 3.773, -7.784], 8, 0.428);
  for (const [x, z] of [
    [-2.012, -8.217],
    [1.576, -7.784],
  ])
    k.cyl(scenery, x, 1.891, z, 0.073, 3.786, 0x135e60);
  k.bake(scenery, true);
  for (let i = 0; i < 18; i++) {
    const a = (i * TAU) / 18;
    garden.stone(signX + 0.981 * cos(a), 0.124, signZ + 0.761 * sin(a), 0.196 + k.random() * 0.144);
    garden.flower(
      signX + 0.663 * cos(a),
      0.12,
      signZ + 0.472 * sin(a),
      0.245 + k.random() * 0.321,
      i % 2 ? 0xfff6d3 : 0xf0903b,
    );
  }
  garden.finish();
  return {scene, banks, bridge, stream, cottages, station, bear};
}

export async function fork(w: World) {
  const {k, scene} = w;
  const car = await player(w, 0.952);
  if (w.disposed) return;
  const entry = vec(0.038, 0.012, 2.754);
  car.place(entry.x, entry.z, 2.138, 0.019);
  carry(w, car);
  clearTimeout(expiry);
  const junction = parked ?? buildJunction(k);
  parked = undefined;
  const {banks, bridge, stream, cottages, station, bear} = junction;
  scene.add(junction.scene);
  bear.root.visible = !w.trip.guest;
  w.hooks.push(() => {
    if (w.gpu.getContext().isContextLost()) return;
    parked = junction;
    expiry = setTimeout(clearJunction, 15000);
  });
  const balloon = k.piece(scene, 'Balloon', -4.188, 3.416, -12.827, 1.376);
  w.update((t) => {
    if (!w.quiet) balloon.position.y = 3.416 + 0.178 * sin(t * 0.774);
  });
  const sign = guidepost(w, signX, signZ);
  const frameJunction = () => {
    sign.scale.setScalar(w.portrait ? 1.38 : 1.093);
    car.group.scale.setScalar(w.aspect < 0.6 ? 1.08 : 0.952);
  };
  frameJunction();
  w.onResize = frameJunction;
  let reach = 0,
    glide = 0,
    arriving: LocationId | undefined,
    goTo: LocationId | undefined,
    driving = false,
    planned = vec(),
    offset = vec(),
    timer = 0;
  let touching = false;
  let desired = 1.87;
  const route = (to: LocationId) => {
    if (arriving) return;
    if (to === 'atlas') {
      w.go('atlas');
      return;
    }
    w.cb.coach('forkRoad');
    goTo = to;
    planned = vec(to === 'creek' ? -3.159 : 3.623, 0, to === 'creek' ? -2.1 : -2.161);
    driving = true;
    w.cb.ring('roll');
  };
  w.bind({
    id: 'river',
    label: '开到溪边，让船过桥',
    object: banks,
    local: [0, 0.79, -0.472],
    priority: 0,
    hit: (p) => {
      const q = w.ground(p, 0.683);
      return q.x < -1.33 && q.z < -0.883;
    },
    tap: () => route('creek'),
  });
  w.bind({
    id: 'garage',
    label: '开到双门车库停车',
    object: cottages,
    local: [0, 1.881, 0],
    priority: 0,
    tap: () => route('M01'),
  });
  w.bind({
    id: 'map',
    label: '打开路边小镇地图，去别的地方',
    object: sign,
    local: [0, 1.571, 0],
    priority: 13,
    radius: 46,
    tap: () => w.go('atlas'),
  });
  function guide(e: Gesture) {
    const p = e.point().add(offset);
    const x = clamp(p.x, -5.77, 6.42),
      z = clamp(p.z, -4.2, 5.1);
    planned.set(x, 0, z);
    driving = true;
    touching = true;
    goTo = undefined;
  }
  w.bind({
    id: 'driver',
    label: '推车出发，在路口选择方向',
    object: car.group,
    local: [0, 1.172, 0],
    radius: 48,
    priority: 3,
    down: (e) => {
      driving = false;
      goTo = undefined;
      offset.copy(car.group.position).sub(e.point());
      offset.y = 0;
    },
    move: guide,
    up: (e, c) => {
      touching = false;
      if (c) {
        driving = false;
        return;
      }
      if (e.drag) {
        const v = e.point();
        if (v.x < -0.912 && v.z < -0.998) route('creek');
        else if (v.x > 1.332 && v.z < -0.941) route('M01');
        else driving = false;
      }
    },
    tap: () => {
      if (car.group.position.z < 1.93) route('creek');
      else {
        planned.set(0, 0, 1.496);
        driving = true;
        goTo = undefined;
        w.cb.ring('roll');
      }
    },
    key: (key) => {
      if (key === 'ArrowLeft') route('creek');
      if (key === 'ArrowRight') route('M01');
      if (!arriving && (key === 'ArrowUp' || key === 'ArrowDown')) {
        planned.set(0, 0, key === 'ArrowUp' ? 0.88 : 4.58);
        driving = true;
        goTo = undefined;
        w.cb.ring('roll');
      }
    },
  });
  w.floorTap = (p) => {
    const v = w.ground(p);
    if (v.x < -1.234 && v.z < 1.342) route('creek');
    else if (v.x > 1.277 && v.z < 1.31) route('M01');
    else {
      planned.set(clamp(v.x, -2.4, 2.4), 0, clamp(v.z, 0.75, 4.581));
      goTo = undefined;
      driving = true;
    }
  };
  w.hint = () =>
    abs(car.group.position.z) > 2 ? 'driver' : ['map', 'garage', 'river'][Math.floor(w.time / 5) % 3];
  const dir = () =>
    arriving === 'M01' || goTo === 'M01' ? 1 : arriving === 'creek' || goTo === 'creek' ? -1 : 0;
  w.cameraPose = (): Pose => {
    const p = car.group.position;
    if (w.portrait)
      return [
        clamp(23.7 / w.aspect, 26.21, 62.5) - 3.83 * glide,
        0.035,
        0.712 - 0.098 * glide,
        p.x * 0.243,
        0.683,
        -1.296 - glide * 1.567,
      ];
    const intro = w.quiet ? 1 : ease(clamp(w.time / 1.51, 0, 1));
    return w.fit(
      [
        17.636 - 1.154 * intro - 2.262 * glide,
        0.055 - 0.046 * glide * dir(),
        0.465 - 0.071 * intro - 0.047 * glide,
        p.x * 0.76,
        0.69 - 0.1 * glide,
        -0.751 - (2.75 - p.z) * 0.817,
      ],
      1.443,
    );
  };
  w.update((t, dt) => {
    const p = car.group.position;
    const phi = 0.911 + 0.115 * sin(t * 0.693);
    bridge.arms[0].rotation.z = phi;
    bridge.arms[1].rotation.z = -phi;
    bridge.wheel.rotation.z = -3.75 * phi;
    bridge.tug.position.z = -2.902 + 0.089 * sin(t * 0.649);
    bridge.tug.position.y = -1.068 + 0.021 * sin(t * 3.88);
    bear.animate(t, true, false, w.quiet);
    station.cloth.rotation.y = 0.181 * sin(t * 3.8);
    if (!w.quiet) stream(t);
    if (driving && !arriving) {
      const prev = p.clone(),
        ang = car.group.rotation.y;
      const v = planned.clone().sub(p);
      // Follow the finger with the nearer axle. Use a small dead band to
      // avoid steering chatter, and leave automatic routes at their usual pace.
      const rev = !goTo && v.x * cos(ang) - v.z * sin(ang) < (touching ? -0.08 : -0.886);
      const finish = touching
        ? cruise(car, planned, dt, min(11, 6 + v.length() * 2), rev, 9)
        : cruise(car, planned, dt, goTo ? 4.485 : 3.895, rev);
      const radius = abs(p.x - signX) ** 2 + abs(p.z - signZ) ** 2;
      if (forkPath(p.x, p.z) > 0.083 || radius < 2.184 || (!goTo && p.z < 0 && abs(p.x) < 1.677)) {
        p.copy(prev);
        bump(w, car);
        if (!touching) {
          driving = false;
          w.cb.coach('forkBlocked');
          w.say('花坛挡住了，往两边的路开');
        }
      }
      reach = abs(p.z - 2.75);
      w.moved();
      if (goTo && (finish || p.distanceTo(planned) < 0.824 || (p.z < -0.89 && abs(p.x) > 2.09))) {
        driving = false;
        arriving = goTo;
        timer = t;
      } else if (finish) driving = false;
    }
    if (!driving && arriving) {
      desired = arriving === 'M01' ? 1.153 : 2.121;
      car.group.rotation.y = damp(car.group.rotation.y, desired, 8, dt);
      if (t - timer > 0.312) {
        timer = 1e9;
        w.go(arriving);
      }
    }
    if (!touching) glide = damp(glide, smoothstep(reach, 0, 5.23), 5.15, dt);

    Object.assign(w.data, {x: +p.x.toFixed(2), z: +p.z.toFixed(2), leaving: arriving ?? '', mud: w.trip.mud});
  });
}
