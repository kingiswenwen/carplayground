import {it, expect, afterEach, vi} from 'vitest';
import {storyBooks} from '../src/domain/story-books';
import {
  routesAfter,
  stopInfo,
  roads,
  stops,
  stopHref,
  replayPages,
  type Stop,
} from '../src/domain/expeditions';
import {lines} from '../src/domain/discovery';
import {activityIdea, lessons} from '../src/domain/learning';
import {activityFor, tickets, type ToyId} from '../src/game/playroom/shelf';
import {narratorFor} from '../src/domain/narrators';
import {pictureClues, huntKey} from '../src/domain/picture-clues';
import {pairIndex, cargoPlan, pattern} from '../src/domain/experiments';
import {makeJump, rollAfterImpact} from '../src/game/valley/ramp';
import {
  addStop,
  finishStop,
  stationNumberFor,
  rememberStop,
  unfinishedStop,
  readRide,
  writeRide,
  resetStoryMoments,
  keepMoment,
  recentMoment,
} from '../src/services/story-moments';
import {saveValue} from '../src/game/valley/trip';

it('每个绘本分支都能作为起点，后两站不重复活动且都能从画面进游戏', () => {
  const branches = storyBooks.flatMap((book) => book.choices.map((c) => c.id));
  expect(branches.sort()).toEqual([...stops].sort());
  const paths = new Set<string>();
  for (const first of stops) {
    const {book, choice} = stopInfo(first);
    expect(stopHref(first, 'pickup')).toContain('/play/' + choice.activity + '?story=' + book.id);
    expect(lines['go-' + first]).toBeTruthy();
    expect(lines['did-' + first]).toBeTruthy();
    const candidatesAfter = (route: {stop: Stop}[]) =>
      new Set([0,1,2,3].flatMap(offset => routesAfter(route, offset)));
    const seconds = candidatesAfter([{stop:first}]);
    expect(seconds.size).toBeGreaterThanOrEqual(2);
    for (const second of seconds) {
      expect(roads[first]).toContain(second);
      const ride = [{stop: first}, {stop: second}];
      const candidates = candidatesAfter(ride);
      expect(candidates.size).toBeGreaterThanOrEqual(2);
      for (const third of candidates) {
        const route = [...ride, {stop: third}];
        expect(new Set(route.map(({stop}) => stopInfo(stop).choice.activity)).size).toBe(3);
        expect(route.filter(({stop}) => stop === 'track' || stop === 'repair').length).toBeLessThan(2);
        expect(routesAfter(route)).toEqual([]);
        expect(replayPages(route).every(({key}) => !!lines[key])).toBe(true);
        paths.add([first, second, third].join('/'));
      }
    }
  }
  expect(paths.size).toBe(178);
  const groups = Array.from({length: 8}, (_, i) => routesAfter([], i*3));
  expect(groups.flat().sort()).toEqual([...stops].sort());
});

it('每张开场图有两处可指认的物件，问题、发现和热区相互对应', () => {
  for (const {id} of storyBooks) {
    expect(pictureClues[id]).toHaveLength(2);
    pictureClues[id].forEach(({ask, found, where: [x, y, width, height]}, index) => {
      expect(lines[huntKey(id, {index, hint: false, found: false})]).toBe(ask);
      expect(lines[huntKey(id, {index, hint: true, found: true})]).toBe(found);
      expect(
        Math.min(x - width / 2, y - height / 2, 100 - x - width / 2, 100 - y - height / 2),
      ).toBeGreaterThanOrEqual(0);
    });
  }
});

it('两种路面的空中轨迹相同，触地后的减速和停点不同', () => {
  for (let pull = 0; pull <= 125; pull++) {
    const a = makeJump(pull, false),
      b = makeJump(pull, true);
    expect(a.air).toBe(b.air);
    expect(a.impact).toBe(b.impact);
    expect(a.coast).toBeGreaterThan(b.coast);
    expect(rollAfterImpact(a, b.coast)).toBeGreaterThan(b.landing);
    for (const run of [a, b]) {
      expect(rollAfterImpact(run, 0)).toBeCloseTo(run.impact);
      const mid = rollAfterImpact(run, run.coast / 2);
      expect(mid - run.impact).toBeGreaterThan(run.landing - mid);
      expect(rollAfterImpact(run, run.coast + 2)).toBeCloseTo(run.landing);
    }
  }
});

it('只有连续两组交替图案才能构成花边，撤回后按现有图案重新判断', () => {
  const stamp = (shape: 'flower' | 'star' | 'sun') => ({shape});
  const a = stamp('flower'),
    b = stamp('star'),
    c = stamp('sun');
  expect(pattern([]).length).toBe(0);
  expect(pattern([a, a, a, a]).length).toBe(1);
  expect(pattern([a, b, c, b])).toEqual({length: 3, next: 'sun'});
  expect(pattern([c, a, b, a, b])).toEqual({length: 4, next: 'flower'});
  expect(pattern([c, a, b, a])).toEqual({length: 3, next: 'star'});
});

