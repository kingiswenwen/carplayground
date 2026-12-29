import * as T from 'three';
import {audio} from '../../services/audio';
import {symbolPreview} from '../../visual/play-symbols';
import {captions, earned, mapRegion, type Region} from './regions';
import {World} from './world';
import {group, cos, sin, PI, ivory, lagoon, scarlet, gold, fir, workshop, type Kit} from './kit';
import {badge, flag, friend} from './friends';
import {pickup, coach} from './motor';
import {cabin, cottage} from './buildings';
import {harbourMap, island} from './islands';
import {sponge, sprayer} from './bay';
import {hook} from './rope';
import {href, type LocationId} from './trip';
import {isToy, tickets, type ToyId, type Station} from '../playroom/shelf';
import {getTownPlace} from '../../domain/town';
import {storyBooks} from '../../domain/story-books';
const covers = import.meta.glob<string>('../../assets/pages/*-0.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
export const byStation: Record<Station, ToyId[]> = {
  bridge: ['creek', 'T02', 'T03', 'H02'],
  garage: ['M01', 'M03', 'E01', 'L03', 'M02', 'D02'],
  wash: ['H03'],
  tow: ['L02', 'D03'],
  ramp: ['S01', 'P01'],
  wheels: ['T01', 'T04'],
  light: ['S02'],
  picnic: ['E02', 'C02', 'C03', 'S03', 'H01', 'L01'],
  crossing: ['E03', 'M04', 'D01'],
  studio: ['A02', 'A01', 'C01'],
};
const pictograms: Record<ToyId, string> = {
  creek:'bridge', T02:'box', T03:'road', H02:'plank',
  M01:'garage', M03:'leaf', E01:'flag', L03:'moon', M02:'pencil', D02:'parking',
  H03:'sponge', L02:'friend', D03:'tool', S01:'arrow', P01:'ball',
  T01:'wheel', T04:'car', S02:'lamp', E02:'heart', C02:'flower', C03:'dinosaur',
  S03:'umbrella', H01:'bag', L01:'water', E03:'road', M04:'flag', D01:'stop',
  A02:'palette', A01:'star', C01:'flower',
};
type Place = LocationId | 'books' | 'back';
const overview = (region: Region): Place[] => [...region.stops, 'trail', 'books'];
export function areaHref(name: string, model: string) {
  return href('atlas', model) + '&area=' + name;
}
const spoken = (id: Place) =>
  isToy(id)
    ? id === 'creek'
      ? '溪谷开合桥'
      : tickets[id].title
    : id === 'trail'
      ? '绕小镇兜风'
      : id === 'books'
        ? '互动绘本'
        : id === 'back'
          ? '回到小镇地图'
          : '开车出发';
export function miniature(
  k: Kit,
  host: T.Group,
  id: Place,
  idx: number,
  overview: boolean,
) {
  const {box, ball, cyl, pipe, finish, ring} = k;
  const g = group(host);
  const m = isToy(id) ? tickets[id].station : id;
  const brass = finish(0xe0a341, 0.261, 0.649);
  if (m === 'garage') {
    const h = cabin(
      k,
      g,
      0.1,
      -0.294,
      idx % 2,
      2.976,
      id === 'L03' ? 'moon' : id === 'E01' ? 'heart' : id === 'M03' ? 'leaf' : 'star',
    );
    h.g.rotation.y = -0.156;
    h.g.scale.setScalar(0.508);
    h.poseDoor(id === 'M02' ? 0.36 : 0.89);
    h.lights(true);
    const c =
      id === 'M03' || id === 'D02'
        ? coach(k, g, id === 'M03' ? gold : lagoon, 0.332, true)
        : pickup(k, g, id === 'L03' ? 0x9b7592 : gold, 0.374);
    c.place(-0.427, 0.602, 0.394);
    if (id === 'E01') flag(k, g, 1.231, 0.448);
    if (id === 'M02') cyl(g, 0.192, 0.267, 1.163, 0.23, 1.76, ivory, 0, 0, PI / 2);
  } else if (m === 'bridge') {
    box(g, 0, 0.06, 0, 2.344, 0.114, 2.631, finish(0x34b4c4), 0.058);
    for (const s of [-1, 1]) {
      box(g, 1.396 * s, 0.258, 0, 0.965, 0.506, 2.244, k.stone, 0.176);
      for (const z of [-1, 1]) cyl(g, 1.161 * s, 0.709, z * 0.756, 0.093, 0.758, brass);
      if (id === 'creek') {
        const a = group(g, 1.094 * s, 0.556, 0);
        a.rotation.z = -s * 1.056;
        box(a, -s * 0.543, 0, 0, 1.075, 0.169, 1.527, k.timber(), 0.042);
        for (let j = 0; j < 4; j++)
          box(a, -s * (0.144 + j * 0.258), 0.095, 0, 0.23, 0.055, 1.46, k.timber(0xbe8751), 0.012);
      }
    }
    if (id === 'creek') {
      const a = group(g, 0, 0.225, 0.667);
      ball(a, 0, 0.211, 0, 0.504, 0.261, 0.589, scarlet);
      box(a, 0, 0.56, 0, 0.632, 0.544, 0.66, ivory, 0.094);
      box(a, 0, 0.838, 0, 0.733, 0.093, 0.783, fir);
      cyl(a, 0.102, 1.049, 0, 0.108, 0.32, brass);
      box(a, 0, 0.567, 0.322, 0.416, 0.207, 0.063, 0x2c5466);
      ring(g, -1.269, 0.744, 0.937, 0.406, 0.083, scarlet);
    } else {
      for (let j = -1; j <= 1; j++) {
        const p = group(g, 0.7 * j, 0.531 + (j === 0 ? 0.363 : 0), 0);
        box(p, 0, 0, 0, 0.649, 0.196, 1.47, [gold, scarlet, lagoon][j + 1]);
        if (id === 'T03') p.rotation.y = 0.45 * j;
      }
      const a = friend(k, g, id === 'H02' ? 'rabbit' : 'bear');
      a.root.position.set(-1.28, 0.515, 0.08);
      a.root.scale.setScalar(0.713);
      if (id === 'T02') box(g, 1.392, 0.855, 0.076, 0.77, 0.71, 0.71, 0xc67929);
    }
  } else if (m === 'tow') {
    const c = pickup(k, g, id === 'D03' ? 0xff9c26 : 0x148887, 0.663, true);
    c.place(-0.375, 0, -2.762);
    box(g, 0.43, 1.368, 0.309, 0.216, 1.349, 0.284, lagoon, 0.074, 0, 0, -0.744);
    const h = hook(k, g);
    h.link.position.set(1.121, 0.956, 0.503);
    pipe(
      g,
      [
        [0.86, 1.813, 0.312],
        [1.089, 1.779, 0.477],
        [1.127, 1.528, 0.503],
      ],
      0.035,
      brass,
    );
    cyl(g, -0.51, 1.624, -0.112, 0.155, 0.251, gold);
  } else if (m === 'wheels') {
    const c = pickup(k, g, id === 'T04' ? gold : 0xc54537, 0.606);
    c.place(0, 0.07, 0.126, 0.226);
    const tyre = k.pickup.getObjectByName('wheel')!.clone();
    tyre.scale.setScalar(id === 'T04' ? 2.069 : 1.692);
    tyre.position.set(0.413, id === 'T04' ? 1 : 0.815, 0.937);
    g.add(tyre);
    const spanner = group(g, -0.72, 1.205, 0.736);
    spanner.rotation.z = 0.486;
    box(spanner, 0, 0, 0, 0.163, 1.655, 0.106, brass);
    ring(spanner, 0, 0.792, 0, 0.251, 0.092, brass);
  } else if (m === 'wash') {
    const tub = finish(0x10847e);
    cyl(g, -0.364, 0.524, 0, 0.726, 1.04, tub, 0, 0, 0, 0.874);
    ring(g, -0.364, 1.048, 0, 0.883, 0.055, brass, PI / 2);
    const p = sponge(k, g);
    p.rotation.z = -0.282;
    p.position.set(-0.408, 1.424, 0.031);
    const shower = sprayer(k, g).g;
    shower.position.set(0.912, 1.282, 0.321);
    shower.rotation.z = -0.323;
    for (let i = 0; i < 8; i++)
      ball(
        g,
        -0.416 + 0.68 * cos(i * 3.94),
        1.014 + 0.144 * sin(i * 3.02),
        0.456,
        0.188,
        0.207,
        0.179,
        i % 2 ? 0xadd9ee : ivory,
      );
    pipe(
      g,
      [
        [1.226, 0.661, 0.355],
        [1.155, 0.073, 0.611],
        [0.034, 0.071, 0.982],
        [-0.115, 0.587, 0.37],
      ],
      0.06,
      0x37756c,
    );
  } else if (m === 'crossing') {
    const s = group(g, -0.862, 0, -0.409);
    cyl(s, 0, 0.633, 0, 0.095, 1.251, 0x433e32);
    box(s, 0, 1.52, 0, 0.629, 1.376, 0.416, 0x263936, 0.15);
    for (let i = 0; i < 2; i++)
      ball(s, 0, 1.25 + i * 0.539, 0.215, 0.221, 0.222, 0.125, i === (id === 'M04' ? 0 : 1) ? (i ? scarlet : 0x35cf6c) : 0x0b1920);
    const d = friend(k, g, 'duck').root;
    d.rotation.y = -0.573;
    d.position.x = 0.434;
    if (id === 'D01') {
      const b = friend(k, g, 'duck').root;
      b.scale.setScalar(0.54);
      b.position.set(1.146, 0.072, 0.557);
    }
    if (id === 'M04') flag(k, g, 0.926, -0.171, 0);
  } else if (m === 'ramp') {
    box(g, -0.173, 0.456, 0.064, 2.527, 0.326, 1.651, id === 'P01' ? 0xd29c51 : 0xcb4f26, 0.062, 0, 0, 0.397);
    box(g, 0.693, 0.319, 0, 0.368, 0.637, 1.168, k.timber());
    const c = pickup(k, g, id === 'P01' ? lagoon : gold, 0.498);
    c.place(0.079, -0.013, 0.074, 0.837);
    c.group.rotation.z = 0.401;
    flag(k, g, -1.329, -0.366);
  } else if (m === 'picnic') {
    const color = id === 'L01' ? fir : 0xc34929;
    box(g, 0, 0.095, 0, 2.43, 0.146, 1.946, color, 0.061);
    for (let i = -3; i <= 3; i++) box(g, i * 0.314, 0.173, 0, 0.063, 0.023, 1.884, ivory, 0);
    if (id === 'C02')
      for (let j = 0; j < 3; j++)
        cyl(g, 0, 0.398 + j * 0.323, 0, 0.852 - j * 0.149, 0.333, j % 2 ? 0xe09a99 : ivory);
    else {
      const bear = friend(k, g, id === 'E02' ? 'rabbit' : 'bear');
      bear.root.position.set(-0.281, 0.164, 0);
      ball(g, 0.741, 0.554, 0.441, 0.384, 0.436, 0.423, id === 'C03' ? gold : scarlet);
      ball(g, 0.886, 1.021, 0.441, 0.261, 0.109, 0.12, fir);
      if (id === 'L01') cyl(g, 0.721, 1.192, -0.385, 0.216, 1.016, 0x4db6e9);
      if (id === 'S03') cyl(g, -0.53, 2.117, 0, 1.09, 0.591, lagoon, 0, 0, 0, 0.057, 9);
    }
  } else if (m === 'light') {
    const c = coach(k, g, 0x304f76, 0.643);
    c.place(-0.2, 0.103, 0.44);
    const a = badge(k, g, -0.818, 2.092, 0, 'moon', gold, 1.35);
    a.rotation.z = 0.537;
    for (let i = 0; i < 3; i++)
      badge(k, g, -0.23 + i * 0.582, 1.699 + 0.418 * sin(i * 2.1), 0.072, 'star', 0xffcc45, 0.436);
    k.halo(g, 1.12, 0.622, 0.985, 0.982, 0xffdf31);
  } else if (m === 'studio') {
    const board = group(g, 0, 1, -0.197);
    board.rotation.x = -0.257;
    box(board, 0, 0, 0, 2.387, 1.663, 0.163, k.timber());
    box(board, 0, 0, 0.081, 2.19, 1.436, 0.055, ivory);
    for (let i = 0; i < 3; i++)
      badge(
        k,
        board,
        (i - 1) * 0.655,
        0.157 * sin(i * 2.3),
        0.126,
        ['star', 'leaf', 'sun'][i] as 'star' | 'leaf' | 'sun',
        [scarlet, lagoon, gold][i],
        0.672,
      );
    if (id === 'A01') box(g, 0, 0.377, 0.464, 0.959, 0.7, 0.499, 0x294e5d);
    if (id === 'A02') {
      const car = pickup(k, g, scarlet, 0.376);
      car.place(0.438, 0.613, 0.311);
    } else
      for (let j = 0; j < 3; j++)
        cyl(g, (j - 1) * 0.559, 0.117, 0.67, 0.226, 0.208, [scarlet, lagoon, gold][j]);
  } else if (id === 'books') {
    for (let s of [-1, 1]) {
      const leaf = group(g, s * 0.68, 0.904, 0);
      leaf.rotation.x = -0.491;
      leaf.rotation.y = s * 0.294;
      box(leaf, 0, 0, 0, 1.413, 1.971, 0.277, 0xc34424);
      box(leaf, 0, 0, 0.138, 1.261, 1.81, 0.215, ivory);
      badge(k, leaf, 0, 0.125, 0.249, s < 0 ? 'star' : 'heart', s < 0 ? gold : scarlet, 0.94);
      for (let j = 0; j < 2; j++)
        box(leaf, 0, -0.456 - j * 0.153, 0.255, 0.6 + 0.253 * j, 0.06, 0.014, k.timber(), 0.006);
    }
  } else if (id === 'back') {
    cottage(k, g, 0, -0.21).scale.setScalar(0.618);
    badge(k, g, 0, 0.897, 1.021, 'arrow', ivory, 0.908).rotation.z = PI;
  } else {
    const c = pickup(k, g, gold, 0.661);
    c.place(0, 0.218, 0.373);
    const a = group(g, -0.81, 1.737, -0.76);
    cyl(a, 0, -0.744, 0, 0.059, 1.612, brass);
    for (let i = 0; i < 4; i++) {
      const wing = group(a);
      wing.rotation.z = i * PI * 0.5 + 0.441;
      box(wing, 0, 0.442, 0, 0.231, 0.774, 0.124, scarlet);
    }
    cyl(a, 0, 0, 0.069, 0.142, 0.126, ivory, PI / 2);
    a.name = 'town-windmill';
  }
  if (id !== 'trail') k.bake(g, true);
  if (!overview && isToy(id)) g.rotation.y += 0.07 * sin(idx * 2.739);
  return g;
}
// Keep one set of overview meshes for quick returns. Each visit gets its own
// input handlers, camera and animations. World.dispose releases GPU allocations.
type Display = {base: T.Group; model: T.Group};
let overviewModels: {region: Region; models: Display[]} | undefined;
let expiry: ReturnType<typeof setTimeout> | undefined;
function forgetOverview() {
  overviewModels = undefined;
}
function display(k: Kit, id: Place, i: number, books: boolean, detail: boolean): Display {
  const base = new T.Group();
  const rig = group(base);
  island(k, base, id, i, books);
  const model = books ? group(rig) : miniature(k, rig, id, i, !detail);
  rig.position.y = books ? 0.058 : 0.069;
  return {base, model};
}

// Warm one island per idle period on the title screen. A quick departure
// cancels remaining work and leaves only complete, reusable meshes. Never
// allocate a background GPU context or retain controls from an earlier trip.
export function prepareOverview() {
  if (overviewModels || typeof requestIdleCallback !== 'function') return;
  let stopped = false;
  let idle: number | undefined;
  let kit: Kit | undefined;
  const region = mapRegion(new URLSearchParams());
  const places = overview(region);
  const models: Display[] = [];
  const stop = () => {
    stopped = true;
    if (idle !== undefined) cancelIdleCallback(idle);
    kit?.dispose(kit.pickup);
    kit = undefined;
    if (models.length && !overviewModels) {
      overviewModels = {region, models};
      expiry = setTimeout(forgetOverview, 20000);
    }
  };
  function next() {
    if (!kit || stopped || document.hidden) return stop();
    const i = models.length;
    try {
      models.push(display(kit, places[i], i, false, false));
    } catch {
      // Normal map entry can retry the unprepared islands.
      return stop();
    }
    if (models.length === places.length) stop();
    else idle = requestIdleCallback(next);
  }
  void workshop(false, true).then(result => {
    kit = result;
    if (stopped) stop();
    else idle = requestIdleCallback(next);
  }, stop);
  return () => { if (!stopped) stop(); };
}

export async function atlas(w: World) {
  const [path, q = ''] = location.hash.split('?');
  const district = getTownPlace(path.split('/')[2] || '');
  const params = new URLSearchParams(q);
  const choice = params.get('area') || '';
  const region = mapRegion(params);
  const station = Object.hasOwn(byStation, choice) ? (choice as Station) : undefined;
  const books = choice === 'shelf';
  const detail = !!district || !!station;
  w.cb.coach(books ? 'shelfMap' : detail ? 'pickPlace' : 'townMap');
  const list: Place[] = district
    ? [...district.activities, ...(district.id === 'studio' ? ['books' as const] : []), 'back']
    : station
      ? [...byStation[station], 'back']
      : overview(region);
  const n = list.length;
  const {k, scene} = w;
  const little = group(scene);
  const reusable = !books && !detail && !w.r.recovery;
  const previous = reusable && overviewModels?.region === region ? overviewModels.models : undefined;
  if (reusable || w.r.recovery) {
    clearTimeout(expiry);
    forgetOverview();
  }
  const entries = list.map((id, i) => {
    const {base, model} = previous?.[i] ?? display(k, id, i, books, detail);
    little.add(base);
    const rotor = model.getObjectByName('town-windmill');
    if (rotor && !w.quiet) w.update((_, dt) => { rotor.rotation.z += dt * 0.447; });
    if (books) {
      const b = storyBooks[i];
      const cover = covers['../../assets/pages/' + b.id + '-0.webp'];
      const front = group(model, 0, 1.177, 0);
      front.rotation.x = -0.529;
      const fabric = [scarlet, fir, 0x175796, 0xdd7520][i % 4];
      k.box(front, 0, 0, -0.132, 3.31, 2.536, 0.142, fabric, 0.061);
      for (let j = 0; j < 4; j++)
        k.box(
          front,
          0,
          0.021,
          0.075 * j - 0.031,
          3.175,
          2.371,
          0.076,
          j % 2 ? 0xffdfac : ivory,
          0.034,
          0,
          0,
          0,
          1,
        );
      k.box(front, 0, 0, 0.28, 3.335, 2.536, 0.123, fabric, 0.055);
      k.box(front, -1.575, 0, 0.042, 0.314, 2.569, 0.696, fabric, 0.143);
      for (const t of [-1, 1]) k.box(front, -1.576, t * 0.83, 0.056, 0.323, 0.077, 0.709, gold, 0.031);
      k.box(front, 0.831, -1.247, 0.143, 0.273, 0.695, 0.052, 0xde3b21, 0.023);
      k.box(front, 0, 0, 0.322, 2.909, 2.283, 0.067, 0xffcc74, 0.033);
      front.rotation.y = 0.178;
      k.bake(front, true);
      if (cover) {
        const map = new T.TextureLoader().load(cover, () => w.invalidate());
        map.colorSpace = T.SRGBColorSpace;
        map.repeat.y = 0.78;
        map.offset.y = 0.11;
        const paint = new T.MeshBasicMaterial({map, toneMapped: false});
        k.put(front, new T.PlaneGeometry(2.761, 2.154), paint, 0, 0, 0.359);
      }
    }
    const caption = books ? storyBooks[i].title : id === 'back' ? '返回'
      : id === 'trail' ? '兜风' : id === 'books' ? '绘本'
      : !detail && isToy(id) ? captions[id] : spoken(id);
    const trigger = () => {
      if (!books && isToy(id)) {
        w.cb.visit(id);
        return;
      }
      if (!books && !detail) audio.island(id, caption);
      else audio.label(caption);
      if (books) {
        window.location.hash = '/stories/' + storyBooks[i].id + '?origin=studio&step=0';
        return;
      }
      if (id === 'books') {
        window.location.hash = areaHref('shelf', w.trip.model);
        return;
      }
      if (id === 'back') {
        w.go('atlas');
        return;
      }
      w.go(id);
    };
    const marker = w.bind({
      id: 'visit-' + (books ? storyBooks[i].id : id),
      label: books ? storyBooks[i].title : spoken(id),
      object: base,
      local: [0, 0.987, 0],
      tap: trigger,
    });
    marker.button.dataset.caption = caption;
    if (!books && isToy(id)) marker.button.dataset.puzzle = earned(id, w.trip.model, 'think') ? 'done' : 'new';
    if (books) marker.button.classList.add('shelf-book');
    if (detail && isToy(id)) {
      const picture = document.createElement('img');
      picture.className = 'map-picture';
      picture.alt = '';
      picture.src = symbolPreview(pictograms[id]);
      marker.button.append(picture);
    }
    if (!books && isToy(id) && earned(id, w.trip.model)) {
      const bonus = earned(id, w.trip.model, 'challenge');
      const flag = document.createElement('span');
      flag.className = 'map-flag' + (bonus ? ' bonus' : '');
      flag.setAttribute('aria-hidden','true');
      marker.button.setAttribute('aria-description', bonus ? '已完成新挑战' : '已通关，点开选新挑战');
      marker.button.append(flag);
    }
    if (marker.button.dataset.caption) {
      const label = document.createElement('span');
      label.className = 'entry-label';
      label.textContent = marker.button.dataset.caption;
      marker.button.append(label);
    }
    return {id, base, model};
  });
  if (reusable) w.hooks.push(() => {
    if (w.gpu.getContext().isContextLost()) return;
    overviewModels = {region, models: entries};
    expiry = setTimeout(forgetOverview, 20000);
  });
  harbourMap(w, entries, detail, books, detail || books ? 'bay' : region.id);
  w.hint = () => (books ? undefined : 'visit-' + entries[Math.floor(w.time / 8) % n].id);
  Object.assign(w.data, {area: books ? 'shelf' : (district?.id ?? station ?? 'town'), region: region.id, places: list});
}
