import {readFileSync} from 'node:fs';
import {describe, expect, it, vi, afterEach} from 'vitest';
import {NodeIO} from '@gltf-transform/core';
import {KHRMaterialsClearcoat} from '@gltf-transform/extensions';
import {tickets, type ToyId, jumpDistance} from '../src/game/playroom/shelf';
import {townPlaces} from '../src/domain/town';
import {storyBooks} from '../src/domain/story-books';
import {
  opening,
  JOINT,
  ARM,
  CLEAR,
  safeCar,
  safeBoat,
  safeHeight,
  boardInUse,
  continuousDeck,
  floating,
} from '../src/game/valley/traffic';
import {parkingStop, road, sill, touching, touchesWall} from '../src/game/valley/parking-lot';
import {rollForward} from '../src/game/valley/driving';
import {scrub, stations} from '../src/game/valley/stains';
import {trailClear} from '../src/game/valley/trail';
import {readDeck} from '../src/game/valley/planks';
import {makeJump} from '../src/game/valley/ramp';
import {advanceFrame} from '../src/game/valley/world';
import {byStation} from '../src/game/valley/atlas';
import {
  clearValleyProgress,
  commit,
  factoryPaint,
  href,
  key,
  readTrip,
  routeToValley,
  savePaint,
} from '../src/game/valley/trip';
import {paintColor} from '../src/domain/showroom-paint';
import {paintedPreview, updatePreview} from '../src/domain/paint-preview';
import {backupSchema} from '../src/services/backup';
import {defaultSettings} from '../src/services/storage';

