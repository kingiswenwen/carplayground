import {gardenCue, tripCues} from '../../domain/scene-voice';
import {question} from '../../domain/discovery';
import {cargoPlan, clue} from '../../domain/experiments';
import * as T from 'three';
import {World, type Gesture, type Pose} from './world';
import {group, clamp, vec, sin, PI, max, min, abs, ivory, fir, gold, TAU, ease, damp} from './kit';
import {deliveryOrder, parcel, parasol, labels} from './cargo';
import {friend, badge} from './friends';
import {player, bump} from './motor';
import {patio, cottage} from './buildings';
import {outing, weather} from './outing';
import {clearMotion} from './routines';
function nursery(w: World) {
  const {k, scene} = w;
  const {box, cyl, ball} = k;
  const root = group(scene),
    g = group(root);
  const can = parcel(k, g, 'water').root,
    seeds = group(g, -0.266, 0.193, 3.182);
  can.position.set(1.159, 0.106, 3.219);
  k.pipe(
    can,
    [
      [-0.2, 0.441, 0],
      [-0.576, 0.662, 0],
      [-0.7, 0.935, 0],
    ],
    0.073,
    k.finish(0x177b9a),
  );
  box(seeds, 0, 0.328, 0, 0.863, 0.907, 0.308, ivory, 0.065);
  badge(k, seeds, 0, 0.352, 0.194, 'leaf', fir, 0.653);
  const canHome = can.position.clone(),
    seedHome = seeds.position.clone();
  const seedMask = Math.floor(w.read('seeds', 0, 0, 3)),
    waterMask = Math.floor(w.read('wet', 0, 0, 3));
  let seeded = seedMask,
    watered = waterMask,
    place = -1,
    down = -1,
    wetAt = -1;
  const boxes = [0, 1].map((i) => {
    const bed = group(root, 2.648 + i * 1.933, 0.056, 3.394);
    box(bed, 0, 0.209, 0, 1.753, 0.423, 1.74, k.timber(0xca8854), 0.094);
    const top = box(bed, 0, 0.427, 0, 1.587, 0.109, 1.539, 0xa76a48);
    const beans = group(bed),
      plant = group(bed);
    for (let j = 0; j < 7; j++)
      ball(beans, 0.481 * Math.cos(j * 2.33), 0.511, 0.46 * sin(j * 2.335), 0.067, 0.039, 0.112, 0xffcf77);
    for (let j = 0; j < 3; j++) {
      const s = group(plant, (j - 1) * 0.481, 0.435, j === 1 ? -0.326 : 0.271);
      cyl(s, 0, 0.354, 0, 0.036, 0.847, 0x578929);
      for (const n of [-1, 1])
        ball(s, n * 0.141, 0.623, 0, 0.121, 0.259, 0.105, 0x6aac31).rotation.z = -n * 0.91;
      for (let a = 0; a < 6; a++)
        ball(
          s,
          0.154 * Math.cos((TAU * a) / 6),
          0.862 + 0.137 * sin((TAU * a) / 6),
          0,
          0.116,
          0.122,
          0.062,
          i ? 0xff8460 : 0xfdf4da,
        );
      ball(s, 0, 0.89, 0.069, 0.105, 0.109, 0.054, gold);
    }
    return {bed, top, beans, plant};
  });
  const stream = Array.from({length: 12}, () => ball(root, 0, 0, 0, 0.043, 0.109, 0.043, 0x73cdf7));
  function showSoil() {
    w.clues(
      ...[1, 2].flatMap((mask) => [
        clue('leaf', !!(seeded & mask)),
        clue('waterDrop', !!(watered & mask)),
        clue('flower', !!(seeded & watered & mask)),
      ]),
    );
  }
  function plant(i: number, type: number) {
    if (i < 0) return;
    place = i;
    const mask = 1 << i;
    if (type === 0) seeded |= mask;
    else {
      watered |= mask;
      wetAt = w.time;
    }
    if (watered && seeded && !(watered & seeded)) w.fact = 'apartFirst';
    else w.remember(type ? 'waterFirst' : 'seedFirst');
    showSoil();
    w.cb.coach(gardenCue(seeded, watered, mask));
    if ((watered & seeded) !== 0) w.later(0.58, () => w.done('种子喝到了水，花开了'));
    else w.say(type === 0 ? '种子落进土里了' : '土变湿了');
    w.cb.ring(type ? 'water' : 'wood');
    w.moved();
  }
  const act = (type: number) => {
    const data = type ? watered : seeded;
    const match = place >= 0 ? place : data & 1 ? 1 : 0;
    plant(match, type);
  };
  boxes.forEach(({bed}, i) =>
    w.bind({
      object: bed,
      id: 'garden' + i,
      label: '选择第' + (i + 1) + '块土',
      local: [0, 0.46, 0],
      tap: () => {
        place = i;
        w.cb.ring('tap');
      },
    }),
  );
  for (const [i, item] of [seeds, can].entries()) {
    w.bind({
      id: i ? 'water' : 'seeds',
      label: i ? '给种子浇水' : '播种',
      object: item,
      local: [0, 0.628, 0],
      radius: 31,
      priority: 3,
      down: () => {
        down = i;
      },
      move: (e) => item.position.copy(e.point(0.741)),
      up: (e, c) => {
        down = -1;
        if (!e.drag || c) return;
        const q = e.point(0.488);
        const target = boxes.findIndex(
          (b) => Math.hypot(b.bed.position.x - q.x, b.bed.position.z - q.z) < 1.126,
        );
        if (target >= 0) plant(target, i);
      },
      tap: () => act(i),
      // The guided action should finish the bed that already has one ingredient.
      // A child dragging the tools can still experiment with different beds.
      activate: () => {
        const match = i ? seeded & ~watered : watered & ~seeded;
        if (match) plant(match & 1 ? 0 : 1, i);
        else act(i);
      },
    });
  }
  root.visible = false;
  w.update((t, dt) => {
    if (!root.visible) return;
    for (const [i, {bed, top, beans, plant}] of boxes.entries()) {
      const mask = 1 << i;
      top.material = k.surface(watered & mask ? 0x563326 : 0x925431);
      bed.position.y = i === place ? 0.125 : 0.046;
      beans.visible = !!(seeded & mask);
      const size = damp(plant.scale.y, seeded & watered & mask ? 1 : 0.004, 6, dt);
      plant.scale.setScalar(size);
      plant.visible = size > 0.061 && !!(seeded & watered & mask);
    }
    if (down !== 0) seeds.position.lerp(seedHome, 0.36);
    const raining = wetAt > 0 && t - wetAt < 0.86;
    const v = boxes[max(place, 0)].bed.position;
    if (down !== 1) {
      can.position.lerp(raining ? v.clone().add(vec(0.817, 1.63, 0)) : canHome, 0.313);
      can.rotation.z = damp(can.rotation.z, raining ? 0.772 : 0, 16, dt);
    }
    stream.forEach((o, i) => {
      o.visible = raining;
      if (raining)
        o.position
          .copy(v)
          .add(
            vec(
              -0.216 + 0.211 * sin(4.61 * i),
              1.679 - ((t * 2.59 + i * 0.615) % 1.161),
              0.178 * sin(2.175 * i),
            ),
          );
    });
    Object.assign(w.data, {watered, seeded});
  });
  return {
    show: () => {
      root.visible = true;
      showSoil();
      w.cb.coach(gardenCue(seeded, watered, seeded & watered));
      if (watered & seeded) w.later(0.58, () => w.done('种子喝到了水，花开了'));
    },
    state: () => ({seeds: seeded, wet: watered}),
    hint: () => (!seeded ? 'seeds' : !(watered & seeded) ? 'water' : undefined),
  };
}

