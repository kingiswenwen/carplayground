import {describe, expect, it} from 'vitest';
import {parking} from '../src/game/valley/parking';
import {workshopGame} from '../src/game/valley/pit';
import {crossing} from '../src/game/valley/crossing';
import {saveValue} from '../src/game/valley/trip';
import type {Gesture} from '../src/game/valley/world';
import {scene} from './valley-harness';

describe('按顺序完成小镇挑战', () => {
  it.each(['M01', 'M03', 'L03', 'E01', 'D02'] as const)('%s 先点车或先点门都要按次序入库', async (id) => {
    const {w, tap, wait} = await scene(id, parking);
    const first = id === 'M01' || id === 'D02' ? 1 : 0;
    const last = 1 - first;
    tap('vehicle' + last);
    tap('bay' + last);
    wait(4);
    expect(w.data.parked).toEqual([false, false]);
    tap('bay' + first);
    tap('vehicle' + first);
    wait(4);
    expect(w.hint!()).toBe('vehicle' + last);
    tap('vehicle' + last);
    tap('bay' + last);
    wait(4);
    expect(w.cb.done).toHaveBeenCalledOnce();
  });

  it('点滚筒、车位和车身都按同一顺序画白线', async () => {
    const {w, tap, wait} = await scene('M02', parking);
    tap('space0');
    tap('roller2');
    tap('paintcar0');
    wait(4);
    expect(w.data.parked).toEqual([false, false, false]);
    for (const control of ['space1', 'paintcar2', 'roller0']) {
      tap(control);
      wait(4);
    }
    expect(w.cb.done).toHaveBeenCalledOnce();
  });

  it.each(['T01', 'T04'] as const)('%s 换一只轮胎后可以续玩，按顺序装好两只后还要试跑', async (id) => {
    const {w, tap, wait} = await scene(id, workshopGame);
    const first = id === 'T01' ? 1 : 0;
    const last = 1 - first;
    tap('tire' + first);
    tap('axle' + last);
    expect(w.captureState!().mounted).toEqual([-1, -1]);
    tap('axle' + first);
    tap('tire' + last);
    wait(2);
    w.save();
    const resumed = await scene(id, workshopGame);
    resumed.tap('tire' + first);
    resumed.tap('axle' + last);
    expect(resumed.w.hint!()).toBe('test');
    resumed.tap('test');
    resumed.wait(4);
    expect(resumed.w.cb.done).toHaveBeenCalledOnce();
  });

  it('先停车再按提示护送小鸭，重进后接着送下一只', async () => {
    const {w, tap, wait} = await scene('D01', crossing);
    tap('duck1');
    tap('signal');
    wait(3);
    expect(w.data.crossed).toBe(0);
    tap('cross0');
    wait(2);
    tap('duck0');
    tap('signal');
    wait(3);
    expect(w.data.crossed).toBe(0);
    tap('duck1');
    wait(3);
    w.save();
    const resumed = await scene('D01', crossing);
    expect(resumed.w.hint!()).toBe('duck0');
    for (const id of ['duck0', 'duck2', 'signal']) {
      resumed.tap(id);
      resumed.wait(3);
    }
    expect(resumed.w.cb.done).toHaveBeenCalledOnce();
  });

  it('拖动小鸭同样需要先停车和按顺序过街', async () => {
    const {w, tap, wait} = await scene('E03', crossing);
    const drag = (index: number) => {
      const duck = w.events.get('duck' + index)!;
      const event = {drag: true, p: w.screen(w.scene, [0, 0, 4.785])} as Gesture;
      duck.down!(event);
      duck.move!(event);
      duck.up!(event, false);
      wait(0.2);
    };
    drag(0);
    expect(w.data.crossed).toBe(0);
    tap('cross0');
    wait(1);
    drag(2);
    expect(w.data.crossed).toBe(0);
    for (const i of [0, 1, 2]) drag(i);
    expect(w.data.crossed).toBe(3);
    tap('signal');
    wait(3);
    expect(w.cb.done).toHaveBeenCalledOnce();
  });

  it('彩车交接时离开，下一辆车仍需停在白线前', async () => {
    const {w, tap, wait} = await scene('M04', crossing);
    tap('signal');
    tap('cross0');
    wait(2);
    expect(w.data.runs).toBe(0);
    tap('signal');
    wait(2.1);
    expect(w.data.transition).toBe(true);
    w.save();
    const resumed = await scene('M04', crossing);
    resumed.wait(4);
    expect(resumed.w.hint!()).toBe('cross1');
    for (const id of ['cross1', 'signal', 'cross2', 'signal']) {
      resumed.tap(id);
      resumed.wait(4);
    }
    expect(resumed.w.cb.done).toHaveBeenCalledOnce();
  });

  it('挑战轮换装轮顺序，普通过街可一次放行全部小鸭', async () => {
    saveValue('places/T01/challenge/pickup', {round: 1});
    const game = await scene('T01', workshopGame);
    expect(game.w.hint!()).toBe('tire1');
    const original = await scene('E03', crossing, false);
    original.tap('signal');
    original.wait(3);
    expect(original.w.data.crossed).toBe(3);
    expect(original.w.cb.mission).not.toHaveBeenCalled();
  });
});