describe('Shared spatial rules', () => {
  it('preserves ordinary frames and bounds catch-up work after a slow frame', () => {
    const steps: number[] = [];
    advanceFrame(1 / 60, (dt) => steps.push(dt));
    expect(steps).toEqual([1 / 60]);
    steps.length = 0;
    advanceFrame(0.2, (dt) => steps.push(dt));
    expect(steps).toHaveLength(4);
    expect(steps.reduce((a, b) => a + b, 0)).toBeCloseTo(0.2);
    expect(Math.max(...steps)).toBeLessThanOrEqual(0.056);
    steps.length = 0;
    advanceFrame(60, (dt) => steps.push(dt));
    expect(steps).toEqual([0.056, 0.056, 0.056, 0.056]);
  });
  it('bounds slow automatic driving while preserving the collision step', () => {
    const steps: number[] = [];
    advanceFrame(5, dt => steps.push(dt), true);
    expect(steps).toHaveLength(10);
    expect(Math.max(...steps)).toBeLessThanOrEqual(0.0561);
    expect(steps.reduce((total, dt) => total + dt, 0)).toBeCloseTo(0.56);
  });
  const empty = {car: -5.6, boat: -3.5, degree: 0, reach: 1.99};
  it('keeps both bridge leaves clear during the entire sweep', () => {
    expect(CLEAR).toBe(62);
    expect(JOINT * 2 - ARM * 2).toBeCloseTo(0.05);
    for (let i = 0; i <= 720; i++) expect(opening(i / 10)).toBeGreaterThan(0.014);
    expect(opening(CLEAR)).toBeGreaterThan(2.51);
  });
  it('interlocks the car, boat and handwheel in both directions', () => {
    for (const dir of [-1, 1]) {
      for (let theta = 0; theta <= 72; theta++) {
        const s = {...empty, car: 5.6 * dir, boat: 3.5 * dir, degree: theta};
        expect(safeHeight(s, theta)).toBe(theta);
        expect(safeCar(s, -dir * 5.69) * dir).toBeCloseTo(theta === 0 ? -5.69 : 5.04);
        expect(safeBoat(s, -dir * 3.5) * dir).toBeCloseTo(theta < CLEAR ? 2.796 : -3.5);
      }
      for (const car of [0, 2.9 * dir, 4.86 * dir]) {
        const s = {...empty, car};
        expect(safeHeight(s, 72)).toBe(0);
        expect(safeBoat(s, 4)).toBeLessThan(-2.71);
      }
      const s = {...empty, boat: 2.61 * dir, degree: 72};
      expect(floating(s.boat)).toBe(true);
      expect(safeHeight(s, 0)).toBe(CLEAR);
      expect(safeHeight({...s, boat: dir * 2.79}, 0)).toBe(0);
    }
  });
  it('prevents jumping a gap when moving fast, also on the return drive', () => {
    for (const sign of [1, -1]) {
      const start = -sign * 5.69,
        goal = -start;
      for (let bits = 0; bits < 8; bits++) {
        const board = [0, 1, 2].map((i) => (bits & (1 << i) ? i : -1));
        const gap = (sign === 1 ? board : board.slice().reverse()).indexOf(-1);
        const result = continuousDeck(board, start, goal, 1.01);
        const expected = gap < 0 ? goal : sign * (-JOINT + (gap * 2 * JOINT) / 3 - 1.055);
        expect(result).toBeCloseTo(expected);
        expect(continuousDeck(board, result, goal, 1.01)).toBeCloseTo(expected);
      }
    }
  });
  it('does not restore duplicate or unknown planks and never removes a loaded plank', () => {
    expect(readDeck(['0', 1, 1])).toEqual([-1, 1, -1]);
    expect(readDeck([0, 2, 1, 4])).toEqual([0, 2, 1]);
    expect(readDeck({})).toEqual([-1, -1, -1]);
    expect(boardInUse(0, -1.91, 1.79)).toBe(true);
    expect(boardInUse(2, -1.91, 1.79)).toBe(false);
  });
  it('will not clean dry dirt or count any spot twice', () => {
    expect(scrub(0, false)).toBe(1);
    expect(scrub(1, false)).toBe(1);
    expect(scrub(0, true)).toBe(2);
    expect(scrub(1, true)).toBe(2);
    expect(scrub(2, true)).toBe(2);
    expect(scrub(2, false)).toBe(3);
    expect(scrub(3, true)).toBe(3);
    expect(scrub(3, false)).toBe(3);
  });
  it('preserves the two road materials and the pull response for every travel amount', () => {
    for (let force = 0; force <= 125; force++) {
      const a = makeJump(force, false),
        b = makeJump(force, true);
      expect(a.landing).toBeGreaterThan(b.landing);
      expect(a.landing).toBeCloseTo(-1.78 + 0.0201 * jumpDistance(force, false));
      if (force) expect(a.landing).toBeGreaterThan(makeJump(force - 1, false).landing);
    }
  });
  it('can enter the rinse arch but cannot drive over the flower bed or its pillars', () => {
    expect(trailClear(-0.7, -0.26, 1)).toBe(false);
    const x = 7.119 * Math.cos(0.538),
      z = 4.985 * Math.sin(0.538);
    expect(trailClear(x, z, 0.762)).toBe(true);
    expect(trailClear(x + Math.sin(0.762) * 1.926, z + Math.cos(0.762) * 1.926, 0.762)).toBe(false);
  });
});
describe('Garage swept paths', () => {
  it('follows both driveways without a collision, for the pickup and bus', () => {
    const partner = {length: 3.94 * 0.854, width: 2.165 * 0.854};
    for (const large of [true, false]) {
      const dimensions = [
        large ? {length: 5.21 * 0.795, width: 2.165 * 0.795} : {length: 4.18 * 0.825, width: 2.24 * 0.825},
        partner,
      ];
      for (const i of [0, 1])
        for (const j of [0, 1]) {
          const stop = parkingStop(large ? 1.328 : 1.04, 0.405, large ? 6.15 : 5.248);
          const path = road(i, j, stop),
            parked = road(1 - i, 1 - i, stop);
          expect(path.at(path.length).z).toBeCloseTo(stop);
          expect(path.at(path.length).yaw).toBeCloseTo(Math.PI / 2);
          const waiting = {...parked.at(0), ...dimensions[1 - i]};
          let clear = true;
          for (let d = 0; d < path.length; d += 0.024) {
            const q = {...path.at(d), ...dimensions[i]};
            clear &&= !touchesWall(q) && !touching(q, waiting);
          }
          expect(clear).toBe(true);
        }
    }
  });
  it('leaves the front axle touching the near side of the wheel stop', () => {
    const z = parkingStop(1.1, 0.42, 5.248),
      delta = z - 1.1 - (sill - 5.248 + 0.964 + 0.155);
    expect(Math.hypot(delta, 0.42 - 0.24)).toBeCloseTo(0.42);
    expect(
      touching({x: -2, z: 0, yaw: 0, width: 2, length: 4}, {x: 0, z: 1, yaw: 0.8, width: 2, length: 3}),
    ).toBe(true);
  });
});
describe('Content, resource and storage contracts', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('offers the entire existing set once on the map, including story branches', () => {
    const ids = (Object.keys(tickets) as ToyId[]).sort();
    expect(ids.length).toBe(30);
    expect(Object.values(byStation).flat().sort()).toEqual(ids);
    for (const [name, ids] of Object.entries(byStation))
      for (const id of ids) expect(tickets[id].station).toBe(name);
    for (const id of ids) expect(routeToValley(href(id, 'pickup').slice(1).split('?')[0])).toBe(id);
    for (const x of townPlaces) expect(routeToValley('/explore/' + x.id)).toBe('atlas');
    for (const x of storyBooks.flatMap((b) => b.choices)) expect(ids).toContain(x.activity);
    expect(routeToValley('/play/dispatch')).toBe('D01');
    expect(routeToValley('/play/__proto__')).toBeUndefined();
    expect(routeToValley('/parent')).toBeUndefined();
  });
  it('loads three independent articulated assemblies from the Sculta pickup', async () => {
    const glb = await new NodeIO()
      .registerExtensions([KHRMaterialsClearcoat])
      .readBinary(readFileSync('src/game/valley/assets/pickup.glb'));
    const nodes = glb.getRoot().listNodes();
    expect(nodes.map((n) => n.getName()).sort()).toEqual(['bed', 'shell', 'wheel']);
    expect(glb.getRoot().listTextures()).toHaveLength(0);
    const mesh = nodes.find((n) => n.getName() === 'wheel')!.getMesh()!;
    const extent = mesh.listPrimitives().map((p) => p.getAttribute('POSITION')!.getMax([])[1]);
    expect(Math.max(...extent)).toBeCloseTo(0.486, 2);
  });
  it('keeps the mobile island fleet light without changing the full-size vehicle rigs', async () => {
    const bytes = readFileSync('src/game/valley/assets/island-cars.glb');
    expect(bytes.byteLength).toBeLessThan(512 * 1024);
    const asset = await new NodeIO().registerExtensions([KHRMaterialsClearcoat]).readBinary(bytes);
    const children = asset.getRoot().listNodes();
    expect(children.map((n) => n.getName()).sort()).toEqual(['Coach', 'Shuttle', 'bed', 'shell', 'wheel']);
    const parts = (key: string) =>
      children
        .find((n) => n.getName() === key)!
        .getMesh()!
        .listPrimitives();
    const faces = (key: string) => parts(key).reduce((sum, p) => sum + p.getIndices()!.getCount() / 3, 0);
    expect(faces('shell') + faces('bed') + 4 * faces('wheel')).toBeLessThan(12000);
    const tyre = parts('wheel').filter((p) => p.getMaterial()?.getName() === 'Rubber');
    expect(Math.max(...tyre.map((p) => p.getAttribute('POSITION')!.getMax([])[1]))).toBeCloseTo(0.486, 1);
    expect(Math.min(...tyre.map((p) => p.getAttribute('POSITION')!.getMin([])[1]))).toBeCloseTo(-0.486, 1);
  });
  it('keeps paint with the chosen car, and an explicit reset touches only valley data', () => {
    const db = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      get length() {
        return db.size;
      },
      key: (i: number) => Array.from(db.keys())[i],
      getItem: (key: string) => db.get(key) ?? null,
      setItem: (key: string, v: string) => db.set(key, v),
      removeItem: (key: string) => db.delete(key),
    });
    db.set('unrelated', 'hello');
    const coat = {...paintColor('#3798e8'), finish: 'gloss' as const};
    savePaint('CAR01', coat);
    const image = 'data:image/webp;base64,UklGRjIAAAA=';
    const stale = {tag: '#3798e8/gloss', image};
    db.set(key + '/badge/v1/CAR01', JSON.stringify(stale));
    expect(paintedPreview('CAR01')).toBeUndefined();
    db.set(key + '/badge/v1/CAR01', JSON.stringify({...stale, model: 'earlier-mesh'}));
    expect(paintedPreview('CAR01')).toBeUndefined();
    expect(factoryPaint('CAR01')).toEqual(coat);
    updatePreview('CAR01', '#3798e8/gloss', image);
    expect(paintedPreview('CAR01')).toBe(image);
    expect(paintedPreview('CAR03')).toBeUndefined();
    savePaint('CAR01', {...coat, finish: 'matte'});
    updatePreview('CAR01', '#3798e8/gloss', image);
    expect(paintedPreview('CAR01')).toBeUndefined();
    updatePreview('CAR01', '#3798e8/matte', 'https://example.invalid/red.png');
    expect(paintedPreview('CAR01')).toBeUndefined();
    updatePreview('CAR01', '#3798e8/matte', image);
    savePaint('CAR01', null);
    updatePreview('CAR01', '');
    savePaint('CAR01', coat);
    expect(paintedPreview('CAR01')).toBeUndefined();
    const ride = readTrip('CAR01');
    ride.mud = 1;
    commit(ride);
    expect(readTrip().color).toBe(0x3798e8);
    expect(readTrip('pickup').color).toBe(0xffb119);
    expect(readTrip().mud).toBe(1);
    expect(readTrip('pickup').mud).toBe(0);
    db.set(key + '/coat/CAR03', '{"finish":"bad"}');
    expect(factoryPaint('CAR03')).toBeNull();
    clearValleyProgress();
    expect(Array.from(db.entries())).toEqual([['unrelated', 'hello']]);
  });
  it('round-trips drawings and limits saved print types to local images', () => {
    const base = {
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      profile: {id: 'default', nickname: ''},
      settings: defaultSettings,
      favorites: [],
      recent: [],
      sessions: [],
      storyProgress: [],
      observations: [],
    };
    const creation = {
      kind: 'poster',
      version: 1,
      caption: 'photo',
      carId: 'CAR01',
      id: 'local-print',
      background: '#ffeecc',
      marks: [],
      createdAt: base.exportedAt,
    };
    expect(backupSchema.safeParse({...base, creations: [creation]}).success).toBe(true);
    expect(
      backupSchema.safeParse({...base, creations: [{...creation, proof: 'https://invalid.test/unsafe.svg'}]})
        .success,
    ).toBe(false);
    expect(
      backupSchema.safeParse({
        ...base,
        creations: [{...creation, proof: 'data:image/jpeg;base64,/9j/AA==', truck: true}],
      }).success,
    ).toBe(true);
  });
});

