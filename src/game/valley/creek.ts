import {lines} from '../../domain/discovery';
import {clue} from '../../domain/experiments';
import {carry} from './journey';

import {riverQuay} from './riverside';
import {drawbridge} from './drawbridge';
import {riverBank} from './water';
import {friend} from './friends';
import {player, bump, type Motor} from './motor';
import {clearMotion} from './routines';
import {World, shortAngle, type Gesture, type Pose} from './world';
import {vec, PI, cos, sin, abs, max, min, lerp, clamp, atan2, damp, ease} from './kit';
import {CLEAR, MAX_ANGLE, safeHeight, safeBoat, safeCar, occupied, floating} from './traffic';

export function shoreCamera(w: World, car: number, close: number, planks = false): Pose {
  const port = w.portrait;
  if (port)
    return [
      clamp(((planks ? 21.4 : 24.4) * 0.536) / w.aspect, planks ? 23.25 : 23.8, 34.4),
      planks ? -1.445 : -1.503,
      planks ? 1.074 : 1.27,
      (planks ? -0.85 : -0.29) + car * 0.06,
      0.233,
      planks ? 0.756 : 0.148,
    ];
  const blend = clamp((1.27 - w.aspect) / 0.39, 0, 1);
  const p: Pose = [
    15.33 - close * 1.281,
    0.154 + 0.017 * car,
    0.305 + blend * 0.36 + 0.08 * Number(planks) - 0.106 * close,
    car * (0.078 + 0.213 * close),
    0.494,
    0.505,
  ];
  return w.fit(p, 1.576, 1.835);
}

