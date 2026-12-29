import {crossingCue} from '../../domain/scene-voice';
import {clue} from '../../domain/experiments';
import {street} from './trackside';
import {carry} from './journey';
import * as T from 'three';
import {World, type Pose} from './world';
import {group, PI, vec, sin, clamp, abs, damp, ease, ivory, scarlet, lagoon} from './kit';
import {player, coach, bump} from './motor';
import {friend, flag} from './friends';
import {cottage} from './buildings';
import {Garden, fence, treeLine, landscape} from './meadow';
import {clearMotion} from './routines';
import {turnOrder} from './turn-order';
export async function crossing(w: World) {
  const {scene, k} = w,
    {box, cyl, ball, finish} = k,
    parade = w.id === 'M04',
    n = parade ? 3 : 1;
  street(w);
  const first = await player(w, 0.914);
  carry(w, first);
  const fleet = [first];
  if (parade) fleet.push(coach(k, scene, lagoon, 0.844), coach(k, scene, scarlet, 0.867, true));
  const g = group(scene),
    garden = new Garden(k, scene);
  const road = (x: number, z: number) => Math.min(abs(z) - 2.014, abs(x) - 1.896);
  landscape(k, scene, road);
  const tarmac = k.keep(
    new T.MeshStandardMaterial({color: 0x54717a, roughness: 0.84, bumpMap: k.grit, bumpScale: 0.018}),
  );
  box(g, 0, 0.033, 0, 46, 0.117, 4.267, tarmac, 0.033);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 18; j++) {
      const x = side * (2.306 + 0.957 * j);
      for (const d of [-1, 1]) box(g, x, 0.12, d * 2.133, 0.917, 0.267, 0.198, k.rock(0xfbedd5), 0.043);
      box(g, x, 0.101, 1.744, 0.453, 0.014, 0.076, ivory, 0.006);
    }
    fence(k, g, [side * 2.09, 0, -4.297], [side * 9.85, 0, -4.297]);
    const building = cottage(k, scene, side * 5.867, -7.151, side === 1);
    building.rotation.y = -side * 0.266;
  }
  for (let i = 0; i < 8; i++) box(g, 0, 0.105, (i - 3.5) * 0.466, 2.813, 0.013, 0.268, ivory, 0.006);
  box(g, -1.874, 0.1, 0, 0.146, 0.023, 3.461, ivory, 0.011);
  treeLine(garden);
  for (let i = 0; i < 36; i++) {
    const x = k.random() * 23.8 - 11.9,
      z = -6.931 - k.random() * 9.764;
    garden.pine(x, -0.128, z, 3.197 + k.random() * 4.519, i > 5);
    if (abs(x) > 2.661) garden.bush(x, 0, -4.586, 0.41 + 0.743 * k.random());
  }
  garden.oak(8.258, 0, -3.699, 6.227);
  garden.oak(-8.663, 0, -2.978, 7.587);
  garden.sow(
    road,
    () => 0,
    (x, z) => (z < -4.586 || z > 2.823) && abs(x) > 2.002,
    12,
    8,
  );
  garden.finish();
  k.bake(g);
  const signal = group(scene, 2.693, 0.065, -2.825);
  const metal = finish(0x33484a, 0.412, 0.218),
    brass = finish(0xb88f54, 0.319, 0.464);
  cyl(signal, 0, 1.564, 0, 0.093, 3.181, brass);
  cyl(signal, 0, 0.168, 0, 0.417, 0.321, metal);
  const head = group(signal, 0, 2.301, 0);
  w.beforeDraw.add(() => head.quaternion.copy(w.camera.quaternion));
  box(head, 0, 0, 0, 0.94, 2.052, 0.687, metal, 0.22, 0, 0, 0, 4);
  const colors = [0x129647, 0xee3814];
  const bulbs = colors.map((color, i) => {
    const m = k.keep(new T.MeshStandardMaterial({color, roughness: 0.72}));
    m.emissive.set(color);
    const y = -0.38 + i * 0.813;
    cyl(head, 0, y, 0.365, 0.352, 0.119, 0x102533, PI / 2);
    const orb = ball(head, 0, y, 0.441, 0.276, 0.276, 0.107, m);
    box(head, 0, y + 0.336, 0.44, 0.671, 0.101, 0.365, metal);
    return {orb, halo: k.halo(head, 0, y, 0.616, 1.219, color), m};
  });
  const ducklings = parade
    ? []
    : [1, 0.771, 0.717].map((scale, i) => {
        const toy = friend(k, scene, 'duck');
        toy.root.scale.setScalar(scale);
        toy.root.rotation.y = -0.163;
        const shadow = k.ao(scene, 0, 0.12, 0, scale * 1.619, scale * 1.144);
        return {toy, shadow, order: i};
      });
  const begin = -5.684,
    end = 5.899;
  const old = w.read('flock', 0, 0, 1);
  const saved = w.state.ducks;
  const walks = ducklings.map((_, i) => {
    const value = Array.isArray(saved) ? saved[i] : old * 1.263 - i * 0.131;
    return Number.isFinite(value) ? clamp(value, 0, 1) : 0;
  });
  const goals = [...walks];
  const turns = turnOrder(w, w.id === 'D01' ? [1, 0, 2] : [0, 1, 2], (i) => walks[i] === 1);
  const stopEach = w.challenge && parade;
  let walk = parade ? 1 : Math.min(...walks),
    clear = stopEach ? w.state.released === true : walk >= 1,
    count = Math.round(w.read('runs', 0, 0, n));
  let waiting = false,
    selected = Math.min(n - 1, count);
  const report = () => {
    if (parade) w.clues(...fleet.map((_, i) => clue('car', i < count)));
    else if (w.challenge) w.clues(
      clue('car', waiting || clear, !waiting && !clear),
      ...walks.map((pos, i) => clue('duck', pos === 1, waiting && turns.ready(i))),
      clue('arrow', count === 1, clear),
    );
    else w.clues(...walks.map((pos) => clue('duck', pos === 1)), clue('car', count === 1));
    if (!w.challenge || count === n) return;
    if (clear) w.cb.mission(parade ? '绿灯亮了，彩车出发' : '点绿灯，让小车通过');
    else if (!waiting) w.cb.mission('点' + (parade ? '第' + (count + 1) + '辆彩车' : '小车') + '，停在白线前');
    else if (parade) w.cb.mission('车停稳了，点信号灯放行');
    else w.cb.mission('点' + ['左边', '中间', '右边'][turns.next()] + '的小鸭过街');
  };
  const cueForCrossing = () =>
    crossingCue(parade, w.id === 'E03' && !w.story, walks.filter((v) => v === 1).length, count);
  w.cb.coach(cueForCrossing());
  const active = () => fleet[selected];
  const limit = () => (clear ? end : -1.962 - active().reach);
  let x = count === n ? end : w.read('x', begin, begin, limit()),
    goal = stopEach && clear ? end : x,
    held = false,
    offset = 0,
    arriving = 0;
  if (w.challenge && !clear && x >= limit() - 0.055) waiting = true;
  report();
  const follow = (index?: number) => {
    if (w.challenge) {
      if (!waiting || index === undefined) return w.cb.ring('stop');
      if (!turns.accept(index)) return;
    }
    w.remember(waiting ? 'carWait' : index === undefined ? 'together' : 'ducksLead');
    goals.forEach((_, i) => {
      if (index === undefined || index === i) goals[i] = 1;
    });
    w.cb.ring('tap');
    w.moved();
  };
  const send = () => {
    if (count >= n) {
      x = goal = begin;
      walk = parade ? 1 : 0;
      walks.fill(0);
      goals.fill(0);
      clear = parade && !stopEach;
      count = selected = 0;
      report();
      w.fact = undefined;
      w.cb.coach(cueForCrossing());
      waiting = false;
      w.moved();
      return;
    }
    if (arriving) return;
    if (!clear && (w.challenge ? waiting : abs(x - limit()) < 0.094)) {
      bump(w, active());
      if (!parade) w.cb.coach(w.id === 'E03' && !w.story ? 'wordStop' : 'redLight');
      return;
    }
    goal = limit();
    w.cb.ring('roll');
    w.moved();
  };
  const pick = () => {
    if (w.challenge && !clear) {
      if (!parade || !waiting) return w.cb.ring('stop');
      clear = true;
      waiting = false;
      report();
    }
    if (clear) send();
    else follow();
  };
  w.bind({
    id: 'signal',
    label: '切换放行信号',
    object: signal,
    local: [0, 2.255, 0.46],
    radius: 42,
    tap: pick,
    priority: 3,
  });
  ducklings.forEach(({toy}, i) =>
    w.bind({
      id: 'duck' + i,
      label: '让第' + (i + 1) + '只小鸭过街',
      object: toy.root,
      local: [0, 0.817, 0.022],
      enabled: () => walks[i] < 1,
      radius: 32,
      priority: 2,
      down: () => {
        if (w.challenge && (!waiting || !turns.ready(i))) return;
        goals[i] = walks[i];
      },
      move: (e) => {
        if (w.challenge && (!waiting || !turns.ready(i))) return;
        const p = w.axis(e.p, vec(0, 0, -3.743), vec(0, 0, 4.785));
        w.remember(waiting ? 'carWait' : 'ducksLead');
        goals[i] = walks[i] = clamp(p, 0, 0.999);
        w.moved();
      },
      up: (e, c) => {
        if (!c && e.drag && walks[i] > 0.7) follow(i);
      },
      tap: () => follow(i),
    }),
  );
  const pos = (p: {x: number; y: number}) =>
    begin + w.axis(p, vec(begin, 0, 0), vec(end, 0, 0)) * (end - begin);
  fleet.forEach((car, i) => {
    if (parade)
      flag(
        k,
        car.body,
        -0.805,
        0.219,
        car.roof / car.group.scale.x - 0.226,
        [0xffbc1a, 0xe43326, 0x1b8b72][i],
      ).g.scale.setScalar(0.641);
    w.bind({
      id: 'cross' + i,
      label: '让第' + (i + 1) + '辆车过街',
      object: car.group,
      local: [0, 1.136, 0],
      enabled: () => i === selected && !arriving,
      down: (e) => {
        if (w.challenge && waiting) return;
        held = true;
        offset = x - pos(e.first);
        goal = x;
      },
      move: (e) => {
        if (!held) return;
        x = goal = clamp(pos(e.p) + offset, begin, limit());
        w.moved();
      },
      up: (e, c) => {
        held = false;
        if (!c && e.drag && clear && x > end - 0.897) goal = end;
      },
      tap: send,
      key: (key) => {
        if (w.challenge && waiting) return;
        if (key === 'ArrowLeft') goal = begin;
        else send();
      },
    });
  });
  w.cameraPose = (): Pose =>
    w.portrait
      ? [clamp(23.756 / w.aspect, 26.617, 57.162), -0.312, 0.721, -0.138, 1.261, 0.593]
      : w.fit(
          [18.974, 0.219 - clamp((x + 5) / 11, 0, 1) * 0.398, 0.472, -0.135 + x * 0.051, 1.135, 0.219],
          1.446,
        );
  w.hint = () => {
    if (count === n || arriving) return;
    if (w.challenge && !clear && !waiting) return 'cross' + selected;
    return clear || parade ? 'signal' : 'duck' + turns.next();
  };
  // While a departing parade car animates off-screen, the saved run count
  // already belongs to the next car. Restore that car behind the line.
  w.captureState = () => ({
    x: stopEach && arriving ? begin : x, flock: walk, ducks: walks, runs: count,
    ...(stopEach ? {released: clear} : {}),
  });
  w.update((time, dt) => {
    const before = walks.filter((v) => v === 1).length;
    walks.forEach((v, i) => {
      walks[i] = clearMotion(v, goals[i], dt * (0.49 - i * 0.032));
      if (v !== walks[i]) w.moved();
    });
    const crossed = walks.filter((v) => v === 1).length;
    if (crossed !== before && crossed < walks.length) {
      report();
      w.cb.coach(cueForCrossing());
      w.say('到了 ' + crossed + ' 只，还有 ' + (3 - crossed) + ' 只');
    }
    walk = parade ? 1 : Math.min(...walks);
    if (!parade && walk === 1 && !clear) {
      w.cb.coach(cueForCrossing());
      clear = true;
      waiting = false;
      report();
      w.cb.ring('snap');
      w.say('最后一只小鸭也走出了车道');
      w.moved();
    }
    ducklings.forEach(({toy, shadow}, i) => {
      const p = ease(walks[i]);
      const a = (i - 1) * (w.challenge ? 1.095 : 0.843) + 0.045 * sin(time * 2.69 + i);
      const z = -3.21 - i * 0.258 + p * (6.695 + i * 0.289);
      const h = z >= -2.155 && z <= 2.161 ? 0.123 : 0.043;
      toy.root.position.set(a, h, z);
      toy.animate(time, walks[i] === 1, walks[i] !== goals[i], w.quiet);
      shadow.position.set(a, h + 0.011, z);
    });
    const green = clear;
    bulbs.forEach(({m, halo, orb}, i) => {
      const on = i === (green ? 0 : 1);
      m.color.setHex(on ? colors[i] : 0x0b1920);
      m.emissiveIntensity = on ? 1.35 : 0;
      halo.visible = on;
      orb.scale.z = damp(orb.scale.z, on ? 0.161 : 0.074, 11, dt);
    });
    if (arriving) {
      if (time - arriving > 0.814) {
        selected = count;
        arriving = 0;
        x = goal = begin;
        w.moved();
      }
    } else if (!held && x !== goal) {
      x = clearMotion(x, goal, dt * 4.886);
      w.moved();
    }
    if (!clear && x >= limit() - 0.055 && !waiting && !arriving && (!w.challenge || !held)) {
      waiting = true;
      if (!parade) w.cb.coach(w.id === 'E03' && !w.story ? 'wordStop' : 'redLight');
      if (w.challenge) report();
      w.say('小车停在白线前');
      w.cb.ring('stop');
    }
    for (let i = 0; i < n; i++) {
      const car = fleet[i];
      car.group.visible = selected === i;
      if (!car.group.visible) continue;
      car.place(arriving ? end + 7.284 * ease(clamp((time - arriving) / 0.8, 0, 1)) : x, 0, 0, 0.113);
      car.light(false, !clear || x === goal);
    }
    if (!held && clear && x >= end && !arriving && count < n) {
      count++;
      if (stopEach && count < n) clear = false;
      report();
      w.cb.coach(cueForCrossing());
      if (count >= n) w.done(parade ? '三辆彩车都到了' : '车停在线前，等小鸭过街后再出发');
      else {
        arriving = time;
        w.cb.ring('roll');
      }
    }
    Object.assign(w.data, {
      green,
      clear,
      flock: +walk.toFixed(3),
      ducks: walks.map((v) => +v.toFixed(3)),
      crossed,
      car: +x.toFixed(3),
      runs: count,
      selected,
      waiting,
      transition: !!arriving,
    });
  });
}