describe('Harbour launch and controls', () => {
  it('keeps arrival separate from travel, including native entry points', () => {
    expect(routeToValley('/explore')).toBe('welcome');
    expect(routeToValley('/explore/fork')).toBe('fork');
    expect(href('welcome', 'pickup')).toBe('#/explore?car=pickup');
    expect(href('fork', 'CAR10')).toBe('#/explore/fork?car=CAR10');
    // The motor hall belongs to the full-resolution collection, never a separate 3D menu.
    expect(href('motors', 'CAR160')).toBe('#/explore/motors?car=CAR160');
    expect(routeToValley('/explore/motors')).toBeUndefined();
  });
  it('reverses steering while backing up and releases the drive exactly at the pedal edge', () => {
    const start = {x: 0, z: 0, yaw: 0, speed: 0, wheel: 0};
    const forward = rollForward(start, {steer: 1, pedal: 1}, 1.03, 0.05);
    const back = rollForward(start, {steer: 1, pedal: -1}, 1.03, 0.05);
    expect(forward.x).toBeGreaterThan(0);
    expect(back.x).toBeLessThan(0);
    expect(forward.yaw).toBeLessThan(0);
    expect(back.yaw).toBeGreaterThan(0);
    expect(rollForward(forward, {steer: -1, pedal: 0}, 1.03, 0.05)).toMatchObject({
      speed: 0,
      x: forward.x,
      z: forward.z,
      yaw: forward.yaw,
    });
    expect(rollForward(start, {steer: 1, pedal: 0}, 1.03, 0.05).yaw).toBe(0);
  });
  it('covers both sides, nose, rear and roof with twelve independently washable contacts', () => {
    expect(stations).toHaveLength(12);
    const panels = stations.map((v) => v.slice(-3).join(','));
    for (const outward of ['0,0,1', '0,0,-1', '1,0,0', '-1,0,0', '0,1,0']) {
      expect(panels.filter((v) => v === outward).length).toBeGreaterThanOrEqual(2);
    }
    for (const [x, y, z, u, v, w] of stations) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
      expect(z).toBeGreaterThanOrEqual(0);
      expect(z).toBeLessThanOrEqual(1);
      expect(u * u + v * v + w * w).toBe(1);
    }
  });
  it.each([
    ['transit', ['Coach', 'Shuttle']],
    [
      'harbour',
      [
        'Balloon',
        'Beacon',
        'Bench',
        'Chest',
        'Cone',
        'Flowerpot',
        'Lantern',
        'Life',
        'Locker',
        'Pail',
        'Pump',
        'Stop',
        'Suitcase',
        'Surf',
        'Tyre',
        'Valve',
        'Wing',
        'Basket',
      ],
    ],
  ] as const)('ships the correct, independently addressable %s geometry', async (asset, parts) => {
    const doc = await new NodeIO()
      .registerExtensions([KHRMaterialsClearcoat])
      .readBinary(readFileSync('src/game/valley/assets/' + asset + '.glb'));
    const root = doc.getRoot();
    expect(
      root
        .listNodes()
        .map((n) => n.getName())
        .sort(),
    ).toEqual([...parts].sort());
    for (const node of root.listNodes()) {
      const list = node.getMesh()!.listPrimitives();
      expect(list.length).toBeGreaterThan(1);
      for (const p of list) {
        expect(p.getAttribute('POSITION')!.getCount()).toBeGreaterThan(4);
        expect(p.getAttribute('NORMAL')!.getCount()).toBe(p.getAttribute('POSITION')!.getCount());
        expect(p.getIndices()!.getCount() % 3).toBe(0);
      }
    }
    if (asset === 'transit') {
      for (const node of root.listNodes()) {
        const mesh = node.getMesh()!;
        const materials = mesh.listPrimitives().map((p) => p.getMaterial()!.getName());
        for (const name of ['Lens', 'Rear', 'CoachGlass', 'Sunburst']) expect(materials).toContain(name);
        const maxY = Math.max(...mesh.listPrimitives().map((p) => p.getAttribute('POSITION')!.getMax([])[1]));
        expect(maxY).toBeLessThan(2.332);
      }
    }
  });
});