export function motorAlongBridge(w: World, car: Motor, x: number) {
  const a = vec(-5.693, 0, 0),
    b = vec(5.693, 0, 0);
  const rail = (p: {x: number; y: number}) => lerp(a.x, b.x, w.axis(p, a, b));
  const step = {x, target: x, auto: false, held: false, v: 0, offset: 0};
  let follow = 0;
  const hold = (e: Gesture) => {
    step.auto = false;
    step.v = 0;
    step.held = true;
    step.offset = step.x - rail(e.first);
  };
  const move = (e: Gesture) => {
    step.target = clamp(rail(e.p) + step.offset, a.x, b.x);
    step.auto = true;
  };
  const lift = (e: Gesture, cancel: boolean) => {
    step.held = false;
    if (!cancel && !e.drag) return false;
    step.auto = false;
    step.target = step.x;
    step.v = 0;
    if (cancel) return false;
    // A quick swipe can end before even one animation frame has run.
    // Measure it along the projected road, including after rotating the view.
    const start = w.worldToScreen(a), end = w.worldToScreen(b);
    const dx = end.x - start.x, dy = end.y - start.y;
    const forward = (e.p.x - e.first.x) * dx + (e.p.y - e.first.y) * dy;
    return forward > 5 * Math.hypot(dx, dy);
  };
  const push = (target: number) => {
    step.target = clamp(target, a.x, b.x);
    step.auto = true;
    step.v = 0;
  };
  const tick = (dt: number, limited: (x: number) => number) => {
    const prev = step.x;
    if (step.auto) {
      const space = limited(step.target) - step.x;
      const speed = step.held ? max(6.4, abs(space) * 19) : 5.18;
      step.v = damp(step.v, clamp(space * (step.held ? 23 : 5.24), -speed, speed), step.held ? 54 : 11, dt);
      const inc = clamp(step.v * dt, min(0, space), max(0, space));
      step.x += inc;
      if (abs(space) < 0.024) {
        step.x = limited(step.target);
        if (!step.held) {
          step.auto = false;
          step.v = 0;
        }
      }
      w.moved();
    }
    const dx = step.x - prev;
    const h = 0.003 + 0.015 * clamp((3.74 - abs(step.x)) * 1.2, 0, 1);
    car.place(step.x, 0, 0, h);
    car.body.position.y = abs(dx) > 0.002 && !w.quiet ? sin(step.x * 12) * 0.008 : 0;
    follow = damp(follow, abs(step.v) > 0.29 && !step.held ? 1 : 0, 3.7, dt);
    car.light(false, !step.held && abs(step.v) < 0.61);
    return follow;
  };
  return {a, b, step, hold, lift, move, push, tick};
}
export function bridgeGuest(w: World, car: Motor, initial: boolean) {
  const {k, scene} = w;
  const actor = friend(k, scene, 'bear', w.id === 'H02' ? 'engineer' : 'hiker'),
    shade = k.ao(scene, 5.68, 0.034, -0.82, 1.6, 1.27, 0.61);
  shade.visible = w.id !== 'T03';
  let ride = initial && w.state.delivered !== true,
    near = false,
    gettingOn = 0,
    done = w.state.delivered === true;
  const start = vec(5.64, 0.02, 0.012),
    end = vec(-5.31, 0.057, 1.522),
    point = vec();
  const seat = () => car.body.localToWorld(vec(-1.315, 1.088, 0.005));
  const mount = () => {
    if (gettingOn || ride || !near) return false;
    gettingOn = w.time || 0.01;
    w.cb.ring('tap');
    w.moved();
    return true;
  };
  const tick = (t: number, x: number, dt: number) => {
    near = x > 5.17;
    const h = seat();
    if (ride && !done && x < -5.271) {
      gettingOn = t;
      done = true;
      // A pause or navigation can save the trip during the dismount animation.
      if (!w.story) w.trip.guest = false;
      w.cb.coach('bearHome');
      w.say('小熊到家了');
      w.cb.ring('snap');
    }
    const m = gettingOn ? clamp((t - gettingOn) / 0.641, 0, 1) : 0;
    if (gettingOn) {
      if (!done) point.lerpVectors(start, h, ease(m));
      else point.lerpVectors(h, end, ease(m));
      point.y += Math.sin(m * PI) * (w.quiet ? 0.08 : 1.16);
      if (m >= 1) {
        ride = !done;
        if (!w.story) w.trip.guest = ride;
        gettingOn = 0;
        w.moved();
        if (ride) {
          w.cb.coach('bearRide');
          w.say('小熊已经上车，可以回家了');
        }
      }
      w.invalidate(true);
    } else if (ride) point.copy(h);
    else if (done) point.copy(end);
    else {
      const destination = clamp((x - 1.1) / 1.76, 0, 1);
      const pos = lerp(0.012, 1.674, destination);
      start.z = damp(start.z, pos, 12, dt);
      start.x = lerp(5.67, 4.951, destination);
      start.y = lerp(0.012, 0.079, destination);
      point.copy(start);
    }
    shade.visible = !ride && !gettingOn;
    shade.position.set(point.x, 0.052, point.z);
    actor.root.position.copy(point);
    const s = ride ? 0.61 : done ? 0.987 : 1;
    const size = gettingOn ? lerp(s, done ? 0.987 : 0.61, ease(m)) : s;
    actor.root.scale.setScalar(size);
    actor.root.rotation.y = ride ? 0.4 : done ? 0.81 : -0.616;
    actor.animate(t, (!ride && near) || (!ride && w.idle > 2), !!gettingOn, w.quiet);
  };
  return {
    tick,
    mount,
    actor,
    get riding() {
      return ride;
    },
    get boarding() {
      return !!gettingOn;
    },
    get delivered() {
      return done;
    },
    get near() {
      return near;
    },
  };
}
export async function creek(w: World) {
  const {k, scene} = w;
  riverBank(w);
  const bridge = drawbridge(k, scene);
  const signal = riverQuay(w);
  const car = await player(w, 0.917);
  const {arms, tug, wheel} = bridge;
  carry(w, car);
  let boatPass = w.read('passes', 0, 0, 100);
  const boatFirst = () => w.challenge && boatPass < 1;
  const guard = {
    car: boatFirst() ? -5.583 : w.read('x', -5.583, -5.69, 5.69),
    reach: max(car.length * 0.5, car.reach),
    boat: w.read('boat', -3.468, -3.5, 3.5),
    degree: w.read('angle', 0, 0, MAX_ANGLE),
  };
  if (occupied(guard.car, guard.reach) && floating(guard.boat)) guard.boat = -3.246;
  guard.degree = safeHeight(guard, guard.degree);
  const driver = motorAlongBridge(w, car, guard.car);
  const guest = bridgeGuest(w, car, !!w.story && w.state.bear === true);
  let target = guard.degree,
    direction = w.state.incoming === false ? -1 : 1;
  let docked = guard.boat * direction >= 3.483;
  let cam = 0,
    shake = 0,
    pressed = false,
    base = 0,
    dx = 0,
    lastAngle = 0,
    arc = 0,
    vertical = false;
  let answered = w.state.arrived === true;
  w.cameraPose = () => {
    const p = shoreCamera(w, guard.car, cam);
    if (w.portrait) p[2] = 1.156 + 0.195 * clamp(guard.degree / 62, 0, 1);
    return p;
  };
  w.captureState = () => ({
    angle: guard.degree,
    boat: guard.boat,
    x: guard.car,
    bear: guest.riding && !guest.delivered,
    delivered: guest.delivered,
    incoming: direction > 0,
    passes: boatPass,
    arrived: answered,
  });
  const greenLight = () => !boatFirst() && guard.degree < 0.001 && !floating(guard.boat);
  const status = () => {
    w.clues(clue('boat', boatPass > 0, boatFirst()), clue('car', answered, w.challenge && !answered && !boatFirst()));
    if (!w.challenge) return;
    w.cb.mission(
      floating(guard.boat) ? '等船尾离开桥下'
        : boatFirst() ? '转红轮，开桥让船先走'
          : greenLight() ? '绿灯亮了，推车过桥' : '再转红轮，把桥放平',
    );
  };
  status();
  if (guest.delivered) w.cb.coach('bearHome');
  else if (guest.riding) w.cb.coach('bearRide');
  else if (floating(guard.boat)) w.cb.coach('boatWait');
  else if (boatFirst()) w.cb.coach('creek');
  else if (guard.degree > 0) w.cb.coach('lowerBridge');
  else if (guard.car > 5.17) w.cb.coach('carClear');
  else if (boatPass) w.cb.coach('bridgeReady');
  const motorBlocked = () => occupied(guard.car, guard.reach);
  const block = (msg: string) => {
    w.cb.coach(motorBlocked() ? 'carOnBridge' : floating(guard.boat) ? 'boatWait' : boatFirst() ? 'creek' : 'lowerBridge');
    w.say(msg);
    w.cb.ring('stop');
    shake = w.time;
    bump(w, car, 0.029);
  };
  const adjust = (want: number) => {
    const safe = safeHeight(guard, want);
    if (abs(safe - want) > 2 && w.time - shake > 0.22)
      block(motorBlocked() ? '等车轮离开桥面再开桥' : '等船尾过去再合上桥');
    if (safe >= CLEAR && docked && guard.degree < CLEAR) {
      docked = false;
      direction *= -1;
    }
    target = safe;
    w.moved();
  };
  const flip = () => {
    w.say('');
    if (motorBlocked()) {
      block('先把小车推到岸上');
      return;
    }
    if (floating(guard.boat)) {
      block('船还在桥下');
      return;
    }
    adjust(guard.degree >= CLEAR || (boatPass > 0 && guard.degree > 11) ? 0 : MAX_ANGLE);
    w.cb.ring('crank');
  };
  const angle = (p: Gesture['p']) => {
    const c = w.screen(wheel);
    return atan2(p.y - c.y, p.x - c.x);
  };
  function down(e: Gesture, lift = false) {
    pressed = true;
    vertical = lift;
    base = guard.degree;
    lastAngle = angle(e.first);
    arc = 0;
    dx = 0;
  }
  function turn(e: Gesture) {
    if (!arc) w.say('');
    const a = angle(e.p);
    arc += shortAngle(a - lastAngle);
    lastAngle = a;
    const dy = e.first.y - e.p.y;
    dx = e.p.x - e.first.x;
    const rise = w.portrait ? (e.first.x - e.p.x) * 0.58 + dy * 0.62 : dy;
    const pull = vertical ? rise : abs(arc) > 0.36 ? arc * 45 : dy + dx * 0.37;
    const f = clamp(pull / (vertical ? min(165, w.height * 0.226) : 112), -1, 1);
    const request = base + 72 * (base < 8 ? abs(f) : base > 64 ? -abs(f) : f);
    adjust(clamp(request, 0, MAX_ANGLE));
    guard.degree = target;
  }
  function up(e: Gesture, cancel: boolean) {
    pressed = false;
    if (cancel) return;
    if (e.drag) {
      if (target > 64) target = MAX_ANGLE;
      if (target < 7) target = 0;
      w.cb.ring('crank');
    }
  }
  const key = (key: string) =>
    adjust(
      key === 'Home'
        ? 0
        : key === 'End'
          ? MAX_ANGLE
          : clamp(guard.degree + (['ArrowUp', 'ArrowRight'].includes(key) ? 12 : -12), 0, MAX_ANGLE),
    );
  w.bind({
    id: 'wheel',
    label: '转动红轮，开桥或合桥',
    object: wheel,
    radius: 46,
    priority: 4,
    down: (e) => down(e),
    move: turn,
    up,
    tap: flip,
    key,
  });
  arms.forEach((o, i) =>
    w.bind({
      id: 'leaf' + i,
      label: i ? '抬放右桥面' : '抬放左桥面',
      object: o,
      local: [(i ? -1 : 1) * 1.536, -0.02, 0],
      down: (e) => down(e, true),
      move: turn,
      up,
      tap: flip,
      key,
    }),
  );
  w.bind({
    id: 'boat',
    label: '让船通过',
    object: tug,
    local: [0, 0.84, 0],
    radius: 31,
    priority: 3,
    tap: () => {
      if (motorBlocked()) {
        block('车还在桥上');
        return;
      }
      if (docked) {
        docked = false;
        direction *= -1;
      }
      adjust(MAX_ANGLE);
      w.cb.ring('boat');
    },
  });
  let waitingForDeck: number | undefined;
  const drive = (destination?: number) => {
    waitingForDeck = undefined;
    if (guest.boarding) return;
    if (w.challenge && !greenLight()) {
      block(floating(guard.boat) ? '船还在桥下' : boatFirst() ? '先让小船过去' : '先把桥放平');
      return;
    }
    const x = guard.car;
    if (w.story && guest.near && !guest.riding && !guest.delivered && destination === undefined) {
      guest.mount();
      return;
    }
    const end = destination ?? (w.story && (x > 5.17 || guest.riding) ? -5.691 : 5.691);
    if (guard.degree > 0 && abs(safeCar(guard, end) - end) > 0.03) {
      const limit = safeCar(guard, end);
      if (abs(limit - x) > 0.03) driver.push(limit);
      if (floating(guard.boat)) {
        block('船还在桥下');
        return;
      }
      if (w.gentle || target === 0) {
        adjust(0);
        waitingForDeck = end;
      } else block('先把桥放平');
    } else driver.push(end);
    w.cb.ring('roll');
  };
  w.bind({
    id: 'car',
    label: w.story ? '推车过桥或接小熊回家' : '向前推小车',
    object: car.group,
    priority: 2,
    local: [0, 1, 0],
    down: (e) => {
      waitingForDeck = undefined;
      driver.hold(e);
    },
    move: (e) => {
      if (!w.challenge || greenLight()) driver.move(e);
    },
    up: (e, cancel) => {
      if (driver.lift(e, cancel) && !answered) drive(5.69);
    },
    tap: () => drive(),
    key: (key) => drive(['ArrowRight', 'ArrowUp'].includes(key) ? 5.69 : -5.69),
  });
  w.bind({
    id: 'bear',
    label: w.story ? '邀请小熊上车' : '开到对岸小熊旁边',
    object: guest.actor.root,
    local: [0, 1.1, 0],
    priority: 3,
    enabled: () => !guest.delivered && !guest.riding,
    tap: () => {
      if (!w.story || !guest.mount()) drive(5.69);
    },
  });
  w.floorTap = (p) => {
    const v = w.ground(p);
    if (abs(v.z) < 2.7 && abs(v.x) > 2.86) return drive(v.x > 0 ? 5.69 : -5.69);
    if (motorBlocked()) block('车还在桥上，先推车靠岸');
    else if (floating(guard.boat)) block('船还在桥下，等船尾过去');
    else if (guard.degree > 0) block('桥还翘着，点红轮放平');
    else if (!boatPass && !answered) {
      w.say(lines.wheelMiss);
      w.cb.ring('stop');
    }
  };
  w.hint = () =>
    w.story && guest.near && !guest.riding && !guest.delivered
      ? 'bear'
      : guest.riding || motorBlocked()
        ? 'car'
        : floating(guard.boat)
          ? undefined
          : guard.degree > 0 || (!boatPass && !answered)
            ? 'wheel'
            : 'car';
  w.update((t, dt) => {
    const old = guard.degree;
    target = safeHeight(guard, target);
    guard.degree = clearMotion(guard.degree, target, dt * (w.quiet ? 270 : 137));
    if (old !== guard.degree) w.moved();
    if (guard.degree >= CLEAR && old < CLEAR) w.cb.ring('boat');
    const wiggle = shake > 0 && t - shake < 0.28 ? sin((t - shake) * 46) * 0.054 : 0;
    // Both posts face drivers. A high bridge admits the boat, never a car.
    const green = greenLight();
    // Dragging the wheel writes the angle between frames, so comparing
    // the angles within this tick misses a drag all the way down to zero.
    if (green !== w.data.green) {
      w.cb.bridgeReady(green);
      if (green && w.data.green === false) {
        w.cb.ring('snap');
        w.cb.coach(guest.riding ? 'bearRide' : 'bridgeReady');
      } else if (!green && w.data.green === true) w.cb.coach('creek');
    }
    if (target > 0) waitingForDeck = undefined;
    if (green && waitingForDeck !== undefined) {
      driver.push(waitingForDeck);
      waitingForDeck = undefined;
    }
    signal(guard.degree, t, green);
    const rad = (guard.degree * PI) / 180;
    arms[0].rotation.z = rad;
    arms[1].rotation.z = -rad;
    wheel.rotation.z =
      -rad * 3.75 +
      wiggle +
      (!w.quiet && w.idle > 4 && !pressed && abs(guard.degree) < 0.001 && !motorBlocked()
        ? 0.048 * sin(7 * t)
        : 0);
    if (!docked) {
      const incoming = guard.boat * direction;
      const velocity = guard.degree >= CLEAR || incoming > 2.781 ? 2.63 : 0.45;
      const dest = safeBoat(guard, guard.boat + dt * direction * velocity);
      if (dest !== guard.boat) {
        guard.boat = dest;
        w.moved();
        if (incoming < 2.77 && guard.boat * direction >= 2.77) {
          boatPass++;
          w.cb.ring('boat');
          status();
          w.cb.coach('boatClear');
          w.say('船过去了，桥可以放下了');
        }
        if (guard.boat * direction >= 3.49) {
          docked = true;
          guard.boat = direction * 3.5;
          w.moved();
        }
      }
    }
    if (floating(guard.boat) && !w.data.passing) w.cb.coach('boatWait');
    if (w.challenge && (green !== w.data.green || floating(guard.boat) !== w.data.passing)) status();
    tug.position.z = guard.boat;
    tug.position.x = 0.046 * sin(t * 0.959);
    tug.position.y = -1.073 + (w.quiet ? 0 : 0.022 * cos(2.36 * t));
    tug.rotation.y = direction > 0 ? 0 : PI;
    if (docked) tug.rotation.y += 0.112 * sin(t * 0.58);
    tug.rotation.z = w.quiet ? 0 : 0.019 * sin(1.627 * t);
    cam = driver.tick(dt, (x) => safeCar(guard, x));
    guard.car = driver.step.x;
    guest.tick(t, guard.car, dt);
    if (!answered && guest.near && !boatFirst()) {
      answered = true;
      status();
      w.cb.coach(!w.story || guest.delivered ? 'overBridge' : guest.riding ? 'bearRide' : 'carClear');
      w.done(w.challenge ? '小船先走，小车也顺利过桥了' : '小车通过了开合桥');
    }
    Object.assign(w.data, {
      green,
      angle: Math.round(guard.degree),
      vessel: Math.round(guard.boat * 100) / 100,
      passing: floating(guard.boat),
      x: Math.round(guard.car * 100) / 100,
      passes: boatPass,
      aboard: guest.riding,
      returned: guest.delivered,
    });
  });
}
