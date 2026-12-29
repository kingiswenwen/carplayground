import {describe, expect, it} from 'vitest';
import {Vector3} from 'three';
import {deliveryOrder} from '../src/game/valley/cargo';
import {picnic} from '../src/game/valley/picnic';
import {plankPattern, planks, turnLinkedRoad} from '../src/game/valley/planks';
import type {Gesture, World} from '../src/game/valley/world';
import {saveValue} from '../src/game/valley/trip';
import {scene} from './valley-harness';

// Check the same projected centre points that a child can tap in portrait.
function checkTargets(w: World) {
  for (const [name, item] of w.events) {
    if (item.enabled && !item.enabled()) continue;
    const p = w.screen(item.object, item.local);
    expect(Math.min(p.x, p.y, w.width - p.x, w.height - p.y), name).toBeGreaterThan(22);
    expect(w['pick'](p)?.id, name).toBe(name);
  }
}

describe('按清单配送', () => {
  it.each(['E02', 'C02', 'C03', 'H01', 'L01', 'S03'] as const)('%s 按图装齐两件才能出发', async id => {
    const {items, wanted} = deliveryOrder(id, 0);
    const {w, tap, wait} = await scene(id, picnic);
    wait(0.8);
    checkTargets(w);
    const [first, second] = wanted.map(item => 'cargo' + items.indexOf(item));
    if (id === 'S03') {
      tap(first);
      expect(w.hint!()).toBe('umbrella');
      tap('umbrella');
    }
    tap(second);
    tap('cargo' + items.findIndex(item => !wanted.includes(item)));
    wait(0.5);
    expect(w.data.cargo).toEqual([0, 0, 0]);
    tap(first);
    tap('car');
    wait(2);
    expect(w.data.arrived).toBe(false);
    tap(second);
    tap('car');
    wait(2);
    checkTargets(w);
    expect(w.data.arrived).toBe(true);
    if (id === 'H01' || id === 'L01') {
      tap(first);
      wait(0.5);
      expect(w.data.delivered).toBe(0);
      tap(second);
      wait(0.5);
      expect(w.data.delivered).toBe(1);
      expect(w.finished).toBe(false);
    }
    tap('mat');
    wait(1);
    expect(w.cb.done).toHaveBeenCalledOnce();
  });

  it('换一轮装车顺序，取下一件后刷新仍要继续卸货', async () => {
    saveValue('places/H01/challenge/pickup', {round: 1});
    const trip = await scene('H01', picnic);
    trip.tap(trip.w.hint!()!);
    trip.tap(trip.w.hint!()!);
    trip.tap('car');
    trip.wait(2);
    trip.tap(trip.w.hint!()!);
    trip.w.save();
    const resumed = await scene('H01', picnic);
    resumed.wait(1);
    expect(resumed.w.data.delivered).toBe(1);
    expect(resumed.w.finished).toBe(false);
    resumed.tap(resumed.w.hint!()!);
    resumed.wait(1);
    expect(resumed.w.cb.done).toHaveBeenCalledOnce();
  });
});

describe('溪谷搭桥挑战', () => {
  it('六种图案顺序，放错桥板会退回', async () => {
    expect(new Set(Array.from({length: 6}, (_, i) => plankPattern(i).join())).size).toBe(6);
    const {w, tap, wait} = await scene('T02', planks);
    wait(0.8);
    checkTargets(w);
    tap('board0');
    wait(0.2);
    expect(w.data.slots).toEqual([-1, -1, -1]);
    for (const i of plankPattern(0)) {
      tap('board' + i);
      wait(0.2);
    }
    tap('car');
    wait(4);
    expect(w.cb.done).toHaveBeenCalledOnce();
  });

  it('联动路块的八种状态都能从第一处缺口开始解开', async () => {
    for (let mask = 0; mask < 8; mask++) {
      let slots = [0, 1, 2].map(i => mask & (1 << i) ? i : -1);
      for (let i = 0; i < 3 && slots.includes(-1); i++) slots = turnLinkedRoad(slots, slots.indexOf(-1));
      expect(slots).toEqual([0, 1, 2]);
    }
    const {w, tap, wait} = await scene('T03', planks);
    wait(0.8);
    checkTargets(w);
    tap('board0');
    wait(0.2);
    expect(w.data.slots).toEqual([0, -1, 2]);
    tap('car');
    wait(4);
    expect(w.finished).toBe(false);
    tap(w.hint!()!);
    wait(0.2);
    tap(w.hint!()!);
    wait(0.2);
    expect(w.data.slots).toEqual([0, 1, 2]);
    tap('car');
    wait(4);
    expect(w.cb.done).toHaveBeenCalledOnce();
  });

  it.each([false, true])('搭桥后接小熊回家只在挑战中必需，挑战模式 %s', async challenge => {
    const {w, tap, wait} = await scene('H02', planks, challenge);
    for (let i = 0; i < 3; i++) {
      tap(w.hint!()!);
      wait(0.2);
    }
    tap('car');
    wait(4);
    if (!challenge) {
      expect(w.cb.done).toHaveBeenCalledOnce();
      return;
    }
    expect(w.finished).toBe(false);
    checkTargets(w);
    tap('bear');
    wait(1);
    w.save();
    const resumed = await scene('H02', planks);
    resumed.wait(0.2);
    expect(resumed.w.data.riding).toBe(true);
    resumed.tap('car');
    resumed.wait(4);
    expect(resumed.w.cb.done).toHaveBeenCalledOnce();
  });

  it('竖屏下快速划向出发岸也能送小熊回去', async () => {
    saveValue('places/H02/challenge/pickup', {slots: [0, 1, 2], x: 5.69, bear: true});
    const {w, wait} = await scene('H02', planks);
    wait(0.2);
    const car = w.events.get('car')!;
    const first = w.worldToScreen(new Vector3(5.69, 0, 0));
    const p = w.worldToScreen(new Vector3(4, 0, 0));
    const swipe = {first, p, drag: true} as Gesture;
    car.down!(swipe);
    car.move!(swipe);
    car.up!(swipe, false);
    wait(4);
    expect(w.cb.done).toHaveBeenCalledOnce();
  });
});
