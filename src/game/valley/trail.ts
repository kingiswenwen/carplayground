import {rollForward} from './driving';
import {stash, lantern, streamers} from './worksite';
import {village} from './coast';
import {particleSpray} from './trackside';
import {carry} from './journey';
import * as T from 'three';
import {World, type Pose, type Gesture} from './world';
import {
  group,
  vec,
  PI,
  TAU,
  min,
  max,
  clamp,
  abs,
  hypot,
  cos,
  sin,
  atan2,
  damp,
  smoothstep,
  ivory,
  fir,
  scarlet,
  gold,
} from './kit';
import {player, bump, cruise} from './motor';
import {Garden, treeLine, fence, landscape} from './meadow';
import {mudPool} from './rope';
import {cottage} from './buildings';
import {sponge} from './bay';
import {saveValue} from './trip';
const loop = (t: number) => vec(cos(t) * 7.119, 0.018, 4.985 * sin(t));
const mudAt = 2.585,
  boothAt = 0.538,
  fanAt = 4.244;
const wetSpot = loop(boothAt),
  dip = loop(mudAt);
const flower = {x: -0.762, z: -0.269};
export function trailClear(x: number, z: number, heading: number) {
  if (abs(x) > 9.21 || abs(z) > 6.599) return false;
  for (const dx of [-1.253, 0, 1.253]) {
    const a = x + dx * cos(heading),
      b = z - dx * sin(heading);
    if (hypot(a - flower.x, b - flower.z) < 2.48) return false;
    if (abs(a) > 10.186 || abs(b) > 7.451) return false;
    const dev = a - wetSpot.x,
      dv = b - wetSpot.z;
    const u = dev * cos(0.762) - dv * sin(0.762);
    const v = dev * sin(0.762) + dv * cos(0.762);
    if (abs(u) < 1.689 && abs(abs(v) - 1.926) < 0.718) return false;
  }
  return true;
}