export async function picnic(w: World) {
  const {scene, k} = w,
    {box} = k;
  const rain = w.id === 'S03',
    ride = w.story.startsWith('ST07') && w.id === 'E02',
    plants = w.story.startsWith('ST09') && w.id === 'C02';
  const {items: list, wanted, capacity: need} = w.challenge
    ? deliveryOrder(w.id, w.round)
    : cargoPlan(w.id, plants, w.round);
  const reverse = w.challenge && (w.id === 'H01' || w.id === 'L01');
  const requested = (i: number) => !wanted.length || wanted.includes(list[i]);
  const visitors = w.id === 'C03';
  const car = await player(w, 1);
  const road = (x: number, z: number) => Math.min(abs(z) - 1.896, max(abs(x) - 5.918, abs(z - 2.62) - 1.666));
  patio(w, road, true);
  outing(w);
  if (!['C03', 'L01'].includes(w.id)) {
    const lodge = cottage(k, scene, 4.743, -4.292, ride || w.id === 'C02' || w.id === 'H01');
    lodge.rotation.y = -0.27;
  }
  const shelter = parasol(k, scene);
  shelter.visible = rain;
  const shower = rain ? weather(w) : undefined;
  const rug = group(scene, 3.648, 0.024, 3.051);
  const fabric = k.finish(
    (
      {C03: 0x197bb6, C02: 0xde4972, H01: 0xdd4827, S03: 0x217c91, E02: 0xf49525, L01: 0x107464} as Record<
        string,
        number
      >
    )[w.id],
    0.871,
    0.006,
  );
  fabric.bumpMap = k.grain;
  fabric.bumpScale = 0.011;
  box(rug, 0, 0.019, 0, 4.473, 0.068, 2.124, fabric, 0.031);
  for (let s of [-1, 1])
    for (let j = -6; j <= 6; j++)
      box(rug, 2.286 * s, 0.03, j * 0.153, 0.167, 0.058, 0.084, ivory, 0.023, 0, 0.076 * sin(j), 0, 1);
  k.ao(rug, 0, 0.015, 0, 5.947, 3.164, 0.537);
  for (let j = -5; j <= 5; j++) box(rug, 0.389 * j, 0.056, 0, 0.056, 0.013, 2.1, 0xfeceb2, 0.002);
  for (let j = -2; j <= 2; j++) box(rug, 0, 0.059, 0.413 * j, 4.46, 0.011, 0.047, ivory, 0.002);
  k.bake(rug);
  const host = friend(
    k,
    scene,
    'bear',
    w.id === 'C02' ? 'chef' : w.id === 'S03' ? 'rain' : w.id === 'E02' ? 'driver' : 'hiker',
  );
  host.root.position.set(5.715, 0.054, -1.295);
  host.root.rotation.y = -0.571;
  k.ao(scene, 5.715, 0.073, -1.295, 1.728, 1.297, 0.77);
  if (w.id === 'C03') host.root.visible = false;
  const start = -3.174,
    end = 3.724;
  const tray = group(scene, -3.292, 0, 3.011);
  const size = max(1.983, list.length * 1.634 + 0.216);
  box(tray, 0, 0.094, 0, size, 0.179, 1.589, k.timber(), 0.083);
  box(tray, 0, 0.148, 0, size - 0.127, 0.081, 1.446, fabric, 0.035);
  for (let j = 0; j < list.length; j++)
    k.ring(tray, (j - (list.length - 1) / 2) * 1.599, 0.195, 0, 0.676, 0.025, gold, PI / 2);
  for (const s of [-1, 1]) box(tray, 0, 0.178, 0.758 * s, size, 0.14, 0.072, k.timber(0xb17032));
  k.bake(tray);
  const bed = plants ? nursery(w) : undefined;
  let x = w.read('x', start, start, end),
    goal = x,
    covered = w.state.covered === true,
    lit = w.state.lit === true,
    held = -1,
    offset = 0,
    carried = -1;
  const raw = w.state.slots;
  const packages = list.map((name, i) => {
    const gift = parcel(k, scene, name);
    const home = vec(-3.292 + (i - (list.length - 1) / 2) * 1.599, 0.202, 3.01);
    // Older visits stored the requested items in order, without distractors.
    const oldIndex = Array.isArray(w.state.parcels) ? w.state.parcels.indexOf(name) : i;
    const state =
      requested(i) && Array.isArray(raw) && [1, 2].includes(raw[oldIndex]) ? Number(raw[oldIndex]) : 0;
    const station = vec(2.428 + 1.174 * i, 0.112, 3.079);
    gift.root.position.copy(home);
    const shadow = k.ao(scene, home.x, 0.21, home.z, 1.283, 1.039, 0.586);
    return {...gift, home, state, station, shadow, from: home.clone(), at: -1};
  });
  const onboard = () => packages.filter((a) => a.state === 1).length;
  const total = () => packages.filter((a) => a.state === 2).length;
  const arrived = () => x > end - 0.267;
  const kind = plants ? 'seeds' : ride ? 'theatre' : rain ? 'rain' : 'outing';
  const cues = () => tripCues(kind, lit, covered);
  const invitation = w.challenge && rain ? 'go-cover'
    : w.challenge && visitors ? 'differentCargo'
    : w.challenge && w.id === 'H01' ? 'go-bank'
    : question(w.id, w.story.split('-')[0])!;
  const ready = () => onboard() >= need && (!rain || covered);
  const nextUnload = () => list.indexOf(wanted[need - total() - 1]);
  let atMat = arrived();
  const manifest = () => {
    if (w.challenge) {
      const order = reverse && arrived() ? [...wanted].reverse() : wanted;
      const count = reverse && arrived() ? total() : onboard() + total();
      const icons = order.map((item, i) => clue(item, i < count, i === count && (!rain || covered)));
      if (rain) icons.unshift(clue('umbrella', covered, !covered));
      w.clues(...icons);
      if (total() === need) return w.cb.mission('两件都送到了！');
      if (rain && !covered) return w.cb.mission('先点雨伞，再装彩纸');
      if (arrived()) {
        if (!reverse) return w.cb.mission('点野餐垫，请它们下车');
        return w.cb.mission(count ? '再取' + labels[order[count]] : '先取最后装的' + labels[order[count]]);
      }
      if (ready()) return w.cb.mission('装齐了，推车去野餐垫');
      const second = '再点' + labels[wanted[1]];
      return w.cb.mission(onboard() ? second : '先点' + labels[wanted[0]] + '，' + second);
    }
    const icons = packages.flatMap(({state}, i) => (requested(i) ? [clue(list[i], state !== 0)] : []));
    if (rain) icons.push(clue('umbrella', covered));
    if (ride) icons.push(clue('lamp', lit));
    w.clues(...icons);
  };
  manifest();
  const seat = (i: number) => {
    const seatNumber = wanted.indexOf(list[i]);
    const side = need === 1 ? 0 : (seatNumber - (need - 1) / 2) * 0.72;
    const a = vec(-1.339 - (reverse ? side : 0), 1.149, side);
    if (need === 1) a.z = 0;
    return car.body.localToWorld(a);
  };
  function select(i: number, state: number) {
    const pack = packages[i];
    if (pack.state === state) return;
    pack.from.copy(pack.root.position);
    pack.at = w.time;
    pack.state = state;
    manifest();
    w.moved();
  }
  function speakLoad() {
    if (w.challenge && rain && covered && !onboard()) return w.cb.coach('umbrellaFirst');
    if (w.challenge && arrived()) return w.cb.coach(cues().arrival);
    if (!onboard()) return w.cb.coach(invitation);
    if (onboard() < need) return w.cb.coach('needOne');
    if (arrived()) return w.cb.coach(cues().arrival);
    if (ride && !lit && x >= 0) return w.cb.coach('nightRide');
    if (w.id === 'E02' && !ride) return w.cb.coach('gotRabbit');
    if (w.id === 'H01' || w.id === 'L01') return w.cb.coach('packReady');
    w.cb.coach(cues().loaded);
  }
  function load(i: number) {
    if (packages[i].state !== 0 || x > start + 0.55 || settling || goal !== x) return;
    if (!requested(i) || (w.challenge && ((rain && !covered) || list[i] !== wanted[onboard()]))) {
      const p = packages[i];
      p.at = w.time;
      p.from.copy(p.home);
      w.cb.ring('stop');
      if (w.challenge || onboard()) speakLoad();
      else
        w.cb.coach(
          plants
            ? 'whereSeed'
            : w.id === 'E02'
              ? invitation
              : w.id === 'C02' || rain
                ? 'chooseOther'
                : 'differentCargo',
        );
      w.say(w.challenge && requested(i) ? '先看看亮起的图案' : labels[list[i]] + '留在这儿');
      w.moved();
      return;
    }
    if (onboard() >= need) {
      if (w.id !== 'C03' || x > start + 0.55) return;
      const occupied = packages.findIndex((item) => item.state === 1);
      if (occupied >= 0) select(occupied, 0);
    }
    goal = x;
    select(i, 1);
    if (rain) w.remember(covered ? 'umbrellaFirst' : 'paperFirst');
    if (w.id === 'H01') w.remember(list[i] === 'apple' ? 'appleFirst' : 'bagFirst');
    speakLoad();
    w.cb.ring('wood');
    w.say(labels[list[i]] + '坐稳了');
  }
  let settling = 0;
  const unload = (item?: number) => {
    if (!arrived() || !onboard()) return;
    if (reverse) {
      // The last item loaded is nearest the tailgate. A tap on the mat is
      // the large-target alternative when two packages overlap on screen.
      const next = nextUnload();
      if (item !== undefined && item !== next) {
        w.cb.ring('stop');
        w.say('先拿最后装的那件');
        return;
      }
      goal = x;
      select(next, 2);
      w.cb.ring('snap');
      if (total() === need) settling = w.time + 0.51;
      return;
    }
    if (!ready()) return;
    for (let i = 0; i < packages.length; i++)
      if (packages[i].state === 1) {
        if (visitors)
          w.remember(list[i] === 'bear' ? 'guestBear' : list[i] === 'dinosaur' ? 'guestDino' : 'guestBall');
        select(i, 2);
      }
    if (plants) {
      bed?.show();
      w.say('种子到了，拿起小袋子');
    } else settling = w.time + 0.51;
    w.cb.ring('snap');
  };
  if (plants && total()) {
    bed?.show();
  } else if (reverse && total() && onboard()) speakLoad();
  else if (total() && !w.state.unloading)
    w.cb.coach(rain ? 'did-cover' : ride ? 'did-ride' : w.id === 'C02' ? 'cakeDone' : 'arrived');
  // Reading a delivered parcel from storage isn't a new delivery. A tab
  // closed during the short unloading animation may still need to finish.
  else if (total() && w.state.unloading === true) settling = 0.51;
  else if (onboard() || w.challenge) speakLoad();
  const toggle = () => {
    if (covered) return;
    covered = true;
    manifest();
    speakLoad();
    w.moved();
    w.cb.ring('spring');
  };
  const limit = () => (!ready() ? start : ride && !lit ? 0.017 : end);
  const go = () => {
    if (settling) return;
    if (arrived() && onboard()) {
      unload();
      return;
    }
    if (!w.story && w.id === 'C03' && arrived() && total() > 0 && packages.some((a) => !a.state)) {
      goal = start;
      w.cb.coach('pickFriend');
      w.moved();
      return;
    }
    if (arrived() && total() && w.story) return;
    if (arrived() && !onboard() && total() && !plants) {
      for (let i = 0; i < packages.length; i++) if (packages[i].state === 2) select(i, 0);
      covered = false;
      lit = false;
      goal = start;
      w.fact = undefined;
      manifest();
      w.cb.coach(invitation);
      w.moved();
      return;
    }
    if (!ready()) {
      bump(w, car);
      w.say(rain && !covered && (onboard() || w.challenge) ? '给纸撑把小伞' : '先把想带的东西放上车');
      speakLoad();
      return;
    }
    if (ride && x > -0.19 && !lit) {
      w.cb.coach('nightRide');
      return;
    }
    goal = limit();
    w.cb.ring('roll');
    w.moved();
  };
  const offsetOf = (p: Gesture['p']) => start + (end - start) * w.axis(p, vec(start, 0, 0), vec(end, 0, 0));
  car.place(x, 0);
  w.bind({
    id: 'car',
    label: ride ? '送小兔去剧场' : plants ? '送种子去花圃' : rain ? '送彩纸去画室' : '推车到对岸的野餐垫',
    object: car.group,
    local: [0.263, 0.983, 0],
    priority: 1,
    down: (e) => {
      goal = x;
      offset = x - offsetOf(e.first);
    },
    move: (e) => {
      if (ready()) {
        x = goal = clamp(offsetOf(e.p) + offset, start, limit());
        w.moved();
      }
    },
    up: (e, c) => {
      if (!c && e.drag && ready() && x > end - 0.616) goal = end;
    },
    tap: go,
    key: (key) => {
      if (key !== 'ArrowLeft') go();
      else if (!(reverse && total())) goal = start;
    },
  });
  w.bind({
    id: 'mat',
    label: ride ? '请小兔下车' : plants ? '放下种子背包' : rain ? '取下彩纸' : '把乘客或货物放下',
    object: rug,
    priority: 1,
    tap: () => (arrived() ? unload() : go()),
  });
  if (ride)
    w.bind({
      id: 'lamp',
      label: '开关车灯',
      object: car.body,
      local: [car.length / 2, 0.947, 0.48],
      priority: 4,
      radius: 27,
      hit: () => false,
      tap: () => {
        if (x >= end - 0.27 || total()) return;
        lit = !lit;
        if (lit) w.remember(x < start + 0.5 ? 'lightsFirst' : 'lightsLater');
        manifest();
        if (lit && onboard()) {
          goal = end;
          w.cb.coach('rideNow');
        } else {
          if (!lit) goal = x;
          speakLoad();
        }
        car.light(lit);
        w.moved();
      },
    });
  if (rain)
    w.bind({
      id: 'umbrella',
      enabled: () => !covered,
      label: '给纸撑开雨伞',
      object: shelter,
      local: [0, 2.013, 0],
      priority: 3,
      tap: toggle,
    });
  packages.forEach(({root}, i) =>
    w.bind({
      id: 'cargo' + i,
      label: '拿起或放下' + labels[list[i]],
      object: root,
      local: [0, 0.62, 0],
      priority: 3,
      enabled: () => packages[i].state === 1 || (packages[i].state === 0 && x <= start + 0.55 && goal === x),
      down: () => {
        goal = x;
        held = i;
        carried = packages[i].state;
      },
      move: (e) => {
        const p = e.point(0.969);
        root.position.set(clamp(p.x, -6.861, 5.98), 1.013, clamp(p.z, -1.583, 4.421));
        w.invalidate(true);
      },
      up: (e, c) => {
        held = -1;
        if (c || !e.drag) return;
        const q = w.worldToScreen(seat(i)),
          distance = Math.hypot(q.x - e.p.x, q.y - e.p.y);
        const t = w.ground(e.p, 0.132);
        if (carried === 1 && t.x > 1.135 && t.z > 1.381) {
          unload(i);
          return;
        }
        if (carried === 1 && t.x < -0.451 && t.z > 1.599) {
          if (w.challenge && (x > start + 0.55 || list[i] !== wanted[onboard() - 1])) return;
          select(i, 0);
          speakLoad();
          return;
        }
        if (
          carried === 0 &&
          (distance < min(148, max(54, w.width * 0.112)) || (Math.abs(t.x - x) < 2.232 && abs(t.z) < 1.941))
        )
          load(i);
      },
      tap: () => (packages[i].state === 0 ? load(i) : arrived() ? unload(i) : go()),
    }),
  );
  const lamp = group(car.group, 1.831, 0.946, 0.511);
  const glare = k.halo(lamp, 0.136, 0, 0.011, 2.261, 0xffea71);
  const glow = new T.PointLight(0xffdd85, 0, 6);
  lamp.add(glow);
  const matPos = vec(2.124, 0.093, 2.937);
  const dry = vec(-1.242, 0.108, 3.275);
  const canopy = vec();
  w.hint = () => {
    if (w.challenge) {
      if (total() === need) return;
      if (rain && !covered) return 'umbrella';
      if (arrived()) return reverse ? 'cargo' + nextUnload() : 'mat';
      return ready() ? 'car' : 'cargo' + list.indexOf(wanted[onboard()]);
    }
    if (plants && total()) return bed?.hint();
    if (total() >= need && w.story) return;
    if (total() >= need && arrived() && !onboard()) return 'car';
    if (!w.story && w.id === 'C03' && arrived() && !onboard()) return 'car';
    const next = packages.findIndex((a, i) => a.state === 0 && requested(i));
    if (onboard() < need && next >= 0) return 'cargo' + next;
    if (rain && !covered) return 'umbrella';
    if (ride && !lit && x > -0.256) return 'lamp';
    return arrived() ? 'mat' : 'car';
  };
  w.captureState = () => ({
    x,
    unloading: !!settling,
    parcels: list,
    slots: packages.map((p) => p.state),
    covered,
    lit,
    ...bed?.state(),
  });
  w.cameraPose = (): Pose =>
    w.portrait
      ? [clamp(12.561 / w.aspect, 20.141, 32.57), -1.445, 1.037, -0.32, 0.634, 1.336]
      : w.fit(
          [
            17.785 - 0.059 * x,
            0.06 + x * 0.051,
            0.416 - 0.03 * sin(x * 0.56),
            0.248 + x * 0.079,
            1.348,
            0.864,
          ],
          1.494,
        );
  w.update((t, dt) => {
    const prev = x;
    x = clearMotion(x, goal, dt * 4.079);
    if (w.challenge && atMat !== arrived()) {
      atMat = arrived();
      manifest();
      speakLoad();
    }
    if (x !== prev) {
      if (x === end && onboard()) w.cb.coach(cues().arrival);
      if (ride && x >= 0 && !lit) w.cb.coach('nightRide');
      w.moved();
    }
    car.place(x, 0, 0, 0.009);
    car.light(lit, x === goal);
    glare.visible = lit;
    glow.intensity = lit ? 7.421 : 0;
    if (rain) {
      shower?.(t, x, covered);
      if (covered && total()) canopy.copy(matPos);
      else if (covered) canopy.copy(seat(list.indexOf('paper')));
      else canopy.copy(dry);
      shelter.position.copy(canopy);
      shelter.scale.setScalar(covered ? 0.882 : 0.674);
    }
    host.animate(t, arrived(), false, w.quiet);
    packages.forEach((p, i) => {
      if (held === i) return;
      const pos = p.state === 0 ? p.home : p.state === 1 ? seat(i) : p.station;
      const f = clamp((t - p.at) / 0.474, 0, 1);
      p.root.position.lerpVectors(p.from, pos, ease(f));
      if (f < 1) {
        p.root.position.y += sin(f * PI) * 0.886;
        w.invalidate(true);
      }
      const sz = p.state === 1 ? (need === 1 ? 0.743 : 0.572) : 1;
      p.root.scale.setScalar(damp(p.root.scale.x, sz, 13, dt));
      p.shadow.visible = p.state !== 1 && f >= 1;
      p.shadow.position.set(pos.x, p.state === 0 ? 0.203 : 0.116, pos.z);
      p.breathe?.(t, p.state === 2, false, w.quiet);
      if (plants && p.state === 2) {
        p.root.visible = false;
        p.shadow.visible = false;
        rug.visible = false;
      }
    });
    if (settling && t >= settling) {
      settling = 0;
      const delivered = packages.flatMap((p, i) => (p.state === 2 ? [labels[list[i]]] : []));
      if (!w.story) w.cb.coach(w.id === 'C02' ? 'cakeDone' : rain ? 'did-cover' : 'waitOnMat');
      w.done(rain ? '彩纸没有淋湿' : ride ? '小兔到了剧场' : '送到了' + delivered.join('和') + '。');
    }
    Object.assign(w.data, {
      parcels: list,
      wanted,
      cargo: packages.map((p) => p.state),
      x: +x.toFixed(2),
      ready: ready(),
      arrived: arrived(),
      covered,
      lit,
      delivered: total(),
    });
  });
}
