import {seal, emblems, signColors} from './buildings';
import {clue, pairIndex} from '../../domain/experiments';
import {service} from './trackside';
import {type Gesture, type Pose, World} from './world';
import {group, clamp, cos, sin, PI, TAU, vec, ease, ivory, abs, max, min} from './kit';
import {player, pickup, bump} from './motor';
import {badge} from './friends';
import {patio} from './buildings';
import {turnOrder} from './turn-order';

export async function workshopGame(w: World) {
  const {k, scene} = w,
    {cyl, box, ring, finish} = k;
  const big = w.id === 'T04',
    s = big ? 1.257 : 1.369;
  let car = await player(w, s);
  // If a source car has a single body mesh with no safely detachable wheels,
  // keep it parked by the shop and use the open-axle teaching vehicle.
  const stock = () => car.tires.filter((a) => a.position.z > 0).sort((a, b) => a.position.x - b.position.x);
  if (stock().length !== 2) {
    car.place(-6.296, -5.248, 0.727);
    car.group.scale.multiplyScalar(0.711);
    car = pickup(k, scene, big ? 0xf39121 : 0x158793, s);
  }
  const slots = stock();
  const gauge = service(w, big);
  const kit = group(scene),
    rail = group(scene),
    bench = group(scene);
  const teal = finish(0x20746e, 0.378, 0.24),
    red = finish(0xc84626, 0.377, 0.315),
    steel = finish(0x5e6d76, 0.35, 0.57);
  const silver = finish(0xd5d7d5, 0.25, 0.68),
    gold = finish(0xf5b835, 0.27, 0.264);
  patio(w, (x, z) => max(abs(z) - 5.071, abs(x) - 8), true);
  box(kit, -1.278, 0.025, 0.211, 10.574, 0.054, 4.466, k.rock(0xbbc0bf), 0.022);
  for (const x of [-4.019, 1.294]) {
    box(kit, x, 1.779, -2.259, 0.406, 3.581, 0.411, teal, 0.067);
    box(kit, x, 0.157, -2.259, 0.764, 0.271, 0.794, steel, 0.054);
    box(kit, x, 3.51, -2.259, 0.507, 0.206, 0.55, gold, 0.033);
    cyl(kit, x, 1.92, -2.011, 0.057, 2.917, silver);
  }
  box(kit, -1.356, 2.162, -4.073, 6.118, 3.994, 0.38, k.timber(), 0.069);
  for (let j = 0; j < 4; j++) {
    const x = -3.664 + j * 1.581;
    box(kit, x, 2.764, -3.794, 1.393, 1.913, 0.167, k.timber(0xc7956d));
    const wrench = group(kit, x, 2.682, -3.609);
    wrench.rotation.z = j % 2 ? 0.185 : -0.255;
    if (j % 2 === 0) {
      ring(wrench, 0, 0.606, 0, 0.218, 0.071, silver);
      box(wrench, 0, -0.125, 0, 0.181, 1.083, 0.12, silver);
      ring(wrench, 0, -0.591, 0, 0.125, 0.067, silver);
    } else {
      box(wrench, 0, -0.381, 0, 0.255, 0.707, 0.17, red, 0.084);
      cyl(wrench, 0, 0.353, 0, 0.061, 0.916, silver);
    }
  }
  box(bench, -1.313, 0.736, -3.656, 6.142, 1.372, 0.954, teal);
  box(bench, -1.313, 1.495, -3.604, 6.362, 0.129, 1.114, k.timber());
  for (let j = 0; j < 7; j++) box(bench, -3.756 + j * 0.823, 1.128, -3.134, 0.453, 0.094, 0.11, silver);
  for (let z of [-0.488, 0.488]) {
    box(rail, 0, 0, z, 4.926, 0.214, 0.336, steel);
    for (let j = -6; j <= 6; j++)
      box(rail, j * 0.359, 0.012, z + 0.16, 0.156, 0.152, 0.045, gold, 0.011, 0, 0, 0.33);
  }
  const gate = group(kit, 2.648, 0, 0);
  for (const side of [-1, 1]) {
    box(gate, 0, 1.95, side * 1.936, 0.236, 3.974, 0.264, red);
    for (let j = 0; j < 5; j++) box(gate, 0, 0.433 + j * 0.804, side * 1.936, 0.265, 0.319, 0.289, ivory);
  }
  box(gate, 0, 3.964, 0, 0.341, 0.207, 4.195, k.timber());
  if (big) for (const x of [1.767, 2.551, 3.315]) box(kit, x, 0.116, 0, 0.568, 0.271, 3.51, teal, 0.104);
  const center = -1.242,
    raised = 1.119,
    end = 5.641,
    offset = big ? 0.128 : 0;
  const pin = finish(0x435358, 0.28, 0.53);
  let level = raised,
    finished = w.state.ran === true,
    test = false,
    start = 0,
    pulled = -1;
  let x = finished ? end : center;
  const wheelSize = big ? clamp(0.795 / car.radius, 1.224, 1.732) : 1;
  for (const t of car.tires) {
    t.scale.setScalar(wheelSize);
    if (big) {
      const outer = Math.sign(t.position.z);
      t.position.y -= offset / car.group.scale.x;
      t.position.z = outer * ((car.width / car.group.scale.x) * 0.5 + 0.041);
      const axle = group(car.group, t.position.x, t.position.y, outer * 0.569);
      cyl(axle, 0, 0, 0, 0.083, 1.168, steel, PI / 2);
    }
  }
  if (big) {
    // Put hard-wearing blocks on the turning wheel, never on the stationary axle.
    for (const wheel of car.wheels) {
      const band = group(wheel);
      const radius = wheel.parent!.position.y + offset / car.group.scale.x;
      for (let j = 0; j < 22; j++) {
        const a = (TAU * j) / 22;
        box(
          band,
          0.982 * radius * sin(a),
          0.982 * radius * cos(a),
          0,
          0.206 * radius,
          0.039,
          0.57 * radius,
          0x161f29,
          0.011,
          0.037,
          0,
          -a,
          1,
        );
      }
      k.bake(band);
    }
  }
  const baseHeight = 0.073 + offset + car.radius * (wheelSize - 1);
  const seated = Array.isArray(w.state.mounted) ? w.state.mounted : [];
  const used = [-1, -1];
  for (let j = 0; j < 2; j++)
    if ((seated[j] === 0 || seated[j] === 1) && !used.includes(seated[j])) used[j] = seated[j];
  if (finished) {
    used[0] = 0;
    used[1] = 1;
  }
  if (used.every((v) => v >= 0)) level = baseHeight;
  car.place(x, 0, 0, level);
  const layout = w.challenge ? Math.floor(w.round / 2) : w.round;
  const home = (i: number) => pairIndex(i, layout + 1);
  const turns = turnOrder(w, big ? [0, 1] : [1, 0], (j) => used[j] >= 0);
  const label = (i: number) => (i === 0 ? '星星' : '叶子');
  let selected = -1,
    selectedHub = -1;
  const hubs = slots.map((wheel, i) => {
    const p = wheel.position.clone(),
      hub = group(car.group, p.x, p.y, p.z);
    cyl(hub, 0, 0, -0.034, 0.219, 0.382, pin, PI / 2);
    cyl(hub, 0, 0, 0.094, 0.146, 0.318, silver, PI / 2);
    ring(hub, 0, 0, 0.192, 0.153, 0.045, gold);
    for (let j = 0; j < 5; j++)
      cyl(
        hub,
        0.178 * cos((j * TAU) / 5),
        0.178 * sin((j * TAU) / 5),
        0.173,
        0.026,
        0.089,
        silver,
        PI / 2,
        0,
        0,
        0.026,
        8,
      );
    seal(k, hub, 0, 0, 0.245, emblems[i], 0.296, signColors[i]);
    k.bake(hub);
    wheel.visible = used[i] !== -1;
    hub.visible = !wheel.visible;
    return hub;
  });
  const arms = [-1, 1].map(() => box(scene, 0, 0.355, 0, 1, 0.149, 0.158, red, 0.043));
  const tires = slots.map((axle, i) => {
    const g = group(scene),
      t = group(g);
    t.add(axle.children[0].clone());
    seal(k, t, 0, 0, 0.26, emblems[home(i)], 0.265, signColors[home(i)]);
    t.scale.setScalar(wheelSize * car.group.scale.x);
    g.visible = !used.includes(i);
    return {g, t, rest: vec(), shadow: k.ao(scene, 0, 0.07, 0, 1.713, 1.08, 0.79), install: -1};
  });
  const positions = () =>
    tires.forEach(({rest, g, shadow}, i) => {
      rest.set(center + (i ? 1 : -1) * (big ? 2.16 : 1.849), car.radius * wheelSize + 0.045, 3.137);
      g.position.copy(rest);
      shadow.position.set(rest.x, 0.067, rest.z);
    });
  positions();
  w.onResize = positions;
  const lower = () => used.every((i) => i >= 0);
  function showMatch() {
    const next = turns.next();
    w.clues(...turns.order.map((j) =>
      clue(j === 0 ? 'star' : 'leaf', used[j] >= 0, (w.challenge ? next : selectedHub) === j),
    ));
    if (w.challenge) w.cb.mission(next < 0 ? '点小车，试跑一下'
      : (next === turns.order[0] ? '先装' : '再装') + (next === 0 ? '星星后轮' : '叶子前轮'));
    w.data.pick = selected;
    w.data.axle = selectedHub;
    w.invalidate(true);
  }
  w.data.matches = [home(0), home(1)];
  showMatch();
  if (finished) w.cb.coach('againWheel');
  else if (lower()) w.cb.coach(big ? 'bigWheels' : 'rollNow');
  else if (used.some((i) => i >= 0)) w.cb.coach('oneWheel');
  function mount(i: number, j: number) {
    if (j < 0 || used.includes(i) || used[j] >= 0) return;
    if (!turns.accept(home(i))) return;
    if (home(i) !== j) {
      selected = i;
      selectedHub = -1;
      showMatch();
      w.cb.ring('stop');
      w.cb.coach('wrongWheel');
      bump(w, car, 0.019);
      return;
    }
    selected = selectedHub = -1;
    used[j] = i;
    showMatch();
    w.remember(j === 1 ? 'frontFirst' : 'rearFirst');
    w.cb.coach(lower() ? (big ? 'bigWheels' : 'rollNow') : 'oneWheel');
    tires[i].install = w.time;
    w.say('卡到轮轴上了');
    w.moved();
    w.cb.ring('snap');
  }
  const animate = (i: number, e: Gesture) => {
    const v = w.cast(e.p).ray;
    const item = tires[i],
      depth = hubs[0].getWorldPosition(vec()).z + 0.179;
    const point = v.at((depth - v.origin.z) / v.direction.z, vec());
    if (w.portrait) point.copy(e.point(1.28));
    item.g.position.set(clamp(point.x, -5.8, 3.7), clamp(point.y, 0.534, 3.852), point.z);
    item.t.rotation.z = (e.first.x - e.p.x) / 69;
    w.invalidate(true);
  };
  for (let i = 0; i < 2; i++) {
    const tire = tires[i];
    w.bind({
      id: 'tire' + i,
      label: '选择' + label(home(i)) + '轮胎',
      object: tire.g,
      priority: 2,
      radius: 34,
      enabled: () => !used.includes(i),
      down: () => {
        pulled = i;
      },
      move: (e) => animate(i, e),
      up: (e, c) => {
        pulled = -1;
        if (e.drag && !c) {
          const chosen = hubs
            .map((h, j) => {
              const q = w.screen(h);
              return {j, d: Math.hypot(q.x - e.p.x, q.y - e.p.y)};
            })
            .sort((a, b) => a.d - b.d)[0];
          if (chosen.d < max(38, min(81, w.width * 0.121))) mount(i, chosen.j);
        }
        if (!used.includes(i)) tire.g.position.copy(tire.rest);
      },
      tap: () => {
        if (selectedHub >= 0) mount(i, selectedHub);
        else if (turns.accept(home(i))) {
          selected = i;
          showMatch();
          w.cb.ring('tap');
        }
      },
    });
    w.bind({
      id: 'axle' + i,
      label: label(i) + (i ? '前轮轴' : '后轮轴'),
      object: hubs[i],
      priority: 2,
      enabled: () => used[i] < 0,
      tap: () => {
        if (selected >= 0) mount(selected, i);
        else if (turns.accept(i)) {
          selectedHub = i;
          showMatch();
          w.cb.ring('tap');
        }
      },
    });
  }
  const run = () => {
    if (!lower()) {
      w.cb.coach('emptyAxle');
      w.say('给空着的轴装上轮胎');
      bump(w, car);
      return;
    }
    if (test) return;
    if (finished) {
      x = center;
      finished = false;
      car.place(center, 0, 0, baseHeight);
    }
    start = w.time;
    test = true;
    w.cb.ring('roll');
  };
  w.bind({
    id: 'test',
    label: '推车试跑',
    object: car.group,
    local: [0, 1.271, 0],
    tap: run,
    up: (e, c) => {
      if (e.drag && !c) run();
    },
  });
  w.hint = () =>
    lower()
      ? finished
        ? undefined
        : 'test'
      : selected >= 0
        ? 'axle' + home(selected)
        : selectedHub >= 0
          ? 'tire' + home(selectedHub)
          : 'tire' + (w.challenge ? home(turns.next()) : used.includes(0) ? 1 : 0);
  w.captureState = () => ({mounted: used, ran: finished});
  const marker = badge(k, kit, 2.808, 2.145, -1.958, 'star', ivory, 0.78);
  marker.rotation.y = -0.29;
  k.bake(bench);
  k.bake(kit);
  k.bake(rail);
  w.cameraPose = (): Pose => {
    const f = (x - center) / (end - center);
    if (w.portrait)
      return [clamp(13.227 / w.aspect, 16.381, 31.69), -0.119, 0.701, center + f * 5.25, 1.116, 0.858];
    return w.fit(
      [15.318 - f * 1.758, 0.342 - f * 0.652, 0.325 - 0.083 * f, center + 0.524 + f * 4.916, 1.578, 0.609],
      1.523,
    );
  };
  w.update((t, dt) => {
    hubs.forEach((hub, index) => hub.scale.setScalar(selectedHub === index ? 1.32 : 1));
    let busy = false;
    gauge(level, used.filter((x) => x >= 0).length, test, rail.visible);
    tires.forEach(({g, shadow, install}, i) => {
      const index = used.indexOf(i);
      shadow.visible = index < 0 && pulled !== i;
      if (index < 0) {
        if (pulled !== i) g.position.y = tires[i].rest.y + (selected === i ? 0.22 : 0);
        g.scale.setScalar(selected === i ? 1.15 : 1);

        return;
      }
      if (!g.visible) return;
      const a = clamp((t - install) / 0.29, 0, 1);
      g.position.lerp(hubs[index].getWorldPosition(vec()), ease(a));
      g.rotation.z = w.quiet ? 0 : -1.94 * (1 - a);
      busy = true;
      if (a === 1) {
        slots[index].visible = true;
        g.visible = false;
        hubs[index].visible = false;
      }
      w.invalidate(true);
    });
    if (lower() && !busy && level > baseHeight) {
      level = max(baseHeight, level - dt * 1.89);
      w.moved();
    }
    if (test && level > baseHeight) start = t;
    if (test && level === baseHeight) {
      const f = clamp((t - start) / 1.61, 0, 1);
      x = center + (end - center) * ease(f);
      if (f === 1) {
        test = false;
        finished = true;
        w.done('轮胎装好，试车通过');
        bump(w, car);
      }
      w.moved();
    }
    let bounce = 0;
    if (big && test)
      for (let u of [-car.axle, car.axle])
        for (const q of [1.767, 2.551, 3.315])
          bounce = max(bounce, clamp(1 - abs(x + u - q) / 0.821, 0, 1) * 0.187);
    car.place(x, 0, 0, level + bounce);
    car.contact.visible = level < baseHeight + 0.076;
    rail.position.set(center, level + 0.153, 0);
    if (lower() && level <= baseHeight + 0.16) rail.visible = false;
    arms.forEach((a, i) => {
      a.position.set(center, level * 0.5 + 0.06, -0.781);
      a.rotation.z = (i ? -1 : 1) * Math.atan2(level, 2.27);
      a.scale.x = Math.hypot(2.27, level);
      a.visible = rail.visible;
    });
    Object.assign(w.data, {mounted: [...used], ran: finished, x: +x.toFixed(2), lift: +level.toFixed(2)});
  });
}
