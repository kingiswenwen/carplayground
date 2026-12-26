import {clue} from '../../domain/experiments';
import {recoveryScene} from './trackside';
import * as T from 'three';
import {World, type Gesture, type Pose} from './world';
import {group, PI, cos, sin, vec, abs, clamp, lerp, damp, max, min, ivory, smoothstep} from './kit';
import {player, pickup, type Motor, bump} from './motor';
import {cable, hook, mudPool} from './rope';
import {makeDirt, type DirtState} from './stains';
import {friend} from './friends';
import {Garden, fence, landscape, treeLine} from './meadow';
import {cottage} from './buildings';
import {clearMotion} from './routines';
import {saveValue} from './trip';
function crane(w: World, car: Motor) {
  const k = w.k,
    {box, cyl, ring, finish, pipe} = k;
  const rig = group(car.body),
    turquoise = finish(0x167977),
    black = finish(0x323434),
    chrome = finish(0xadbcc1, 0.26, 0.716),
    honey = finish(0xe79327, 0.31, 0.33);
  box(rig, -1.296, 1.231, 0, 1.117, 0.137, 1.342, black);
  const beam = group(rig, -1.742, 1.935, 0);
  box(beam, 0, 0, 0, 1.785, 0.242, 0.294, turquoise, 0.048, 0, 0, -0.857);
  const tip = vec(-2.348, 2.624, 0);
  pipe(
    rig,
    [
      [-1.808, 1.313, 0],
      [-1.652, 1.716, 0],
      [-1.545, 1.926, 0],
    ],
    0.068,
    chrome,
  );
  for (const z of [-1, 1]) {
    cyl(rig, -2.298, 2.566, z * 0.19, 0.22, 0.084, turquoise, PI / 2);
    cyl(rig, -2.298, 2.566, z * 0.238, 0.11, 0.064, chrome, PI / 2);
    box(rig, -1.263, 1.549, z * 0.484, 0.303, 0.534, 0.133, turquoise, 0.054);
    cyl(rig, -1.267, 1.676, z * 0.581, 0.142, 0.179, chrome, PI / 2);
    box(rig, -1.261, 1.238, z * 0.751, 1.14, 0.144, 0.185, turquoise);
    box(rig, -1.372, 0.661, z * 0.837, 0.989, 0.124, 0.092, ivory);
  }
  const drum = group(car.body, -1.263, 1.682, 0);
  for (let j = -5; j <= 5; j++) ring(drum, 0, 0, j * 0.07, 0.222, 0.041, honey);
  for (let j of [-1, 1]) cyl(drum, 0, 0, j * 0.396, 0.354, 0.078, turquoise, PI / 2);
  pipe(
    rig,
    [
      [-1.243, 1.827, 0],
      [-1.787, 2.282, 0],
      [-2.257, 2.687, 0],
      [-2.456, 2.549, 0],
    ],
    0.041,
    honey,
  );
  box(rig, -0.108, 2.31, 0, 0.336, 0.092, 1.128, black);
  const beacon = k.keep(new T.MeshStandardMaterial({color: 0xff8f0c, emissive: 0xff810a}));
  for (const z of [-1, 1]) cyl(rig, -0.108, 2.468, 0.322 * z, 0.148, 0.231, beacon, 0, 0, 0, 0.111);
  k.bake(rig);
  k.bake(drum);
  const flash = k.halo(car.body, -0.108, 2.562, -0.306, 0.941, 0xff9d23, 0.644);
  return {
    tick: (t: number, amount: number, on: boolean) => {
      drum.rotation.z = -amount * 13;
      const a = on && !w.quiet ? Math.max(0, sin(t * 5.76)) : 0.044;
      beacon.emissiveIntensity = 0.18 + a * 1.238;
      flash.visible = a > 0.15;
    },
    anchor: () => rig.localToWorld(tip.clone().add(vec(-0.09, -0.05, 0))),
  };
}
export async function tow(w: World) {
  const {k, scene} = w;
  const progress = recoveryScene(w);
  const garden = new Garden(k, scene),
    walk = (x: number, z: number) => abs(z) - 2.423 - 0.38 * sin(x * 0.34);
  landscape(k, scene, walk);
  treeLine(garden);
  for (let i = 0; i < 27; i++) {
    const x = k.random() * 27 - 13,
      z = -4.035 - k.random() * 7.1;
    if (abs(x + 4.625) > 2.442) garden.pine(x, -0.016, z, 2.5 + k.random() * 5.86, i > 9);
    garden.bush(x, 0.01, -3.936 - k.random() * 0.612, 0.395 + 0.439 * k.random());
  }
  garden.oak(-8.781, 0, -3.346, 6.98);
  garden.oak(9.13, 0, -4.193, 7.385);
  garden.sow(
    walk,
    () => 0,
    (x, z) => !(x > 1.011 && x < 7.23 && abs(z) < 2.6),
    12,
    7.16,
  );
  garden.finish();
  const rails = group(scene);
  fence(k, rails, [-2.73, 0.02, -3.22], [9, 0.02, -3.22]);
  k.bake(rails);
  const home = cottage(k, scene, -6.12, -7.8, w.id === 'D03');
  home.scale.setScalar(1.313);
  mudPool(k, scene, 3.943, 0.067, 5.618, 4.13);
  const truck = pickup(k, scene, 0x138b90, 0.899, true);
  const car = await player(w, 0.88);
  const marks = makeDirt(
    k,
    car,
    Array.from({length: 12}, () => 0 as DirtState),
  );
  const dog = friend(k, scene, 'bear', 'engineer');
  dog.root.position.set(6.97, 0.06, -2.012);
  dog.root.rotation.y = -0.735;
  k.ao(scene, 6.97, 0.045, -2.012, 1.64, 1.26);
  const boom = crane(w, truck);
  const {link, pin} = hook(k, scene),
    line = cable(k, scene, 0.046, 0xe5a037);
  const hitch = group(car.group, (-car.length / car.group.scale.x) * 0.502 - 0.113, 0.529, 0.0);
  k.box(hitch, 0.124, 0.018, 0, 0.361, 0.131, 0.181, k.finish(0xa3a69a, 0.3, 0.593));
  k.ring(hitch, -0.115, 0.02, 0, 0.209, 0.061, k.finish(0xffaf32, 0.287, 0.52));
  const spot = k.halo(hitch, -0.12, -0.008, 0, 0.798, 0xffc74a, 0.553);
  const cleanX = -0.831,
    stuckX = 3.791,
    firstX = -3.689;
  let attached = w.state.connected === true,
    amount = attached ? w.read('amount', 0, 0, 1) : 0,
    goal = amount;
  let lead = w.read('lead', firstX, -4.19, -2.41),
    to = lead;
  let caught = false,
    grabProgress = 0,
    pressed = 0,
    grip = vec(),
    recoil = 0,
    help = false;
  let free = amount >= 0.999;
  let angle = 0;
  const place = () => {
    const rescued = clamp((amount - 0.163) / 0.837, 0, 1);
    const q = lerp(stuckX, cleanX, rescued);
    const sx = lerp(lead, -5.719, rescued);
    truck.place(sx, -0.214, PI, 0.005);
    const sink = 0.176 * smoothstep(q, 0.531, 2.889);
    car.place(q, 0.127, 0, -sink + 0.015);
    car.body.rotation.z = sink * 0.412;
    car.contact.visible = sink < 0.12;
    car.light(false, !attached);
    truck.light(false, attached && abs(goal - amount) < 0.02);
    marks.sync();
    return rescued;
  };
  place();
  const ringPosition = () => hitch.localToWorld(vec(-0.13, 0, 0));
  const hookAt = () => boom.anchor().add(vec(0.193, -1.469, 0.121));
  link.position.copy(attached ? ringPosition() : hookAt());
  const showRope = () => w.clues(clue('link', attached), clue('arrow', amount >= 0.163), clue('car', free));
  showRope();
  if (free) w.cb.coach(w.story ? 'ropeFree' : 'towWash');
  else if (attached) w.cb.coach(amount >= 0.163 ? 'ropeTight' : amount > 0 ? 'ropeSlack' : 'readyRope');
  const couple = () => {
    if (attached) return;
    attached = true;
    glide = 1;
    link.rotation.z = 0.982;
    showRope();
    w.cb.coach('readyRope');
    w.say('挂钩扣住了，拖车可以往前拉');
    w.cb.ring('snap');
    w.moved();
  };
  let glide = 0;
  function moveHook(e: Gesture) {
    const a = ringPosition(),
      ray = w.cast(e.p).ray;
    const t = (a.z - ray.origin.z) / ray.direction.z;
    const v = abs(ray.direction.z) > 0.31 && t > 0 ? ray.at(t, vec()) : e.point(0.654);
    const xy = w.worldToScreen(a);
    const dist = Math.hypot(e.p.x - xy.x, e.p.y - xy.y);
    caught = dist < (w.gentle ? 61 : 43) || a.distanceTo(v) < 0.56;
    if (w.portrait) v.copy(e.point(0.66));
    link.position.set(clamp(v.x, -3.4, 5), clamp(v.y, 0.342, 2.916), clamp(v.z, -1.751, 1.847));
    link.rotation.z = -0.313;
    w.moved();
  }
  w.bind({
    id: 'hook',
    label: '把红钩送到牵引环',
    object: link,
    local: [0, 0.077, 0],
    priority: 5,
    radius: 32,
    enabled: () => !attached,
    down: () => {
      caught = false;
      pressed = 1;
    },
    move: moveHook,
    up: (e, c) => {
      pressed = 0;
      if (e.drag && caught && !c) couple();
      else if (e.drag) {
        recoil = w.time;
        w.cb.ring('stop');
      }
    },
    tap: () => {
      help = true;
      w.cb.coach('mudHook');
      w.say('把红钩扣到车尾的圆环上');
      w.cb.ring('tap');
    },
  });
  w.bind({
    id: 'loop',
    label: '扣住车尾牵引环',
    object: hitch,
    local: [-0.13, 0, 0],
    priority: 4,
    radius: 33,
    enabled: () => !attached,
    tap: couple,
  });
  const pull = () => {
    if (free) {
      if (!w.story) w.go('H03');
      return;
    }
    if (!attached) {
      if (help) couple();
      else {
        help = true;
        w.cb.coach('wrongHook');
        bump(w, car);
      }
      return;
    }
    w.remember('firstTug');
    goal = min(1, goal + 0.365);
    w.cb.ring('crank');
    w.moved();
  };
  let queuedPull = amount;
  const down = (e: Gesture) => {
    queuedPull = goal;
    pressed = 2;
    grip = e.point(0.417);
    grabProgress = attached ? amount : lead;
    goal = amount;
    to = lead;
  };
  const move = (e: Gesture) => {
    const dx = grip.x - e.point(0.417).x;
    if (attached && !free)
      goal = clamp(grabProgress + max(0, dx) / (w.portrait ? 4.375 : 4.63), grabProgress, 1);
    if (!attached) {
      lead = to = clamp(grabProgress - dx, -4.19, -2.41);
    }
    w.moved();
  };
  const up = (e: Gesture, cancel: boolean) => {
    pressed = 0;
    if (cancel) {
      if (attached) amount = goal = grabProgress;
      else to = lead = grabProgress;
    }
    if (attached && !cancel) {
      // A tap adds another notch to the unfinished pull. A quick drag can
      // also end before a rendered frame, so apply its last sampled position.
      if (e.drag) {
        w.remember(goal > 0.995 ? 'dragged' : 'firstTug');
        amount = goal;
        if (amount > 0.163 && amount < 0.999) w.cb.coach('keepPulling');
        w.say('松手后可以接着拉');
      } else goal = Math.max(queuedPull, amount);
      w.moved();
    }
  };
  w.bind({
    id: 'recovery',
    label: '往干地拉动救援车',
    object: truck.group,
    local: [0, 1, 0],
    priority: 1,
    down,
    move,
    up,
    tap: () => {
      if (!attached) {
        w.cb.coach('noHook');
        to = lead < -3.28 ? -2.673 : firstX;
        w.cb.ring('roll');
        return;
      }
      pull();
    },
  });
  w.bind({
    id: 'stuck',
    label: '帮助泥坑里的车，脱困后去洗车',
    object: car.group,
    local: [0, 0.951, 0],
    priority: 1,
    down,
    move,
    up,
    tap: pull,
  });
  const sign = group(scene, 1.94, 0.033, 2.861);
  k.cyl(sign, 0, 0.495, 0, 0.466, 0.949, k.finish(0x139795, 0.225, 0.158), 0, 0, 0, 0.65);
  k.ring(sign, 0, 0.961, 0, 0.66, 0.058, k.finish(0xd7f2e1, 0.19, 0.424), PI / 2);
  k.ring(sign, 0, 0.051, 0, 0.47, 0.049, k.finish(0x104c54), PI / 2);
  k.ring(sign, 0, 0.91, 0, 0.652, 0.034, k.finish(0xbcccd6, 0.23, 0.77), 0.63);
  k.box(sign, 0.066, 1.196, 0, 0.823, 0.538, 0.617, 0xffb72e, 0.173, 0.069, 0, -0.369);
  for (let j = 0; j < 9; j++)
    k.ball(
      sign,
      0.467 * sin(j * 2.404),
      1.002 + 0.224 * cos(j * 3),
      0.371 * cos(j * 2.404),
      0.156,
      0.163,
      0.155,
      ivory,
    );
  k.ao(sign, 0, 0.034, 0, 2.64, 1.95);
  k.bake(sign);
  sign.visible = free && !w.story;
  w.bind({
    id: 'toWash',
    label: '带着泥迹去手洗',
    object: sign,
    local: [0, 0.903, 0],
    enabled: () => free,
    priority: 3,
    tap: () => w.go('H03'),
  });
  w.captureState = () => ({amount, connected: attached, lead});
  w.hint = () => (free ? (w.story ? undefined : 'toWash') : attached ? 'recovery' : help ? 'loop' : 'hook');
  w.cameraPose = (): Pose =>
    w.portrait
      ? [clamp(12.49 / w.aspect, 19.21, 31.191), -1.32, 1.027, -0.397, 0.394, -0.07]
      : w.fit(
          [
            15.514 + angle * 0.311,
            -0.201 + 0.437 * angle,
            0.287 + 0.132 * angle,
            -0.235 - 1.106 * angle,
            1.105,
            0.014,
          ],
          1.438,
        );
  let wasTight = amount >= 0.163;
  w.update((t, dt) => {
    const previous = amount,
      old = lead;
    if (!attached) lead = clearMotion(lead, to, dt * 1.35);
    if (attached && amount < goal)
      amount = clearMotion(amount, goal, dt * (pressed === 2 ? max(2.72, 12 * abs(goal - amount)) : 0.294));
    if (pressed === 2 && amount > goal && !free) amount = goal;
    if (old !== lead || previous !== amount) w.moved();
    if (attached && amount > 0 && amount < 0.163 && previous === 0) w.cb.coach('ropeSlack');
    if (wasTight !== amount >= 0.163) {
      wasTight = !wasTight;
      showRope();
      w.cb.coach(wasTight ? 'ropeTight' : 'ropeSlack');
    }
    const q = place();
    progress(t, car.group.position.x, amount, attached);
    if (attached) link.rotation.z = 0.982;
    if (free) {
      sign.position.set(w.portrait ? 0.762 : 1.865, 0.067, w.portrait ? 2.396 : 2.877);
      sign.rotation.y = w.portrait ? -1.1 : 0.027;
    }
    angle = damp(angle, q, 2.8, dt);
    if (amount >= 0.999 && !free) {
      free = true;
      sign.visible = !w.story;
      w.trip.mud = 1;
      saveValue('places/H03/town/' + w.trip.model, null);
      showRope();
      w.cb.coach('ropeFree');
      w.done('小车从泥坑里出来了');
      w.cb.ring('snap');
      bump(w, car);
    }
    if (pressed !== 1) {
      const rest = attached ? ringPosition().add(vec(-0.19, 0.15, 0.05)) : hookAt();
      const a = 1 - Math.exp(-dt * (glide > 0 ? 14 : 21));
      const distance = link.position.distanceTo(rest);
      if (distance > 0.002) {
        link.position.lerp(rest, a);
        w.invalidate(true);
      }
      if (!attached) {
        link.rotation.z =
          -0.012 +
          (!w.quiet ? sin(t * 2.49) * 0.114 : 0) +
          (t - recoil < 0.41 ? 0.156 * sin((t - recoil) * 21) : 0);
      }
      pin.rotation.z = attached ? 0.665 : 0.992;
      glide = max(0, glide - dt * 5);
    }
    const a = boom.anchor(),
      b = link.localToWorld(vec(0, 0.695, 0));
    line.hang(
      a,
      b,
      attached ? (1 - smoothstep(amount, 0, 0.163)) * 0.719 + 0.615 * smoothstep(amount, 0.958, 1) : 0.177,
    );
    dog.animate(t, free, false, w.quiet);
    boom.tick(t, amount, !free);
    spot.visible = !attached && (help || caught || w.idle > 3.62);
    Object.assign(w.data, {
      connected: attached,
      progress: Math.round(amount * 1000) / 1000,
      tight: amount >= 0.163 && !free,
      truck: Math.round(truck.group.position.x * 100) / 100,
      car: Math.round(car.group.position.x * 100) / 100,
      out: free,
    });
  });
}
