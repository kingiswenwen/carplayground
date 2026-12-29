import {clue, deckSymbols} from '../../domain/experiments';
import {carry} from './journey';
import * as T from 'three';
import {PI, group, vec, sin, abs, clamp, damp, ivory, gold, lagoon, scarlet, max} from './kit';
import {World, type Gesture} from './world';
import {badge} from './friends';
import {boardInUse, continuousDeck, JOINT} from './traffic';
import {player, bump} from './motor';
import {bridgeGuest, motorAlongBridge, shoreCamera} from './creek';
import {riverBank} from './water';
import {derrick, workBridge, windKite} from './riverside';
type Cell = {
  root: T.Group;
  home: T.Vector3;
  temp: T.Vector3;
  occupied: boolean;
  against: number;
  align: number;
};
export function readDeck(raw: unknown) {
  const result = [-1, -1, -1];
  if (Array.isArray(raw))
    for (let j = 0; j < 3; j++) {
      const item = raw[j];
      if (Number.isInteger(item) && item >= 0 && item < 3 && !result.includes(item)) result[j] = item;
    }
  return result;
}

const plankNames = ['太阳', '星星', '叶子'];
export function plankPattern(round: number) {
  const pattern = [1, 2, 0].map((i) => (i + round) % 3);
  return round % 2 ? pattern.reverse() : pattern;
}

// Each switch also turns its successor. The last switch turns by itself,
// so repairing the first crooked tile always leaves earlier tiles intact.
export function turnLinkedRoad(deck: readonly number[], index: number) {
  return deck.map((tile, i) => i === index || i === index + 1 ? (tile < 0 ? i : -1) : tile);
}

