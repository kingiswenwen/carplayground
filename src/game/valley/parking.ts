import {parkingCue} from '../../domain/scene-voice';
import {clue, pairIndex} from '../../domain/experiments';
import {carry} from './journey';
import {markingYard, parkingCourt} from './depot';
import {emblems, patio, seal, signColors} from './buildings';
import {World, type Gesture, type Pose} from './world';
import {bump, coach, player, type Motor} from './motor';
import {group, PI, vec, cos, damp, max, min, abs, clamp, sin, ivory} from './kit';
import {laneX, parkingStop, road, sill, touching, touchesWall} from './parking-lot';
import {flag} from './friends';
import {clearMotion} from './routines';
import {turnOrder} from './turn-order';

export function parkView(w: World, approach = 0): Pose {
  if (w.portrait) return [clamp(23.39 / w.aspect, 27.4, 65.735), -0.007, 0.652, 0, 0.862, 1.69];
  return w.fit(
    [21.691 - approach * 1.623, 0.124 - 0.146 * approach, 0.523 - 0.093 * approach, 0, 1.42, 1.072],
    1.431,
    1.49,
  );
}
function tag(w: World, car: Motor, i: number) {
  const g = group(car.body, 0, car.roof / car.group.scale.x + 0.062, 0);
  const medallion = seal(w.k, g, 0, 0, 0, emblems[i], 0.573, signColors[i]);
  medallion.rotation.x = -PI * 0.5;
  medallion.rotation.y = -0.022;
  if (w.id === 'E01') {
    const banner = flag(w.k, car.body, -1.335, 0, car.roof / car.group.scale.x - 0.431, signColors[i]);
    banner.g.scale.setScalar(0.65);
  }
  return g;
}
export async function parking(w: World) {
  if (w.id === 'M02') return stencil(w);
  const {scene, k} = w;
  const night = w.id === 'L03',
    long = w.id === 'D02' || w.id === 'M03';
  const sizes = long ? [6.15, 4.773] : [5.248, 5.248];
  const cars = [
    long ? coach(k, scene, 0xe69a14, 0.795, true) : await player(w, 0.825),
    coach(k, scene, 0x198d88, 0.854),
  ];
  if (!long) carry(w, cars[0]);
  patio(w, (x, z) => max(abs(x) - 7.092, abs(z - 0.9) - 8.88));
  const {halls, beacon} = parkingCourt(w, long, night);
  const base = group(scene);
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1,
      cx = laneX(i);
    for (let j = 0; j < 6; j++)
      for (let side of [-1, 1]) {
        k.box(base, cx + 1.349 * side, 0.015, sill + 0.413 + j * 0.475, 0.081, 0.037, 0.272, ivory, 0.014);
      }
    if (w.id === 'E01') flag(k, base, cx + 1.572 * s, sill + 0.647, 0, signColors[i]);
    for (let q = 0; !long && q < 9; q++) {
      const a = q * 0.563 + 0.26;
      k.box(base, s * (5.353 + 0.113 * sin(q)), 0.094, -a, 0.584, 0.272, 0.512, k.rock(0xffddbc), 0.088);
      k.ball(base, s * 5.401, 0.331, -a, 0.424, 0.377, 0.351, 0x558630, false);
      for (let j = 0; j < 4; j++)
        k.ball(
          base,
          s * (5.401 + 0.14 * cos(j * 1.571)),
          0.62 + 0.065 * sin(q),
          -a + 0.135 * sin(j * 1.57),
          0.125,
          0.065,
          0.104,
          i ? 0xff995e : 0xa691cf,
          false,
        );
      k.ball(base, s * 5.401, 0.675 + 0.065 * sin(q), -a, 0.091, 0.077, 0.092, 0xffc431, false);
    }
  }
  k.bake(base);
  // Long buses must always use the longer garage. The equally sized bays
  // exchange their cars' badges on replay, so memorising the direction fails.
  // In the challenge alternate the order every round and the layout every
  // other round. Alternating both together would always pick the same car.
  const layout = w.challenge ? Math.floor(w.round / 2) : w.round;
  const destination = (i: number) => pairIndex(i, long ? 0 : layout);
  const state = cars.map((car, i) => {
    const home = destination(i);
    const paths = [0, 1].map((j) => road(i, j, parkingStop(car.axle, car.radius, sizes[j])));
    const lane = Math.round(w.read('lane' + i, home, 0, 1)),
      path = paths[lane],
      p = w.read('p' + i, 0, 0, lane === home ? path.length : path.entry - 0.08);
    const pos = path.at(p);
    car.place(pos.x, pos.z, pos.yaw, 0.036);
    const plate = tag(w, car, home);
    return {
      car,
      lane,
      paths,
      plate,
      home,
      p,
      goal: p,
      seek: -1,
      vel: 0,
      brake: 0,
      blocked: false,
      // An interrupted challenge can be a fraction of a step away from
      // parking. Keep that last car movable until it actually reached the stop.
      docked: home === lane && (w.challenge ? p === path.length : p >= path.length - 0.017),
    };
  });
  const door: number[] = [0, 1].map((i) => (state[destination(i)].docked ? 1 : 0));
  const first = w.id === 'M01' || w.id === 'D02' ? 1 : 0;
  const turns = turnOrder(w, [destination(first), destination(1 - first)], (i) => state[i].docked);
  const feedback = () => {
    const next = turns.next();
    w.clues(...turns.order.map((i) =>
      clue(state[i].home === 0 ? 'star' : 'leaf', state[i].docked, w.challenge && next === i),
    ));
    if (w.challenge && next >= 0) {
      const name = long ? ['长巴士', '短车'] : ['星星车', '叶子车'];
      w.cb.mission((next === turns.order[0] ? '先送' : '再送') + name[state[next].home] + '入库');
    }
  };
  feedback();
  const progressCue = () => w.challenge && w.id === 'E01' && turns.next() >= 0
    ? state[turns.next()].home === 0 ? 'wordStar' : 'wordLeaf'
    : parkingCue(state.filter((s) => s.docked).length, night, long, w.id === 'E01');
  w.cb.coach(progressCue());
  let chosen = -1,
    garage = -1,
    dragging = -1,
    approach = 0,
    pointer = vec(),
    lastSelected = -1;
  const locked = () => state.findIndex((s) => s.goal !== s.p && s.p > 0);
  const live = (i: number) => state[i];
  const route = (i: number, j: number, auto = true) => {
    const s = state[i];
    chosen = i;
    garage = -1;
    if (s.p > 0.01 && s.lane !== j) {
      s.seek = j;
      s.goal = 0;
    } else {
      s.seek = -1;
      s.lane = j;
      const path = s.paths[j];
      if (auto) s.goal = s.home === j ? path.length : path.entry - 0.458;
    }
    s.blocked = false;
    if (auto) w.cb.ring('roll');
    w.moved();
  };
  const park = (i: number) => {
    const s = live(i);
    s.docked = true;
    s.brake = w.time;
    chosen = -1;
    garage = -1;
    lastSelected = i;
    bump(w, s.car, 0.021);
    w.cb.ring('snap');
    feedback();
    w.remember(long ? (i === 0 ? 'longFirst' : 'shortFirst') : s.home === 0 ? 'starFirst' : 'leafFirst');
    w.cb.coach(progressCue());
    w.say('前轮抵到挡轮块了');
    if (state.every((s) => s.docked)) w.done(night ? '两座车棚都亮起了灯' : '两辆车都已入库');
  };
  const back = (i: number) => {
    const s = live(i);
    s.seek = -1;
    s.goal = 0;
    s.docked = false;
    feedback();
    chosen = i;
    garage = -1;
    w.cb.coach('backOut');
    w.say('小车正沿原路倒出来');
    w.cb.ring('roll');
    w.moved();
  };
  const pickCar = (i: number) => {
    if (!turns.accept(i)) return;
    const s = live(i);
    if (s.docked || (s.p > 0.01 && s.goal === s.p && s.lane !== s.home && garage < 0)) {
      back(i);
      return;
    }
    if (garage >= 0) {
      route(i, garage);
      return;
    }
    if (chosen === i) {
      bump(w, s.car);
      w.cb.coach(long ? 'longBay' : 'garage');
      return;
    }
    chosen = i;
    garage = -1;
    s.goal = s.p;
    s.vel = 0;
    w.cb.coach(w.id === 'E01' ? (s.home === 0 ? 'wordStar' : 'wordLeaf') : long ? 'longBay' : 'matchDoor');
    w.say('看车顶的图案，再点车库');
    w.cb.ring('tap');
  };
  const pickDoor = (i: number) => {
    if (chosen < 0 && !turns.accept(destination(i))) return;
    if (live(destination(i)).docked) {
      if (w.challenge) return;
      back(destination(i));
      return;
    }
    if (chosen >= 0) {
      route(chosen, i);
      return;
    }
    if (garage === i) {
      garage = -1;
      w.cb.ring('tap');
      return;
    }
    garage = i;
    if (w.id === 'E01') w.cb.coach(i === 0 ? 'wordStar' : 'wordLeaf');
    chosen = -1;
    w.cb.ring('tap');
  };
  const start = (i: number, e: Gesture) => {
    if (!turns.ready(i)) return;
    dragging = i;
    const s = live(i);
    s.goal = s.p;
    s.vel = 0;
    s.seek = -1;
    pointer.copy(e.point());
  };
  const move = (i: number, e: Gesture) => {
    if (dragging !== i || !turns.ready(i)) return;
    const s = live(i),
      q = e.point(),
      delta = q.clone().sub(pointer);
    chosen = i;
    garage = -1;
    if (s.docked && delta.z > 0.02) {
      s.docked = false;
      w.cb.coach('backOut');
      feedback();
    }
    let choice = s.lane;
    if (s.p < 0.384) {
      const pt = w.ground(e.p, 0.316);
      if (abs(pt.x) > 0.43) choice = pt.x > 0 ? 1 : 0;
      else choice = s.home;
    }
    if (choice !== s.lane && s.p < 0.22) {
      s.lane = choice;
      s.p = 0;
    }
    const path = s.paths[s.lane],
      way = s.lane === s.home ? path.length : path.entry - 0.458;
    let dist = 1e4,
      best = s.p;
    // Track the nearest point on the driving curve, then steer along it. The
    // finger cannot move the mesh sideways through the other car or the jamb.
    for (let idx = 0; idx <= 55; idx++) {
      const v = (idx / 55) * way,
        n = path.at(v);
      const d = (n.x - q.x) ** 2 + (n.z - q.z) ** 2;
      if (d < dist) {
        dist = d;
        best = v;
      }
    }
    s.goal = best;
    pointer.copy(q);
    s.blocked = false;
    w.moved();
  };
  const release = (i: number, e: Gesture, cancel: boolean) => {
    if (dragging !== i) {
      if (e.drag && !cancel) w.cb.ring('stop');
      return;
    }
    dragging = -1;
    if (!turns.ready(i)) return;
    const s = live(i);
    if (cancel) {
      s.vel = 0;
      s.goal = s.p;
      return;
    }
    if (!e.drag) return;
    const p = e.point();
    const bay = p.x < 0 ? 0 : 1;
    if (p.z < 1.761 && abs(p.x - laneX(bay)) < 2.58) {
      route(i, bay);
      return;
    }
    if (p.z > 4.41) {
      back(i);
      return;
    }
    s.goal = s.p;
    s.vel = 0;
  };
  for (let i = 0; i < 2; i++) {
    const s = state[i],
      name = i === 0 ? '星星' : '叶子';
    w.bind({
      object: s.car.group,
      id: 'vehicle' + i,
      label: '驾驶' + (s.home === 0 ? '星星' : '叶子') + (long && i === 0 ? '巴士' : '车'),
      local: [0, 1.13, 0],
      priority: 2,
      down: (e) => start(i, e),
      move: (e) => move(i, e),
      up: (e, c) => release(i, e, c),
      tap: () => pickCar(i),
      key: (key) => {
        if (!turns.accept(i)) return;
        if (key === 'ArrowDown') back(i);
        else if (key === 'ArrowRight') route(i, 1);
        else if (key === 'ArrowLeft') route(i, 0);
        else pickCar(i);
      },
    });
    w.bind({
      object: halls[i].g,
      id: 'bay' + i,
      label: name + '车棚',
      local: [0, 1.536, 0.212],
      radius: 43,
      tap: () => pickDoor(i),
    });
  }
  w.captureState = () => ({lane0: state[0].lane, lane1: state[1].lane, p0: state[0].p, p1: state[1].p});
  w.cameraPose = () => {
    const entering = state.every((s) => s.docked);
    if (entering && w.portrait) return [max(18.13, 16.11 / w.aspect), -0.116, 0.327, 0, 1.524, -0.748];
    if (entering) return w.fit([15.448, 0.119, 0.347, 0, 1.787, -0.588], 1.426);
    return parkView(w, approach);
  };
  w.floorTap = (p) => {
    const v = w.ground(p);
    if (v.z < 2.11) pickDoor(v.x < 0 ? 0 : 1);
    else if (chosen >= 0 && state[chosen].p > 0.1) back(chosen);
  };
  w.hint = () => {
    const n = turns.next();
    if (n < 0 || locked() !== -1) return;
    return chosen >= 0
      ? 'bay' + destination(chosen)
      : garage >= 0
        ? 'vehicle' + destination(garage)
        : 'vehicle' + n;
  };
  w.update((t, dt) => {
    const previous = approach;
    approach = damp(approach, locked() >= 0 ? 0.92 : 0, 3.21, dt);
    if (abs(approach - previous) > 0.0003) w.invalidate();
    for (let i = 0; i < 2; i++) {
      const s = state[i],
        other = state[1 - i];
      const path = s.paths[s.lane];
      const resident = state[destination(i)];
      const incoming = resident.lane === i && resident.p > resident.paths[i].entry - 3;
      const should = resident.docked || incoming || garage === i;
      const before = door[i];
      door[i] = clearMotion(door[i], resident.docked || incoming ? 1 : should ? 0.34 : 0, dt * 1.826);
      if (door[i] !== before) w.invalidate(true);
      halls[i].poseDoor(door[i]);
      halls[i].lights(should);
      beacon[i](should, resident.docked);
      const bob = w.quiet ? 0 : 0.076 * (1 + sin(t * 5.3));
      s.plate.position.y = s.car.roof / s.car.group.scale.x + 0.072 + (chosen === i ? bob : 0);
      halls[i].emblem.position.y = 4.052 + (garage === i ? bob : 0);
      if (!s.docked && s.goal !== s.p) {
        const diff = s.goal - s.p,
          moving = dragging === i,
          rate = moving ? max(7, abs(diff) * 9) : 5.412;
        s.vel = damp(s.vel, clamp(diff * (moving ? 21 : 5.614), -rate, rate), moving ? 68 : 13, dt);
        let next = s.p + clamp(s.vel * dt, min(0, diff), max(0, diff));
        if (abs(diff) < 0.019) next = s.goal;
        if (next > path.entry - 0.286 && door[s.lane] < 0.983 && next > s.p)
          next = max(s.p, path.entry - 0.286);
        let blocked = false;
        for (let a = 0; a < abs(next - s.p) + 0.049; a += 0.052) {
          const q = path.at(s.p + Math.sign(next - s.p) * min(a + 0.052, abs(next - s.p)));
          const car = {...q, width: s.car.width, length: s.car.length};
          const p = other.car.group.position;
          if (
            touchesWall(car) ||
            touching(car, {
              x: p.x,
              z: p.z,
              yaw: other.car.group.rotation.y,
              width: other.car.width,
              length: other.car.length,
            })
          ) {
            blocked = true;
            break;
          }
        }
        if (blocked) {
          if (!s.blocked) {
            s.blocked = true;
            w.cb.coach('carStuck');
            w.say('先让前面的车挪开');
            w.cb.ring('stop');
          }
          s.vel = 0;
          if (!moving && other.goal === other.p) {
            s.goal = s.p;
            chosen = i;
          }
        } else {
          s.blocked = false;
          s.p = next;
          const point = path.at(s.p);
          s.car.place(point.x, point.z, point.yaw, 0.036);
          if (s.p === s.goal) {
            s.vel = 0;
            if (s.p === 0 && s.seek !== -1) route(i, s.seek);
            else if (s.p === path.length && s.lane === s.home) park(i);
            else if (s.lane !== s.home && s.p >= path.entry - 0.48 && !moving) {
              bump(w, s.car);
              w.cb.coach('wrongBay');
              w.say('车棚的图案不一样');
              w.cb.ring('stop');
              chosen = i;
            }
          }
        }
        w.moved();
      } else s.car.roll(0);
      s.car.light(night || s.docked, t - s.brake < 0.861 || s.vel < -0.01 || s.blocked);
    }
    Object.assign(w.data, {
      matches: state.map((s) => s.home),
      parked: state.map((s) => s.docked),
      selected: chosen,
      bay: garage,
      last: lastSelected,
      path: state.map((s) => s.lane),
      coords: state.map(({car}) =>
        [car.group.position.x, car.group.position.z, car.group.rotation.y].map(
          (v) => Math.round(v * 100) / 100,
        ),
      ),
      progress: state.map((s) => Math.round((100 * s.p) / s.paths[s.lane].length)),
      doors: door.map((q) => Math.round(q * 100)),
    });
  });
}

