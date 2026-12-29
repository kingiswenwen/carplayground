import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {tickets} from '../src/game/playroom/shelf';
import {award, captions, challenges, earned, mapRegion, nextStop, regionFor, regionHref, regions, totals} from '../src/game/valley/regions';
import {readTrip, saveValue} from '../src/game/valley/trip';
import {puzzles} from '../src/game/valley/think-puzzles';

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => store.get(name) ?? null,
    setItem: (name: string, value: string) => store.set(name, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

it('三条路线各十站，不跨年龄自动跳关，全部可玩、可答题、可挑战', () => {
  expect(regions.flatMap(region => region.stops).sort()).toEqual(Object.keys(tickets).sort());
  for (const area of regions) {
    expect(area.stops).toHaveLength(10);
    area.stops.forEach((id, i) => {
      expect(regionFor(id)).toBe(area);
      expect(nextStop(id)).toBe(area.stops[i+1]);
      expect(captions[id]).toBeTruthy();
      expect(challenges[id]).toBeTruthy();
      expect(puzzles[id].alternatives).toHaveLength(area.id === 'isle' ? 2 : 1);
    });
  }
});
it('首次从发现湾出发，记住板块，优先使用有效分享地址', () => {
  const empty = new URLSearchParams();
  expect(mapRegion(empty)).toBe(regions[0]);
  saveValue('region', 'port');
  expect(mapRegion(empty)).toBe(regions[1]);
  expect(mapRegion(new URLSearchParams(regionHref(regions[2], 'CAR10').split('?')[1]))).toBe(regions[2]);
  saveValue('region', {});
  expect(mapRegion(empty)).toBe(regions[0]);
});
it('不重计重复通关，思考题和新挑战独立计数，旧现场只识别当前车型', () => {
  saveValue('places/H03/town/CAR10', {solved:true});
  expect(earned('H03', 'pickup')).toBe(false);
  expect(earned('H03', 'CAR10')).toBe(true);
  award('M01', 'flag');
  award('M01', 'flag');
  award('M01', 'challenge');
  award('M02', 'think');
  expect(totals(regions[0], 'CAR10')).toEqual({flag:2, challenge:1, think:1});
  expect(totals(regions[1], 'CAR10')).toEqual({flag:0, challenge:0, think:0});
  saveValue('trip', {model:'pickup', next:'M01', challenge:true});
  expect(readTrip()).toMatchObject({next:'M01', challenge:true});
});
