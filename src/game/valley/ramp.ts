import {clue} from '../../domain/experiments';
import {lines} from '../../domain/discovery';
import {rampCue} from '../../domain/scene-voice';
import {track as racingGround} from './trackside';
import {carry} from './journey';
import * as T from 'three';
import {World, type Gesture, type Pose} from './world';
import {
  group,
  PI,
  sin,
  cos,
  vec,
  TAU,
  clamp,
  max,
  min,
  abs,
  ease,
  damp,
  ivory,
  gold,
  lagoon,
  scarlet,
} from './kit';
import {jumpDistance} from '../playroom/shelf';
import {flag, badge} from './friends';
import {player} from './motor';
import {patio, cottage} from './buildings';
import {cable} from './rope';

// 'landing' retains the old save format: it is where the flag is planted
// AFTER coasting. Impact and velocity depend only on launch, not on the road.
export type Jump = {pull: number; sand: boolean; landing: number; impact: number; air: number; coast: number};
export function makeJump(pull: number, sand: boolean): Jump {
  const force = Math.round(clamp(pull, 0, 125));
  const air = 0.771 + (0.141 * force) / 125;
  const distance = jumpDistance(force, false) * 0.0201;
  const impact = -1.78 + distance * 0.63;
  const landing = -1.78 + jumpDistance(force, sand) * 0.0201;
  const speed = (distance * 0.63) / air;
  // Constant deceleration down to zero at the measured stopping point.
  return {pull: force, sand, landing, impact, air, coast: (2 * (landing - impact)) / speed};
}
export function rollAfterImpact(jump: Jump, elapsed: number) {
  const f = clamp(elapsed / jump.coast, 0, 1);
  return jump.impact + (jump.landing - jump.impact) * f * (2 - f);
}
type FlagRange = [number, number];
function flagRange(a: Jump, b: Jump): FlagRange {
  return [Math.min(a.landing, b.landing), Math.max(a.landing, b.landing)];
}
const between = (x: number, [low, high]: FlagRange) => x > low && x < high;
// Some flag pairs fall outside all three preset strengths. Compute a reachable
// tap assist from the actual surface physics, including quantised distances.
export function middlePull(range: FlagRange, sand: boolean) {
  const middle = (range[0] + range[1]) / 2;
  let pull: number | undefined,
    distance = Infinity;
  for (let force = 0; force <= 125; force++) {
    const {landing} = makeJump(force, sand);
    const error = Math.abs(landing - middle);
    if (between(landing, range) && error < distance) {
      pull = force;
      distance = error;
    }
  }
  return pull;
}
const rampY = (x: number) => 0.12 + 1.212 * clamp((x + 5.038) / 3.655, 0, 1) ** 2;
export async function ramp(w: World) {
  const {scene, k} = w,
    {box, cyl, finish, timber, put} = k;
  const car = await player(w, 0.742);
  carry(w, car);
  patio(w, (x, z) => max(abs(z) - 2.839, abs(x) - 10.358), true);
  const show = racingGround(w);
  const hill = group(scene),
    board = group(hill),
    track = group(scene);
  if (w.id === 'S01') cottage(k, scene, 7.283, -7.527).rotation.y = -0.477;
  const steel = finish(0x808b85, 0.287, 0.478),
    edge = finish(0xffba2c, 0.337, 0.21),
    rib = finish(0x2b6a57);
  box(hill, -5.011, 0.039, 0, 6.037, 0.15, 2.837, rib);
  for (const z of [-1, 1]) {
    const shape = new T.Shape().moveTo(-5.042, 0.04);
    for (let i = 0; i <= 25; i++) {
      const q = -5.04 + i * 0.1464;
      shape.lineTo(q, rampY(q));
    }
    shape.lineTo(-1.38, 0.04).closePath();
    put(
      hill,
      new T.ExtrudeGeometry(shape, {bevelSize: 0.022, bevelThickness: 0.019, bevelSegments: 2, depth: 0.129}),
      timber(),
      0,
      0,
      z * 1.276 - 0.069,
    );
    for (let i = 0; i < 5; i++)
      cyl(hill, -3.411 + i * 0.438, 0.224 + 0.142 * i, z * 1.371, 0.048, 0.024, steel, PI / 2);
  }
  for (let i = 0; i < 19; i++) {
    const x = -5.035 + 0.1919 * (i + 0.5);
    const ang = Math.atan2(rampY(x + 0.096) - rampY(x - 0.096), 0.192);
    box(
      board,
      x,
      rampY(x) - 0.064,
      0,
      0.192 / cos(ang),
      0.121,
      2.43,
      i % 3 ? timber() : timber(0xd79964),
      0.014,
      0,
      0,
      ang,
      1,
    );
    for (let side of [-1, 1])
      box(
        board,
        x,
        rampY(x) + 0.048,
        side * 1.278,
        0.202 / cos(ang),
        0.163,
        0.154,
        edge,
        0.015,
        0,
        0,
        ang,
        1,
      );
  }
  const startX = -4.825;
  box(hill, -8.052, 0.581, 0, 0.326, 1.119, 2.499, rib, 0.136);
  const ringPad = box(scene, -6.293, 0.574, 0, 0.231, 0.87, 1.977, finish(scarlet), 0.091);
  const springs = [-0.5, 0.5].map(() => cable(k, scene, 0.037, 0xffb629));
  const earth = k.keep(
    new T.MeshStandardMaterial({
      color: 0xc7955f,
      roughness: 0.93,
      map: k.grit,
      bumpMap: k.grit,
      bumpScale: 0.044,
    }),
  );
  const road = finish(0x567c78, 0.713, 0.067);
  const platform = box(track, 3.652, 0.042, 0, 10.023, 0.169, 2.854, road, 0.072);
  for (const j of [-1, 1]) {
    for (let i = 0; i < 19; i++)
      box(track, -1.12 + i * 0.512, 0.136, 1.227 * j, 0.257, 0.021, 0.058, ivory, 0.008);
  }
  const tokens = [false, true].map((sand, i) => {
    const g = group(scene, 1.02 + i * 2.67, 0.21, 3.088);
    box(g, 0, 0.033, 0, 2.248, 0.183, 1.532, timber());
    box(g, 0, 0.14, 0, 2.111, 0.122, 1.396, sand ? earth : road);
    if (!sand) for (let j = 0; j < 3; j++) box(g, j * 0.597 - 0.628, 0.206, 0, 0.394, 0.034, 0.073, ivory);
    else
      for (let j = 0; j < 34; j++)
        k.ball(
          g,
          (k.random() - 0.5) * 1.781,
          0.221,
          (k.random() - 0.5) * 1.211,
          0.058 + 0.045 * k.random(),
          0.079,
          0.083,
          0xe4bb78,
          false,
        );
    k.bake(g);
    return g;
  });
  const pads = group(scene);
  for (let j = 0; j < 2; j++) {
    const x = 1.02 + j * 2.67;
    cyl(pads, x, 0.082, 3.088, 1.256, 0.171, 0x174258, 0, 0, 0, 1.274, 42);
    k.ring(pads, x, 0.171, 3.088, 1.188, 0.049, 0xffc545, PI / 2);
    k.ao(pads, x, 0.018, 3.088, 3.287, 2.931, 0.681);
  }
  k.bake(pads);
  const marker = [flag(k, scene, 0, -1.873, 0, scarlet), flag(k, scene, 0, -2.537, 0, lagoon)];
  marker.forEach(({g}, i) => badge(k, g, 0.22, 1.651, 0.048, i ? 'leaf' : 'star', ivory, 0.239));
  k.bake(hill);
  const prev = Array.isArray(w.state.history)
    ? w.state.history
        .filter(
          (s) => s && typeof s.pull === 'number' && Number.isFinite(s.pull) && typeof s.sand === 'boolean',
        )
        .slice(-2)
        .map((s) => makeJump(s.pull, s.sand))
    : [];
  let history: Jump[] = prev;
  const extra = flag(k, scene, 0, -1.43, 0, gold).g;
  extra.scale.setScalar(0.74);
  extra.visible = false;
  const compareRoads = w.id === 'P01';
  let targetRange: FlagRange | undefined;
  if (history.length === 2) {
    const [a, b] = history;
    const matched = rampCue(compareRoads, a, b) === (compareRoads ? 'sand' : 'far');
    if ((w.finished && a.sand === b.sand) || (w.challenge && matched)) targetRange = flagRange(a, b);
  }
  const flags = () => {
    const pair = [clue('flag', !!history[0]), clue('flag', w.challenge ? !!targetRange : !!history[1])];
    if (w.challenge) pair.push(clue('flag', w.fact === 'betweenAgain', !!targetRange && w.fact !== 'betweenAgain'));
    w.clues(...pair);
  };
  w.cb.trials([...history]);
  flags();
  let sand = typeof w.state.sand === 'boolean' ? w.state.sand : w.id === 'P01',
    pull = 0,
    begun = -10,
    busy = false;
  let grip = 0,
    flight = makeJump(0, false),
    landed = false,
    touchdown = -5,
    last = 0;
  let springX = -40;
  let assist: number | undefined;
  let misses = w.read('misses', 0, 0, 2);
  const mission = (attempt?: Jump) => {
    if (!w.challenge) return;
    const lastTrial = history.at(-1);
    if (targetRange) {
      assist = middlePull(targetRange, sand);
      if (assist === undefined) w.cb.mission(sand ? '换成硬路，再跳到两旗之间' : '换成沙地，再跳到两旗之间');
      else if (!attempt) w.cb.mission(misses >= 2 ? '点小车，试试中间的力气' : '调一调力气，跳到两旗之间');
      else if (between(attempt.landing, targetRange)) w.cb.mission('正好停在两旗之间');
      else {
        misses++;
        if (misses >= 2) w.cb.mission('点小车，试试中间的力气');
        else w.cb.mission(attempt.landing <= targetRange[0] ? '再用力一点，试试两旗之间' : '轻一点，试试两旗之间');
      }
    } else if (!lastTrial) {
      w.cb.mission(compareRoads ? '先跳一次，记住力气' : '先跳一次，插下第一面旗');
    } else if (compareRoads) {
      w.cb.mission(lastTrial.sand === sand ? '换个路面，保持力气不变' : '点小车，用刚才的力气跳');
    } else {
      w.cb.mission(lastTrial.sand === sand ? '路面不变，换个力气再跳' : '换回刚才的路面，再调力气');
    }
  };
  function surface(s: boolean) {
    if (busy) return;
    const lastTrial = history.at(-1);
    if (lastTrial) {
      if (targetRange) w.cb.coach(w.fact === 'betweenAgain' ? 'between' : 'trackLater');
      else if (w.challenge && !compareRoads) w.cb.coach('again');
      else if (s !== lastTrial.sand) w.cb.coach('selectForce');
      else if (history.length === 1) w.cb.coach(w.id === 'P01' ? 'swap' : 'again');
      else w.cb.coach(rampCue(w.id === 'P01', history[0], lastTrial));
    }
    sand = s;
    mission();
    platform.material = sand ? earth : road;
    w.cb.ring('wood');
    w.moved();
  }
  surface(sand);
  for (let i = 0; i < 2; i++) {
    const tile = tokens[i],
      initial = tile.position.clone();
    w.bind({
      id: i ? 'sand' : 'asphalt',
      label: i ? '换成沙地' : '换成硬路',
      object: tile,
      priority: 2,
      local: [0, 0.12, 0],
      move: (e) => {
        if (!busy) {
          const q = e.point(0.45);
          tile.position.set(clamp(q.x, -1, 6), 0.671, clamp(q.z, -2.659, 3.517));
          w.invalidate(true);
        }
      },
      up: (e, c) => {
        tile.position.copy(initial);
        if (!c && e.drag && abs(e.point().z) < 2.476) surface(!!i);
      },
      tap: () => surface(!!i),
    });
  }
  const launch = (distance: number) => {
    if (busy) return;
    extra.visible = false;
    flight = makeJump(distance, sand);
    Object.assign(w.data, {trialPull: flight.pull});
    pull = distance;
    begun = w.time;
    busy = true;
    landed = false;
    w.cb.ring('spring');
    w.moved();
  };
  const delta = (e: Gesture) => {
    const a = w.worldToScreen(vec(-4, 0, 0)),
      b = w.worldToScreen(vec(3, 0, 0));
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const dx = ((e.p.x - e.first.x) * (b.x - a.x) + (e.p.y - e.first.y) * (b.y - a.y)) / max(length, 1);
    return clamp((abs(dx) / max(56, length * 0.291)) * 125, 0, 125);
  };
  function grab(e: Gesture) {
    if (!busy) {
      grip = delta(e);
      pull = 0;
    }
  }
  function stretch(e: Gesture) {
    if (!busy) {
      pull = delta(e) + grip;
      w.moved();
    }
  }
  function release(e: Gesture, c: boolean) {
    if (busy) return;
    if (c) {
      pull = 0;
      w.moved();
    } else if (e.drag) launch(pull);
  }
  const pop = () => {
    if (w.challenge && targetRange) {
      if (assist === undefined) surface(!sand);
      else launch(assist);
      return;
    }
    const last = history.at(-1);
    // A tap after switching surfaces reproduces the previous spring compression.
    launch(last && last.sand !== sand ? last.pull : last?.pull === 87 ? 44 : 87);
  };
  for (const [id, obj, local] of [
    ['car', car.group, [0, 1.027, 0]],
    ['spring', ringPad, [0, 0, 0]],
  ] as const) {
    w.bind({
      id,
      object: obj,
      label: id === 'car' ? '推车或压紧弹簧，松手起跳' : '压紧弹簧',
      local: [...local],
      enabled: () => !busy,
      down: grab,
      move: stretch,
      up: release,
      tap: pop,
      key: (key) => launch(key === 'ArrowLeft' || key === 'ArrowDown' ? 27 : 114),
    });
  }
  w.experiment = (force) => {
    if (!busy) {
      w.interact();
      launch(force);
    }
  };
  w.captureState = () => w.challenge ? {history, sand, misses} : {history, sand};
  w.hint = () => {
    if (busy || w.finished) return;
    const swap = sand ? 'asphalt' : 'sand';
    if (w.challenge && targetRange) return assist === undefined ? swap : 'car';
    const prior = history.at(-1);
    if (!prior) return 'car';
    if (!w.challenge && history.length === 2) return;
    if (compareRoads && prior.sand === sand) return swap;
    if (w.challenge && !compareRoads && prior.sand !== sand) return swap;
    return 'car';
  };
  w.cameraPose = (): Pose =>
    w.portrait
      ? [clamp(18.257 / w.aspect, 21.331, 46), -1.326, 1.017, 0, 0.701, 1.194]
      : w.fit(
          [
            18.546 - 0.625 * last,
            -0.137 + 0.103 * last,
            0.363 - 0.024 * last,
            -0.13 + last * 0.164,
            1.232 + last * 0.32,
            0.343,
          ],
          1.516,
        );
  const homePad = startX - car.length / 2 - 0.026;
  w.update((t, dt) => {
    const elapsed = t - begun;
    let x = startX - (pull / 125) * 1.307,
      y = 0.12,
      theta = 0,
      spring = homePad - (pull / 125) * 1.307;
    let lift = 0;
    if (busy) {
      const approach = 0.417,
        air = flight.air;
      if (elapsed < approach) {
        const q = clamp(elapsed / approach, 0, 1) ** 1.586;
        x += (-1.78 - x) * q;
        const rear = rampY(x - car.axle),
          front = rampY(x + car.axle);
        y = (rear + front) * 0.5;
        theta = Math.atan2(front - rear, 2 * car.axle);
        spring = min(homePad, x - car.length / 2 - 0.026);
      } else if (elapsed < approach + air) {
        const f = (elapsed - approach) / air;
        x = -1.78 + (flight.impact + 1.78) * f;
        const rise = 1.204 + (1.075 * flight.pull) / 125;
        const initial = (rampY(-1.78 - car.axle) + rampY(-1.78 + car.axle)) * 0.5;
        lift = 4 * f * (1 - f) * rise;
        y = 0.138 + (initial - 0.138) * (1 - f) + lift;
        theta = (0.285 - 0.595 * f) * Math.sin((1.0 - f) * PI * 0.5);
        spring = homePad;
      } else if (elapsed < approach + air + flight.coast) {
        const rolling = elapsed - approach - air;
        x = rollAfterImpact(flight, rolling);
        y = 0.133 + max(0, sin(min(PI, rolling * 18))) * 0.086;
        spring = homePad;
      } else {
        x = flight.landing;
        y = 0.133;
        spring = homePad;
        if (!landed) {
          if (!targetRange) history = [...history.slice(-1), flight];
          else {
            extra.visible = true;
            extra.position.x = flight.landing;
          }
          w.cb.trials(history.map((trial) => ({...trial})));
          w.cb.ring('tap');
          landed = true;
          touchdown = t;
          const aiming = !!targetRange;
          let cue = targetRange
            ? between(flight.landing, targetRange)
              ? 'between'
              : 'beyond'
            : history.length < 2
              ? w.id === 'P01'
                ? 'swap'
                : 'again'
              : rampCue(w.id === 'P01', history[0], flight);

          if (w.challenge && (cue === 'far' || cue === 'sand')) {
            targetRange = flagRange(history[0], history[1]);
            cue = 'trackLater';
          }
          if (cue === 'between') w.fact = 'betweenAgain';
          flags();
          mission(aiming ? flight : undefined);
          w.cb.coach(cue);
          w.say(lines[cue]);
          if (w.challenge && cue === 'between') w.done('小车停在两面小旗之间');
          if (cue === 'far' || cue === 'sand') {
            w.fact = history[0].landing > history[1].landing ? 'pullFirst' : 'pullSecond';
            if (w.story && cue === 'far') {
              targetRange = flagRange(history[0], history[1]);
              w.later(4.8, () => {
                if (!busy && targetRange && flight === history[1]) w.cb.coach('trackLater');
              });
            }
            w.done(lines[cue]);
          }
          w.moved();
        }
        const q = elapsed - approach - air - flight.coast;
        if (q > 0.764) {
          const f = ease(clamp((q - 0.764) / 1.121, 0, 1));
          x = flight.landing + (startX - flight.landing) * f;
          y = (rampY(x - car.axle) + rampY(x + car.axle)) * 0.5;
          if (x > -1.22) y = 0.135;
          else if (x > -2.33) y = 0.135 + ((y - 0.135) * (-x - 1.22)) / 1.11;
          theta = -0.064 * sin(f * PI);
          if (f >= 1) {
            busy = false;
            pull = 0;
          }
        }
      }
      w.moved();
    }
    if (!busy || x < -2.765) {
      const back = rampY(x - car.axle),
        front = rampY(x + car.axle);
      y = (front + back) * 0.5 + 0.011;
      theta = Math.atan2(front - back, car.axle * 2);
    }
    if (abs(spring - springX) > 0.001) {
      ringPad.position.x = spring;
      for (let i = 0; i < 2; i++) {
        const pts = [];
        for (let j = 0; j <= 78; j++) {
          const a = (TAU * j) / 13;
          pts.push(
            vec(
              -7.929 + ((spring + 7.929) * j) / 78,
              0.553 + 0.257 * cos(a),
              (i ? 1 : -1) * 0.479 + 0.257 * sin(a),
            ),
          );
        }
        springs[i].recurve(pts);
      }
      springX = spring;
    }
    show(pull, landed, t - touchdown, flight.landing, sand && !w.quiet);
    car.place(x, 0, 0, y);
    car.group.rotation.z = theta;
    car.contact.visible = lift < 0.011 && theta === 0;
    last = damp(last, lift, 12, dt);
    marker.forEach(({g}, i) => {
      g.visible = !!history[i];
      if (g.visible) g.position.x = history[i].landing;
    });
    tokens.forEach((g, i) => {
      g.scale.setScalar(sand === !!i ? 1.046 : 0.927);
      g.rotation.x = sand === !!i ? 0.122 : 0.017;
    });
    Object.assign(w.data, {
      targetRange,
      runs: history.length,
      impact: history.map((s) => +s.impact.toFixed(2)),
      stopX: +x.toFixed(2),
      extra: extra.visible ? +extra.position.x.toFixed(2) : null,
      landing: history.map((s) => +s.landing.toFixed(2)),
      sand,
      pull: Math.round(pull),
      busy,
      jump: +last.toFixed(2),
    });
  });
}