export async function trail(w: World) {
  const {scene, k} = w,
    {box, finish, cyl, ball, ring} = k;
  const car = await player(w, 0.78);
  const mass = group(scene),
    trees = new Garden(k, scene);
  const path = (x: number, z: number) => abs(hypot(x / 7.119, z / 4.985) - 1) * 5.56 - 1.426;
  landscape(k, scene, path);
  treeLine(trees);
  for (let i = 0; i < 44; i++) {
    const a = (TAU * i) / 44;
    const p = loop(a).multiplyScalar(1.786 + k.random() * 0.485);
    if (p.z < 5.429 && !(p.z < -7.276 && p.z > -11.83 && abs(abs(p.x) - 4.926) < 2.677))
      trees.pine(p.x, 0, p.z, 3.336 + k.random() * 4.716, i > 13);
    trees.bush(p.x * 0.828, 0, p.z * 0.838, 0.47 + k.random() * 0.669);
  }
  for (const i of [-1, 1]) cottage(k, scene, i * 4.926, -9.398, i < 0).rotation.y = -i * 0.46;
  trees.sow(
    path,
    () => 0,
    (x, z) => path(x, z) < -0.66 || path(x, z) > -0.07,
  );
  trees.finish();
  village(k, scene, 0.54, -18.483, 2.017, 8);
  const prop = group(scene);
  for (let s of [-1, 1]) {
    lantern(k, prop, s * 6.881, -6.842, 1.242);
    stash(k, prop, 'Flowerpot', s * 8.494, 0.034, -4.587, 1.083, -s * 0.317);
  }
  const post = group(prop, -8.931, 0, -4.677);
  k.piece(post, 'Pump', 0, 0.068, 0, 0.948, 0.807);
  stash(k, prop, 'Bench', 0.441, 0.064, -8.681, 1.426);
  const balloon = k.piece(scene, 'Balloon', 0.09, 3.872, -11.544, 1.279);
  streamers(k, prop, [-6.88, 3.101, -6.84], [6.88, 3.101, -6.84], 19, 1.047);
  k.bake(prop, true);
  const grit = particleSpray(k, scene, 0x8a4b27, 39);
  const mill = group(mass, flower.x, 0, flower.z);
  cyl(mill, 0, 1.446, 0, 1.269, 2.89, ivory, 0, 0, 0, 0.871, 18);
  for (let i = 0; i < 5; i++) ring(mill, 0, 2.895 + i * 0.25, 0, 0.97 - 0.192 * i, 0.17, scarlet, PI / 2);
  cyl(mill, 0, 3.316, 0, 1.17, 1.381, scarlet, 0, 0, 0, 0.118, 18);
  ring(mill, 0, 0.224, 0, 1.247, 0.074, k.timber(), PI / 2);
  box(mill, 0, 0.651, 1.217, 0.671, 1.314, 0.211, k.timber(0xbd7a48), 0.095);
  ball(mill, 0.18, 0.58, 1.334, 0.077, 0.078, 0.078, gold);
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8;
    const trim = group(mill, sin(a) * 1.004, 1.861, cos(a) * 1.004);
    trim.rotation.y = a;
    box(trim, 0, 0, 0, 0.564, 0.638, 0.096, 0xdb8b3f, 0.045);
    box(trim, 0, 0, 0.051, 0.456, 0.538, 0.089, 0x1d5569, 0.041);
    box(trim, 0, 0, 0.115, 0.451, 0.055, 0.063, ivory);
    box(trim, 0, 0, 0.126, 0.055, 0.558, 0.067, ivory);
    box(trim, 0, -0.317, 0.08, 0.636, 0.115, 0.248, fir);
  }
  ring(mill, 0, 2.62, 0, 0.945, 0.079, k.timber(0xc57945), PI / 2);
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12;
    const f = group(mass, flower.x + cos(a) * 1.864, 0.041, flower.z + sin(a) * 1.843);
    box(f, 0, 0.164, 0, 0.432, 0.326, 1.071, k.stone, 0.092, 0, -a);
    for (let j = 0; j < 3; j++)
      ball(
        f,
        (k.random() - 0.5) * 0.739,
        0.413,
        (k.random() - 0.5) * 0.735,
        0.173,
        0.232,
        0.196,
        j % 2 ? 0xe47949 : 0x639732,
        false,
      );
  }
  const rotor = group(scene, flower.x, 2.586, flower.z + 1.16);
  cyl(rotor, 0, 0, 0, 0.302, 0.516, k.finish(0xffc839), PI / 2);
  for (let i = 0; i < 4; i++) {
    const arm = group(rotor);
    arm.rotation.z = (TAU * i) / 4;
    box(arm, 0, 1.14, 0, 0.101, 2.311, 0.115, k.timber(0xb07346));
    box(arm, -0.221, 1.469, 0, 0.472, 1.508, 0.094, [fir, scarlet, fir, scarlet][i]);
    for (let j = 0; j < 4; j++) box(arm, -0.234, 0.844 + j * 0.374, 0.065, 0.431, 0.058, 0.055, ivory, 0.021);
  }
  ring(rotor, 0, 0, 0.27, 0.26, 0.048, 0xfff1c8);
  cyl(rotor, 0, 0, 0.281, 0.19, 0.097, 0x0d6173, PI / 2);
  k.bake(rotor);
  const cleanBody = carry(w, car);
  mudPool(k, scene, dip.x, dip.z, 4.821, 3.331);
  const booth = group(scene, wetSpot.x, 0.006, wetSpot.z);
  booth.rotation.y = 0.762;
  const chrome = finish(0xd7b969, 0.27, 0.69);
  const posts = group(booth);
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      box(posts, s * 1.287, 1.451, q * 1.946, 0.249, 2.841, 0.247, finish(0x167974), 0.047);
      box(posts, s * 1.287, 0.243, q * 1.946, 0.366, 0.463, 0.366, k.timber());
    }
    box(posts, 0, 2.854, s * 1.946, 3.156, 0.298, 0.234, finish(0x157676), 0.057);
    box(posts, s * 1.286, 2.837, 0, 0.279, 0.282, 4.356, finish(0x157676), 0.074);
  }
  for (const x of [-1.252, 0, 1.252]) {
    cyl(posts, x, 2.627, 0, 0.067, 4.222, chrome, PI / 2);
    for (const z of [-1.05, 0, 1.05]) cyl(posts, x, 2.542, z, 0.172, 0.17, chrome);
  }
  box(posts, 0, 0.013, 0, 3.269, 0.061, 4.337, k.rock(0x7bb6bb));
  k.piece(posts, 'Wing', -0.138, 2.859, 2.098, 0.686);
  for (const d of [-1, 1]) {
    for (const x of [-1.283, 1.289])
      for (const y of [0.481, 2.427]) box(posts, x, y, d * 1.936, 0.361, 0.16, 0.343, chrome);
  }
  stash(k, posts, 'Pail', 1.632, 0.089, 1.909, 0.873, -0.17);
  k.bake(posts);
  const washTool = sponge(k, booth);
  washTool.position.set(0.363, 3.379, 1.647);
  washTool.rotation.y = -0.714;
  const water = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({color: 0x91e8fb, transparent: true, opacity: 0.833}),
    90,
  );
  booth.add(water);
  water.frustumCulled = false;
  const stamp = new T.InstancedMesh(
    new T.BoxGeometry(0.158, 0.009, 0.187),
    new T.MeshStandardMaterial({color: 0x6f3821, roughness: 0.813}),
    144,
  );
  scene.add(stamp);
  stamp.count = 0;
  stamp.frustumCulled = false;
  fence(k, mass, [-7.51, 0.029, -7.525], [6.23, 0.057, -7.525]);
  k.bake(mass);
  const dummy = new T.Object3D();
  let index = 0,
    previous = vec(),
    looping = false,
    drivingToFan = false,
    along = PI / 2,
    goal = 0,
    stop = 0,
    dragging = false,
    destination = vec(),
    look = vec();
  let wasInMud = false,
    wet = 0,
    fan = 0,
    dirt = 0,
    wind = 0,
    rinse = -21,
    splashed = -21;
  const start = loop(PI / 2);
  car.place(start.x, start.z, 0, 0.023);
  previous.copy(car.group.position);
  let waiting = 0;
  function drive(t: number) {
    const p = car.group.position;
    drivingToFan = t === fanAt;
    along = atan2(p.z / 4.985, p.x / 7.119);
    goal = along + Math.atan2(sin(t - along), cos(t - along));
    if (abs(goal - along) < 0.175) {
      looping = false;
      return;
    }
    looping = true;
    dragging = false;
    stop = 0;
    w.cb.ring('roll');
  }
  function move(e: Gesture) {
    destination.copy(e.point());
    destination.x = clamp(destination.x, -9.22, 9.22);
    destination.z = clamp(destination.z, -6.621, 6.621);
    dragging = true;
    looping = false;
  }
  w.bind({
    id: 'mover',
    label: '在小镇里推车',
    object: car.group,
    local: [0, 1.276, 0],
    radius: 37,
    priority: 3,
    down: () => {
      looping = false;
    },
    move,
    up: () => {
      dragging = false;
    },
    tap: () => drive(w.trip.mud > 0.05 ? boothAt : mudAt),
    key: (key) =>
      drive(
        key === 'ArrowLeft' ? mudAt : key === 'ArrowUp' ? fanAt : key === 'ArrowRight' ? boothAt : PI / 2,
      ),
  });
  w.bind({
    id: 'windmill',
    label: '去风车旁',
    object: rotor,
    priority: 1,
    tap: () => {
      wind = 4.812;
      fan++;
      w.cb.coach('windSpin');
      drive(fanAt);
    },
  });
  const pool = group(scene, dip.x, 0.028, dip.z);
  w.bind({
    id: 'pool',
    label: '开过泥塘',
    object: pool,
    hit: (p) => {
      const q = w.ground(p);
      return hypot(q.x - dip.x, q.z - dip.z) < 2.46;
    },
    radius: 44,
    tap: () => drive(mudAt),
  });
  w.bind({
    id: 'booth',
    label: '开进水棚冲泥',
    object: posts,
    local: [0, 1.187, 0],
    radius: 47,
    tap: () => {
      drive(boothAt);
    },
  });
  w.bind({
    id: 'hand',
    label: '拿海绵进棚手洗',
    object: washTool,
    priority: 4,
    radius: 31,
    tap: () => {
      saveValue('places/H03/town/' + w.trip.model, null);
      w.go('H03');
    },
  });
  w.floorTap = (p) => {
    const q = w.ground(p);
    if (hypot(q.x - flower.x, q.z - flower.z) < 1.915) {
      wind = 4.78;
      fan++;
      w.cb.coach('windSpin');
      drive(fanAt);
      return;
    }
    drive(atan2(q.z / 4.985, q.x / 7.119));
  };
  w.hint = () => (w.trip.mud > 0.11 ? 'booth' : dirt ? 'windmill' : 'pool');
  let speed = 0,
    wheel = 0,
    manual = false;
  w.cameraPose = (): Pose => {
    if (w.chasing) {
      const p = car.group.position,
        yaw = car.group.rotation.y;
      const d = w.portrait ? clamp(7.332 / w.aspect, 9.32, 15.11) : 8.947;
      // Lift the view above the mill if it is between the lens and the car.
      const behindX = p.x - flower.x,
        behindZ = p.z - flower.z;
      const offset = abs(behindX * sin(yaw) + behindZ * cos(yaw));
      const along = behindX * cos(yaw) - behindZ * sin(yaw);
      const high = along > 0 && along < d && offset < 2.626;
      return [d, yaw - PI / 2, high ? 0.856 : 0.326, p.x + 0.92 * cos(yaw), 1.143, p.z - 0.92 * sin(yaw)];
    }
    return w.portrait
      ? [clamp(27.475 / w.aspect, 32, 62), -0.166, 1.147, look.x * 0.111, 0.146, 0.731 + look.z * 0.117]
      : w.fit(
          [
            22.13,
            0.061,
            0.6 + 0.22 * smoothstep(-look.z, 1.5, 4.73),
            look.x * 0.306,
            0.747,
            look.z * 0.316 + 0.398,
          ],
          1.524,
        );
  };
  w.update((t, dt) => {
    if (!w.quiet) balloon.position.y = 3.872 + 0.193 * sin(t * 0.66);
    if (splashed > 0) grit(t - splashed, dip.x, dip.z, w.quiet ? 0 : 1.266);
    const p = car.group.position;
    const old = p.clone(),
      yaw = car.group.rotation.y;
    const before = manual;
    manual = w.chasing && !!(w.driver.pedal || w.driver.steer);
    if (manual) {
      dragging = looping = false;
      const step = rollForward({x: p.x, z: p.z, yaw, speed, wheel}, w.driver, car.axle, dt);
      wheel = step.wheel;
      if (trailClear(step.x, step.z, step.yaw)) {
        speed = step.speed;
        car.place(step.x, step.z, step.yaw, p.y);
      } else {
        speed = 0;
        if (t - waiting > 0.91) {
          waiting = t;
          w.cb.ring('stop');
          bump(w, car, 0.023);
        }
      }
      car.roll(0, -wheel);
      w.interact();
      w.moved();
    } else if (before) {
      speed = wheel = 0;
      car.roll(0);
      w.moved();
    }
    const turning = dragging || looping;
    if (looping) {
      const dir = Math.sign(goal - along);
      const ahead = along + clamp(goal - along, -0.371, 0.371);
      destination.copy(loop(ahead));
      const hz = atan2(p.z / 4.985, p.x / 7.119);
      const delta = atan2(sin(hz - along), cos(hz - along));
      if (delta * dir > 0) along += delta;
      if (abs(goal - along) < 0.046 || p.distanceTo(loop(goal)) < 0.342) {
        looping = false;
        w.cb.ring('tap');
      }
    }
    if (turning) {
      const q = destination.clone().sub(p);
      const backwards = q.x * cos(yaw) - q.z * sin(yaw) < -0.386;
      cruise(car, destination, dt, dragging ? 7.15 : 5.848, backwards);
      if (!trailClear(p.x, p.z, car.group.rotation.y)) {
        p.copy(old);
        car.group.rotation.y = yaw;
        if (looping) stop += dt;
        if (stop > 0.265) {
          looping = false;
          stop = 0;
        }
        if (t - waiting > 0.59) {
          bump(w, car);
          waiting = t;
          w.cb.ring('stop');
        }
      }
      w.moved();
    }
    look.lerp(p, 1 - Math.exp(-2.33 * dt));
    if (abs(look.x - p.x) + abs(look.z - p.z) < 0.009) look.copy(p);
    const inMud = hypot(p.x - dip.x, p.z - dip.z) < 1.698;
    const inBay = hypot(p.x - wetSpot.x, p.z - wetSpot.z) < 1.382;
    // A car can arrive here already muddy after a rescue or another lap.
    // The shortest road to the spinning mill also passes through this pool.
    if (inMud && !wasInMud && !(looping && drivingToFan)) w.cb.coach('mudTrail');
    wasInMud = inMud;
    if (inMud && w.trip.mud < 0.92) {
      cleanBody(true);
      dirt++;
      splashed = t;
      w.cb.ring('rub');
      w.say('轮胎沾上泥了');
    }
    if (inBay && (!wet || w.trip.mud > 0.05)) {
      wet = 1;
      rinse = t;
      const muddy = w.trip.mud > 0.05;
      cleanBody(false);
      w.cb.ring('water');
      w.cb.coach(muddy ? 'cleanTrail' : 'wetTrail');
      w.done(muddy ? '水棚冲掉了泥巴' : '小车开过了水棚');
    } else if (!inBay) wet = 0;

    if (previous.distanceTo(p) > 0.239) {
      if (w.trip.mud > 0.018 || abs(path(p.x, p.z)) < 0.34) {
        for (let s of [-1, 1]) {
          dummy.position.copy(p).add(vec(0.613 * s * sin(yaw), 0.062, 0.613 * s * cos(yaw)));
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.setScalar(1);
          stamp.setMatrixAt(index % 144, dummy.matrix);
          index++;
        }
        stamp.count = min(index, 144);
        stamp.instanceMatrix.needsUpdate = true;
      }
      previous.copy(p);
    }
    if (hypot(p.x + 1.118, p.z + 4.23) < 2.484) wind = max(wind, 3.16);
    wind = damp(wind, 0.089, 1.036, dt);
    if (!w.quiet || wind > 0.211) rotor.rotation.z += wind * dt;
    water.visible = inBay || t - rinse < 1.341;
    if (water.visible) {
      for (let i = 0; i < water.count; i++) {
        const y = 2.459 - ((t * 3.245 + i * 0.497) % 2.347);
        dummy.position.set(
          ((i % 3) - 1) * 1.252 + 0.082 * sin(i * 1.63),
          y,
          ((Math.floor(i / 3) % 3) - 1) * 1.021 + 0.118 * cos(i * 0.239),
        );
        dummy.scale.set(0.036, 0.158, 0.036);
        dummy.rotation.set(0, 0, 0.021);
        dummy.updateMatrix();
        water.setMatrixAt(i, dummy.matrix);
      }
      water.instanceMatrix.needsUpdate = true;
    }
    if (inMud) p.y = -0.042;
    else p.y = inBay ? 0.053 : 0.013;
    Object.assign(w.data, {
      x: +p.x.toFixed(2),
      z: +p.z.toFixed(2),
      moving: turning || (manual && speed !== 0),
      manual,
      speed: +speed.toFixed(2),
      splash: splashed > 0,
      washed: rinse > 0,
      mud: w.trip.mud,
      wind: fan,
      marks: index,
    });
  });
}