it('重玩时轮胎和车棚始终能一一匹配。配货始终有干扰项，选玩伴没有标准答案', () => {
  for (let round = 0; round < 12; round++) {
    const pair = [pairIndex(0, round), pairIndex(1, round)];
    expect(pair[0]).not.toBe(pair[1]);
    expect(pair[pair[1]]).toBe(1);
    expect(pairIndex(0, round + 1)).not.toBe(pair[0]);
    for (const id of ['C02', 'E02', 'L01', 'S03', 'H01']) {
      const plan = cargoPlan(id, false, round);
      expect(plan.items.length).toBe(plan.capacity + 1);
      expect(plan.wanted.every((v) => plan.items.includes(v))).toBe(true);
      expect(new Set(plan.items).size).toBe(plan.items.length);
    }
    expect(cargoPlan('C02', true, round).wanted).toEqual(['bag']);
    expect(cargoPlan('C03', false, round)).toMatchObject({wanted: [], capacity: 1});
  }
});

it('家长记录能区分调度入口、花圃和送蛋糕，不对探索次数作掌握判断', () => {
  for (const id of Object.keys(tickets) as ToyId[]) {
    expect(lessons[id].tryAtHome.length).toBeGreaterThan(12);
    expect(activityIdea(id).skill).toBeTruthy();
  }
  expect(activityIdea('C02', 'ST09').title).not.toBe(activityIdea('C02').title);
  expect(activityFor('D01')).toBe('E03');
  expect(activityFor('D03')).toBe('L02');
});

it('旧音色设置可以读取，新设置优先用于故事', () => {
  expect(narratorFor({voice: 'male'})).toBe('Uncle_fu');
  expect(narratorFor({voice: 'female'})).toBe('Serena');
  expect(narratorFor({voice: 'male', narrator: 'Vivian'})).toBe('Vivian');
});

function memory() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    key: (i: number) => [...store.keys()][i],
    get length() {
      return store.size;
    },
  };
}
afterEach(() => {
  resetStoryMoments();
  vi.unstubAllGlobals();
});
it('故事接龙只允许真实的下一站，不被重复点击或损坏的存档打乱', () => {
  vi.stubGlobal('localStorage', memory());
  vi.stubGlobal('sessionStorage', memory());
  const take = (stop: Stop) => addStop({stop});
  take('crossing');
  take('crossing');
  take('winch');
  expect(readRide()).toEqual([{stop: 'crossing'}]);
  take('backpack');
  take('guests');
  take('bank');
  expect(readRide().map((v) => v.stop)).toEqual(['crossing', 'backpack', 'guests']);
  keepMoment({stop: 'ink', fact: 'firstRed'});
  expect(recentMoment('ink')?.fact).toBe('firstRed');
  resetStoryMoments();
  expect(readRide()).toEqual([]);
  expect(recentMoment('ink')).toBeUndefined();
  saveValue('story-ride', [{stop: 'bank', photo: 'https://example.org/a.png'}]);
  expect(readRide()).toEqual([]);
});
it('浏览器不允许存储时，当前会话仍能接着编故事', () => {
  vi.stubGlobal('localStorage', undefined);
  vi.stubGlobal('sessionStorage', undefined);
  writeRide([{stop: 'ribbon'}]);
  addStop({stop: 'photo'});
  expect(readRide().length).toBe(2);
});

it('所有接龙任务都可中断再继续，完成后再补照片不重复计站', () => {
  vi.stubGlobal('localStorage', memory());
  for (const first of stops) {
    writeRide([]);
    const second = routesAfter([{stop:first}])[0];
    const third = routesAfter([{stop:first},{stop:second}])[0];
    for (const [index, stop] of [first,second,third].entries()) {
      expect(stationNumberFor(stop)).toBe(index+1);
      rememberStop(stop);
      expect(unfinishedStop(readRide())).toBe(stop);
      expect(readRide()).toHaveLength(index);
      finishStop({stop});
      expect(unfinishedStop(readRide())).toBeUndefined();
      finishStop({stop,photo:'data:image/jpeg;base64,YQ=='});
      expect(readRide()).toHaveLength(index+1);
      expect(stationNumberFor(stop)).toBe(index+1);
      expect(readRide().at(-1)?.photo).toBe('data:image/jpeg;base64,YQ==');
    }
  }
});
it('接龙拒绝损坏或越站的未完成任务，重新编故事会清理续玩入口', () => {
  vi.stubGlobal('localStorage', memory());
  writeRide([{stop:'backpack'}]);
  rememberStop('crossing');
  writeRide([]);
  expect(unfinishedStop(readRide())).toBeUndefined();
  writeRide([{stop:'backpack'}]);
  saveValue('story-ride-current','beam');
  expect(unfinishedStop(readRide())).toBeUndefined();
  saveValue('story-ride-current','bad-stop');
  expect(unfinishedStop(readRide())).toBeUndefined();
});