function stencil(w: World) {
  const {k, scene} = w;
  patio(w);
  markingYard(w);
  const finished = Array.from({length: 3}, (_, i) => w.state['pad' + i] === true);
  const turns = turnOrder(w, [1, 2, 0], (i) => finished[i]);
  const symbols = ['star', 'leaf', 'sun'] as const;
  function showSpaces() {
    const count = finished.filter(Boolean).length;
    const next = turns.next();
    w.clues(...turns.order.map((i) =>
      clue(w.challenge ? symbols[i] : 'car', finished[i], w.challenge && i === next),
    ));
    if (w.challenge && next >= 0) w.cb.mission('画' + ['左边的星星', '中间的叶子', '右边的太阳'][next] + '车位');
    w.cb.coach((['spaces', 'oneSpace', 'twoSpaces', 'did-spaces'] as const)[count]);
  }
  showSpaces();
  const stages: number[] = finished.map((v) => (v ? 1 : 0));
  const wet = Array.from(finished);
  const deck = group(scene);
  const rollers = stages.map((_, i) => {
    const x = (i - 1) * 4.226,
      p = group(deck, x, 0, -1.649);
    k.box(p, 0, 0.033, 0, 3.746, 0.061, 5.36, k.finish(0x577080, 0.774, 0.021), 0.03);
    const stripe = group(p, 0, 0, -2.309);
    for (const s of [-1, 1]) k.box(stripe, 1.413 * s, 0.085, 2.316, 0.151, 0.042, 4.625, ivory, 0.018);
    k.box(stripe, 0, 0.087, 0.064, 2.825, 0.045, 0.135, ivory, 0.018);
    const roll = group(p, 0, 0.361, -2.309);
    k.cyl(roll, 0, 0, 0, 0.31, 3.236, ivory, 0, 0, PI / 2);
    for (const s of [-1, 1]) k.cyl(roll, s * 1.646, 0, 0, 0.203, 0.121, signColors[i], 0, 0, PI / 2);
    k.pipe(
      roll,
      [
        [-1.71, 0, 0],
        [-1.76, 0.37, 0.46],
        [0, 0.458, 0.527],
        [0, 0.445, 1.06],
      ],
      0.054,
      k.finish(0xcfc9b3, 0.33, 0.636),
    );
    k.cyl(roll, 0, 0.45, 1.19, 0.155, 0.764, signColors[i], PI / 2);
    for (const side of [-1, 1]) {
      k.cyl(roll, side * 1.515, 0, 0, 0.319, 0.11, signColors[i], 0, 0, PI / 2);
      k.cyl(roll, side * 1.731, 0, 0, 0.116, 0.158, 0x30435a, 0, 0, PI / 2);
    }
    for (let tooth = 0; tooth < 5; tooth++)
      k.ring(roll, 0, 0.45, 0.924 + tooth * 0.119, 0.155, 0.019, 0x123549);
    const auto = coach(k, scene, signColors[i], 0.747);
    const mark = seal(k, p, 0, 0.092, 0, emblems[i], 0.543, signColors[i]);
    mark.rotation.x = -PI / 2;
    const move = (e: Gesture) => {
      if (!turns.ready(i)) return;
      stages[i] = clamp((e.point(0.41).z + 3.958) / 4.613, 0, 1);
      if (stages[i] > 0.917) wet[i] = true;
      w.moved();
    };
    w.bind({
      id: 'roller' + i,
      label: '在第' + (i + 1) + '个车位滚上白线',
      object: roll,
      local: [0, 0.174, 0.34],
      priority: 2,
      enabled: () => !wet[i],
      move,
      tap: () => {
        if (!turns.accept(i)) return;
        wet[i] = true;
        w.cb.ring('roll');
      },
    });
    w.bind({
      id: 'space' + i,
      label: '画好第' + (i + 1) + '个车位',
      object: p,
      local: [0, 0.273, 0.212],
      enabled: () => !wet[i],
      tap: () => {
        if (turns.accept(i)) wet[i] = true;
      },
    });
    w.bind({
      id: 'paintcar' + i,
      label: '把小车开到车位',
      object: auto.group,
      local: [0, 1, 0],
      tap: () => {
        if (!turns.accept(i)) return;
        if (!wet[i]) wet[i] = true;
        else if (finished[i]) {
          finished[i] = false;
          wet[i] = false;
          stages[i] = 0;
          showSpaces();
        }
      },
    });
    auto.place(x, finished[i] ? -1.69 : 4.069, PI / 2, 0.085);
    return {roll, stripe, auto, x};
  });
  w.hint = () => {
    const n = w.challenge ? turns.next() : wet.indexOf(false);
    return n < 0 || wet[n] ? undefined : 'roller' + n;
  };
  w.cameraPose = () =>
    w.portrait
      ? [21.45 / w.aspect, 0.012, 1.145, 0, 0.096, 0.08]
      : w.fit([20.783, 0.162, 0.679, 0, 0.791, 0.195], 1.37);
  w.captureState = () => ({pad0: finished[0], pad1: finished[1], pad2: finished[2]});
  w.update((_, dt) => {
    rollers.forEach(({roll, stripe, auto, x}, i) => {
      if (wet[i] && stages[i] < 1) {
        stages[i] = min(1, stages[i] + dt * 1.244);
        w.moved();
      }
      const f = stages[i];
      stripe.scale.z = max(0.003, f);
      roll.position.z = -2.309 + 4.613 * f;
      roll.visible = f < 1;
      roll.children[0].rotation.x = f * 15;
      const q = auto.group.position.z;
      const z = clearMotion(q, f === 1 ? -1.69 : 4.069, dt * 5.11);
      if (q !== z) {
        w.moved();
        auto.place(x, z, PI / 2, 0.086);
      }
      if (z === -1.69 && !finished[i]) {
        finished[i] = true;
        w.remember(i === 1 ? 'middleSpace' : 'sideSpace');
        showSpaces();
        w.cb.ring('snap');
        if (finished.every(Boolean)) w.done('画好了三个车位，小车入库了');
      }
    });
    w.data.parked = finished;
  });
}