export async function planks(w: World) {
  const {k, scene} = w,
    {box, cyl, ring, finish, timber} = k;
  const pivot = w.id === 'T03';
  const linked = w.challenge && pivot;
  const roundTrip = w.challenge && w.id === 'H02';
  const pattern = w.challenge && w.id === 'T02' ? plankPattern(w.round) : undefined;
  riverBank(w);
  const {straps} = workBridge(w);
  const crane = w.id === 'H02' ? derrick(w) : null;
  const car = await player(w, pivot ? 0.758 : 0.861);
  const guest = bridgeGuest(w, car, w.state.bear === true);
  guest.actor.root.visible = !pivot;
  carry(w, car);
  if (w.id === 'T02' && w.trip.model === 'pickup') {
    const gift = group(car.body, -1.316, 1.459, 0);
    box(gift, 0, 0, 0, 0.864, 0.744, 0.896, scarlet, 0.085);
    box(gift, 0, 0.337, 0, 0.944, 0.179, 0.979, gold);
    for (let s = 0; s < 2; s++) box(gift, 0, 0, 0, 0.143, 0.886, 0.959, ivory, 0.018, 0, (s * PI) / 2);
    for (const r of [-1, 1]) ring(gift, r * 0.126, 0.492, 0, 0.127, 0.036, ivory);
  }
  const s = group(scene);
  const metal = finish(0xafaba5, 0.34, 0.69);
  const segment = (JOINT * 2) / 3,
    span = pivot ? 0.675 : 0.962;
  const deck = readDeck(w.state.slots).map((tile, index) => {
    if (linked && tile !== index) return -1;
    if (pattern && tile !== pattern[index]) return -1;
    return tile;
  });
  if (linked && !Array.isArray(w.state.slots)) {
    // A mix of straight and crooked sections, all needing at least two taps.
    const initial = [[-1, 1, 2], [0, -1, 2], [-1, -1, -1]][w.round % 3];
    deck.splice(0, 3, ...initial);
  } else if (pivot && !Array.isArray(w.state.slots) && w.round > 0) {
    const straight = w.round % 3;
    deck[straight] = straight;
  }
  function showDeck() {
    const gap = deck.indexOf(-1);
    if (pattern) {
      w.clues(...pattern.map((tile, index) => clue(deckSymbols[tile], deck[index] === tile, index === gap)));
      w.cb.mission(gap < 0 ? '桥搭好了，推车过河' : '照图铺桥，下一块放' + plankNames[pattern[gap]]);
      return;
    }
    if (linked) {
      w.clues(...deck.map((tile, index) => clue('arrow', tile >= 0, index === gap)));
      w.cb.mission(gap < 0 ? '白线连通了，推车过河' : gap === 2 ? '最后一块可以单独转' : '点一块，下一块也会转');
      return;
    }
    if (roundTrip) w.cb.mission(gap < 0 ? '推车过桥去接小熊' : '铺好三块板，去接小熊');
    w.clues(...deck.map((i) => clue(pivot ? 'arrow' : i < 0 ? 'plank' : deckSymbols[i], i >= 0)));
  }
  showDeck();
  const gaps = deck.filter((i) => i === -1).length;
  if (!pivot && w.state.delivered) w.cb.coach('bearHome');
  else if (!pivot && w.state.bear) w.cb.coach('bearRide');
  else if (!gaps) w.cb.coach(pivot ? 'roadReady' : 'three');
  else if (!pivot && gaps < 3) w.cb.coach(gaps === 1 ? 'two' : 'one');
  for (const z of [-span, span]) {
    box(s, 0, -0.392, z, 6.208, 0.342, 0.232, timber(0xb57945), 0.042);
    box(s, 0, -0.257, z, 6.172, 0.074, 0.262, timber(), 0.022);
    for (const x of [-2.715, 2.715]) {
      cyl(s, x, -0.73, z, 0.147, 1.038, timber(0x845931));
      cyl(s, x, -0.834, z, 0.179, 0.117, metal);
      box(s, x * 0.83, -0.751, z, 0.187, 1.314, 0.201, timber(0xcf925a), 0.025, 0, 0, x > 0 ? 0.751 : -0.751);
    }
    for (const x of [-1.31, -0.631, 0.631, 1.308]) cyl(s, x, -0.214, z, 0.061, 0.026, metal);
  }
  const centers = [-segment, 0, segment].map((x) => vec(x, 0, 0));
  const planks: Cell[] = [],
    sockets: T.Group[] = [];
  const bits = [gold, scarlet, lagoon];
  if (!pivot) {
    for (const z of [2.182, 4.672]) {
      box(s, -3.059, 0.045, z, 6.407, 0.236, 0.217, timber(0xab7047), 0.04);
      for (const x of [-0.112, -2.422, -5.837]) {
        cyl(s, x, -0.596, z, 0.138, 1.248, timber(0xbd7542));
        cyl(s, x, -0.166, z, 0.15, 0.11, metal);
      }
    }
    for (let j = 0; j < 13; j++)
      box(
        s,
        -5.99 + j * 0.489,
        0.193,
        3.436,
        0.471,
        0.1,
        2.756,
        timber(j % 2 ? 0xdbad79 : 0xcc985d),
        0.032,
        0,
        0,
        0,
        1,
      );
  } else {
    const kite = group(scene, 5.483, 2.872, -1.552);
    windKite(k, kite);
    kite.rotation.order = 'YXZ';
    w.update((t) => {
      kite.rotation.y = w.portrait ? -1.35 : -0.42;
      kite.rotation.x = w.portrait ? -0.973 : -0.234;
      kite.rotation.z = w.quiet ? 0 : 0.079 * sin(t * 2.2);
    });
  }
  k.bake(s);
  for (let i = 0; i < 3; i++) {
    const root = group(scene),
      t = group(root),
      socket = group(scene, ...(centers[i].toArray() as [number, number, number]));
    const width = pivot ? 1.852 : 2.574,
      material = finish(bits[i], 0.464, 0.063);
    box(t, 0, -0.152, 0, 1.89, 0.158, width, pivot ? finish(0x143853) : timber(0xb4692e), 0.063);
    box(t, 0, -0.083, 0, 1.885, 0.074, width, material, 0.033);
    for (let j = -2; j <= 2; j++)
      box(
        t,
        j * 0.374,
        -0.025,
        0,
        0.362,
        0.086,
        width - 0.039,
        pivot ? finish(0x36495c) : timber(j % 2 ? 0xe5ae65 : 0xffcd83),
        0.034,
        0,
        0,
        0,
        1,
      );
    for (let s of [-1, 1]) {
      box(t, 0, 0.071, s * (width * 0.5 - 0.082), 1.894, 0.176, 0.138, material, 0.051);
      box(t, 0, 0.096, s * (width * 0.5 - 0.005), 1.647, 0.063, 0.041, ivory, 0.016);
      for (let x of [-0.746, 0.746]) {
        box(t, x, -0.091, s * (width * 0.5 + 0.012), 0.168, 0.232, 0.06, metal, 0.021);
        cyl(t, x, 0.164, s * (width * 0.5 - 0.086), 0.067, 0.041, metal, 0, 0, 0, 0.056, 8);
      }
      if (!pivot) {
        k.pipe(
          t,
          [
            [0.251, 0.109, s * 1.182],
            [0.186, 0.279, s * 1.211],
            [-0.186, 0.279, s * 1.211],
            [-0.251, 0.109, s * 1.182],
          ],
          0.031,
          metal,
        );
      }
    }
    if (!pivot) {
      cyl(t, 0, 0.037, 0, 0.647, 0.041, material, 0, 0, 0, 0.644, 42);
      ring(t, 0, 0.064, 0, 0.606, 0.02, ivory, PI / 2);
      badge(k, t, 0, 0.067, 0, (['sun', 'star', 'leaf'] as const)[i], ivory, 1.076).rotation.x = -PI / 2;
    } else {
      for (let x of [-0.629, 0, 0.629]) box(t, x, 0.034, 0, 0.428, 0.036, 0.107, ivory, 0.009);
      for (let z of [-0.718, 0.718]) box(t, 0, 0.021, z, 1.867, 0.044, 0.059, ivory, 0.017);
      cyl(s, centers[i].x, -0.754, 0, 0.201, 1.047, metal);
    }
    for (let x of [-0.764, 0.764]) for (let z of [-span, span]) cyl(t, x, 0.017, z, 0.037, 0.013, metal);
    k.bake(t);
    const home = vec(-5.154 + i * 2.103, 0.48, 3.42),
      idx = deck.indexOf(i);
    root.position.copy(idx >= 0 ? centers[idx] : pivot ? centers[i] : home);
    root.rotation.y = pivot && idx < 0 ? PI / 2 : 0;
    planks.push({
      root,
      home,
      temp: root.position.clone(),
      occupied: idx >= 0,
      against: -10,
      align: root.rotation.y,
    });
    for (let x of [-0.789, 0.789])
      for (let z of [-span, span]) {
        const band = ring(socket, x, -0.206, z, 0.109, 0.024, 0xffe78b, PI / 2);
        band.castShadow = false;
      }
    sockets.push(socket);
  }
  const driver = motorAlongBridge(w, car,
    w.challenge && gaps ? -5.601 : w.read('x', -5.601, -5.69, 5.69));
  let moving = -1,
    neighbour = -1,
    held = -1,
    from = -1,
    focus = -1,
    travel = 0,
    selectedTime = -1,
    completed = false;
  const pickupPosition = vec();
  const locked = (i: number) => (w.challenge && driver.step.x > -5.128) ||
    boardInUse(i, driver.step.x, car.length * 0.5 - 0.114);
  const light = (i: number) => {
    planks[i].against = w.time;
    w.cb.ring('tap');
  };
  function freeAt(x: number, z: number) {
    if (Math.abs(z) > 1.938) return -1;
    const index = clamp(Math.floor((x + JOINT) / segment), 0, 2);
    return deck[index] === -1 || index === from ? index : -1;
  }
  function place(i: number, index: number) {
    if (moving >= 0) return;
    const old = deck.indexOf(i);
    if (old >= 0 && locked(old)) {
      light(i);
      w.cb.coach('boardHeld');
      w.say('轮子还在这块板上');
      return;
    }
    if (index !== -1 && deck[index] !== -1 && index !== old) return;
    if (pattern && index !== -1 && pattern[index] !== i) {
      const tile = planks[i];
      tile.root.position.copy(tile.temp);
      tile.root.rotation.set(0, 0, 0);
      tile.against = w.time;
      w.cb.ring('stop');
      w.say('这一格要放' + plankNames[pattern[index]]);
      return;
    }
    if (linked) {
      deck.splice(0, 3, ...turnLinkedRoad(deck, i));
      if (i < 2) {
        neighbour = i + 1;
        const next = planks[neighbour];
        next.occupied = deck[neighbour] >= 0;
        next.align = next.occupied ? 0 : PI / 2;
      }
    } else {
      if (old !== -1) deck[old] = -1;
      if (index >= 0) deck[index] = i;
    }
    const tile = planks[i];
    pickupPosition.copy(tile.root.position);
    tile.occupied = index >= 0;
    tile.temp.copy(tile.occupied ? centers[index] : pivot ? centers[i] : tile.home);
    tile.align = pivot && index < 0 ? PI / 2 : 0;
    moving = i;
    selectedTime = w.time;
    showDeck();
    if (pivot && index >= 0) w.remember(index === 1 ? 'middleFirst' : 'outsideFirst');
    w.cb.ring('wood');
    const missing = deck.filter((slot) => slot === -1).length;
    if (!missing) w.cb.coach(pivot ? 'roadReady' : 'three');
    else if (pivot) w.cb.coach('turn');
    else w.cb.coach(missing === 1 ? 'two' : missing === 2 ? 'one' : 'bridge');
    w.say(
      missing
        ? pivot
          ? `还有 ${missing} 块要转正`
          : `铺了 ${3 - missing} 块，还差 ${missing} 块`
        : '三块连起来了，试试开过去！',
    );
    w.moved();
  }
  function activate(i: number) {
    const old = deck.indexOf(i);
    if (moving >= 0) return;
    if (pivot) {
      place(i, old === -1 ? i : -1);
      return;
    }
    if (old >= 0) {
      light(i);
      return;
    }
    const free = deck.indexOf(-1);
    if (free >= 0) place(i, free);
  }
  const hold = (i: number) => {
    if (moving >= 0) return;
    const prev = deck.indexOf(i);
    if (prev >= 0 && locked(prev)) {
      light(i);
      w.cb.coach('boardHeld');
      return;
    }
    from = prev;
    held = i;
    driver.step.auto = false;
    focus = -1;
  };
  const move = (i: number, e: Gesture) => {
    if (i !== held) return;
    if (pivot) {
      const tile = planks[i];
      const d = (e.p.x - e.first.x) * 0.83 + (e.p.y - e.first.y) * 0.61;
      tile.root.rotation.y = tile.align + clamp((d / Math.min(w.width, w.height)) * 8, -1.64, 1.64);
      tile.root.position.y = 0.298;
      w.invalidate(true);
      return;
    }
    const p = e.point(0.16);
    focus = freeAt(p.x, p.z);
    const v = planks[i].root;
    v.position.set(clamp(p.x, -6.414, 6.072), 1.224 + 0.218 * sin(w.time * 3.162), clamp(p.z, -1.474, 4.525));
    v.rotation.set(0.096, -0.088, -0.067);
    w.invalidate(true);
  };
  const release = (i: number, e: Gesture, cancel: boolean) => {
    if (held !== i) return;
    if (e.drag && !pivot) {
      const p = e.point(0.137);
      const drop = freeAt(p.x, p.z);
      let slot = drop;
      if (cancel) slot = from;
      else if (from >= 0 && slot < 0 && p.z < 2.187) slot = from;
      if (!cancel && focus === -1 && from < 0 && drop === -1) w.cb.ring('stop');
      place(i, slot);
    } else if (pivot && e.drag) {
      if (cancel) {
        planks[i].root.rotation.y = planks[i].align;
        planks[i].root.position.y = 0;
      } else activate(i);
    }
    held = -1;
    focus = -1;
    from = -1;
  };
  planks.forEach(({root}, i) => {
    w.bind({
      id: 'board' + i,
      label: pivot ? '旋转第' + (i + 1) + '个路块' : '拿起' + plankNames[i] + '木板',
      object: root,
      priority: 2,
      down: () => hold(i),
      move: (e) => move(i, e),
      up: (e, c) => release(i, e, c),
      tap: () => activate(i),
      key: (key) => {
        if (pivot) activate(i);
        else if (key === 'ArrowDown') place(i, -1);
        else if (key === 'ArrowLeft') place(i, 0);
        else if (key === 'ArrowRight') place(i, 2);
        else activate(i);
      },
    });
  });
  const crossingLimit = (x: number) =>
    w.challenge && (deck.includes(-1) || moving >= 0) ? driver.step.x
      : continuousDeck(deck, driver.step.x, x, car.axle);
  const pass = (goal?: number) => {
    if (moving >= 0 || guest.boarding) return;
    if (!pivot && guest.near && !guest.riding && !guest.delivered && !goal) {
      guest.mount();
      return;
    }
    const x = driver.step.x,
      end = goal ?? ((!roundTrip && x > 5.1) || guest.riding ? -5.69 : 5.69);
    const edge = crossingLimit(end);
    if (abs(edge - x) < 0.04) {
      w.cb.coach(pivot ? 'turn' : 'gapAhead');
      w.say('前轮停在空槽前');
      bump(w, car);
      w.cb.ring('stop');
      return;
    }
    driver.push(end);
    w.cb.ring('roll');
  };
  w.bind({
    id: 'car',
    label: '推车试桥',
    object: car.group,
    local: [0, 1.08, 0],
    priority: 4,
    down: driver.hold,
    move: driver.move,
    up: (e, cancel) => {
      const forward = driver.lift(e, cancel);
      if (completed || cancel || !e.drag) return;
      if (roundTrip && guest.riding) {
        // A quick swipe can end between frames. Compare in road coordinates
        // so the return gesture also works on the rotated portrait map.
        const along = (p: Gesture['p']) => w.axis(p, driver.a, driver.b);
        if (along(e.first) - along(e.p) > 0.03) pass(-5.69);
      } else if (forward) pass(5.69);
    },
    tap: () => pass(),
    key: (key) => pass(key === 'ArrowLeft' ? -5.69 : 5.69),
  });
  if (!pivot)
    w.bind({
      id: 'bear',
      label: '邀请小熊上车',
      object: guest.actor.root,
      local: [0, 1.071, 0],
      priority: 3,
      enabled: () => !guest.delivered && !guest.riding,
      tap: () => {
        if (!guest.mount()) pass(5.689);
      },
    });
  w.floorTap = (p) => {
    const q = w.ground(p);
    if (abs(q.x) > 3.16 && abs(q.z) < 2.1) pass(q.x > 0 ? 5.69 : -5.69);
  };
  w.cameraPose = () => {
    const p = shoreCamera(w, driver.step.x, travel, true);
    if (!w.portrait) {
      p[2] = (pivot ? 0.517 : 0.588) - 0.164 * travel;
      p[0] = max(p[0], 16.334);
      p[5] = 1.216 - 0.807 * travel;
      p[1] = -0.178 + travel * 0.392;
    } else if (!pivot) {
      p[0] = clamp(13.508 / w.aspect, 24.86, 40.37);
      p[1] = -1.526;
      p[2] = 0.924;
      p[5] = 0.741;
    }
    return p;
  };
  w.captureState = () => ({
    slots: deck,
    x: driver.step.x,
    bear: guest.riding && !guest.delivered,
    delivered: guest.delivered,
  });
  w.hint = () => {
    const i = planks.findIndex((c) => !c.occupied);
    if (pattern && i >= 0) return 'board' + pattern[deck.indexOf(-1)];
    return i >= 0 ? 'board' + i : guest.near && !guest.riding && !pivot ? 'bear' : 'car';
  };
  let struck = -1;
  let pickupStep = '';
  w.update((t, dt) => {
    travel = driver.tick(dt, crossingLimit);
    if (!pivot) guest.tick(t, driver.step.x, dt);
    if (roundTrip && !deck.includes(-1)) {
      const step = guest.delivered ? '小熊到家了' : guest.riding ? '点小车，送小熊回去'
        : guest.near ? '点小熊，请它上车' : '推车过桥去接小熊';
      if (pickupStep !== step) {
        pickupStep = step;
        w.cb.mission(step);
        if (guest.near && !guest.riding) w.cb.coach('carClear');
      }
    }
    const under = Math.floor((driver.step.x + car.axle + JOINT) / segment);
    if (under !== struck && under >= 0 && under < 3 && deck[under] >= 0 && w.story.startsWith('ST10')) {
      w.cb.ring(['wood', 'tap', 'snap'][deck[under]]);
    }
    struck = under;
    if (!completed && (roundTrip ? guest.delivered && !guest.boarding : driver.step.x > 5.128)) {
      if (!pivot) w.remember((['sunCenter', 'starCenter', 'leafCenter'] as const)[deck[1]]);
      w.done(roundTrip ? '往返过桥，小熊到家了' : pivot ? '路接好了，找到了风筝' : '桥面连通，小车过河了');
      completed = true;
    }
    const elapsed = clamp((t - selectedTime) / (w.quiet ? 0.042 : crane ? 0.871 : 0.591), 0, 1);
    const active = held >= 0 ? held : moving;
    straps.visible = pivot || (deck.every((v) => v >= 0) && active < 0);
    for (let i = 0; i < 3; i++) {
      const tile = planks[i],
        g = tile.root;
      sockets[i].visible = !pivot && focus === i;
      if (i !== held) {
        if (i === moving || i === neighbour) {
          const u = clamp((elapsed - 0.134) / 0.732, 0, 1);
          const f = u * u * (3 - 2 * u);
          if (i === moving) g.position.lerpVectors(pickupPosition, tile.temp, f);
          else g.position.copy(tile.temp);
          g.position.y += sin(elapsed * PI) * (pivot ? 0.526 : crane ? 1.596 : 1.221);
          if (!pivot) g.rotation.z = sin(PI * elapsed) * 0.123;
          if (crane && elapsed > 0.89) g.rotation.z = 0;
          g.rotation.x = damp(g.rotation.x, 0, 21, dt);
          g.rotation.z = damp(g.rotation.z, 0, 21, dt);
          g.rotation.y = damp(g.rotation.y, tile.align, 16, dt);
          if (elapsed === 1) {
            if (i === moving) moving = -1;
            else neighbour = -1;
            g.position.copy(tile.temp);
            g.rotation.set(0, tile.align, 0);
          }
          w.invalidate(true);
        } else if (t - tile.against < 0.287 && !w.quiet) {
          g.position.y = tile.temp.y + 0.046 * abs(sin(((t - tile.against) * PI) / 0.288));
          w.invalidate();
        } else g.position.y = tile.temp.y;
      }
    }
    crane?.(active >= 0 ? planks[active].root.position : undefined, dt);
    Object.assign(w.data, {
      slots: [...deck],
      car: +driver.step.x.toFixed(3),
      occupied: deck.map((v, j) => v >= 0 && locked(j)),
      riding: guest.riding,
      placing: moving,
      done: completed,
    });
  });
}
