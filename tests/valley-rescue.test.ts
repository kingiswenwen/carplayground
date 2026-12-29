import {describe, expect, it} from 'vitest';
import {Vector3} from 'three';
import {tow} from '../src/game/valley/tow';
import {wash} from '../src/game/valley/wash';
import type {Gesture} from '../src/game/valley/world';
import {key} from '../src/game/valley/trip';
import {scene} from './valley-harness';

describe('溪谷重玩挑战', () => {
  it('全车淋湿才能用海绵，整车起泡才能冲净，刷新后仍需擦干', async () => {
    const {w, tap, wait} = await scene('H03', wash);
    tap('sponge');
    tap('shower', 3);
    tap('sponge');
    wait(3);
    expect(w.data).toMatchObject({wet: 9, foam: 0, clean: 0});
    tap('shower');
    tap('sponge', 3);
    tap('shower');
    wait(4);
    expect(w.data).toMatchObject({wet: 3, foam: 9, clean: 0});
    tap('sponge');
    tap('shower', 4);
    wait(4);
    expect(w.data.clean).toBe(12);
    expect(w.finished).toBe(false);
    w.save();
    const resumed = await scene('H03', wash);
    expect(resumed.w.data.step).toBe(3);
    resumed.w.dryCar!();
    resumed.wait(2);
    expect(resumed.w.cb.done).toHaveBeenCalledTimes(1);
  });

  it('直接拉到底也须检查红钩，调度站还需松绳，恢复不丢进度', async () => {
    const original = key + '/places/H03/town/pickup';
    localStorage.setItem(original, '{"dirt":[1]}');
    const {w, tap, wait} = await scene('D03', tow);
    tap('loop');
    const truck = w.events.get('recovery')!;
    const drag = (x: number) => ({point: () => new Vector3(x, 0, 0), drag: true} as Gesture);
    truck.down!(drag(0));
    truck.move!(drag(-10));
    truck.up!(drag(-10), false);
    tap('recovery', 5);
    wait(4);
    expect(w.data).toMatchObject({task: 'check', checked: false, car: 3.79});
    tap('check-hook');
    tap('recovery', 3);
    wait(4);
    expect(w.data.task).toBe('release');
    expect(w.finished).toBe(false);
    w.save();
    const resumed = await scene('D03', tow);
    expect(resumed.w.hint!()).toBe('release-hook');
    resumed.tap('release-hook');
    resumed.wait(1);
    expect(resumed.w.cb.done).toHaveBeenCalledTimes(1);
    expect(resumed.w.data.connected).toBe(false);
    expect(localStorage.getItem(original)).toBe('{"dirt":[1]}');
  });

  it('普通救援保持原有流程', async () => {
    const {w, tap, wait} = await scene('L02', tow, false);
    tap('loop');
    tap('recovery', 3);
    wait(4);
    expect(w.cb.done).toHaveBeenCalledTimes(1);
    expect(w.cb.mission).not.toHaveBeenCalled();
  });

  it('泥坑救援检查红钩后拉到干地就能完成', async () => {
    const {w, tap, wait} = await scene('L02', tow);
    tap('loop');
    tap('recovery');
    wait(1);
    expect(w.hint!()).toBe('check-hook');
    tap('check-hook');
    tap('recovery', 3);
    wait(4);
    expect(w.cb.done).toHaveBeenCalledTimes(1);
    expect(w.data.out).toBe(true);
  });

  it('普通洗车仍然可以直接起泡，冲净后擦干', async () => {
    const {w, tap, wait} = await scene('H03', wash, false);
    tap('sponge', 4);
    tap('shower', 4);
    wait(6);
    expect(w.data.clean).toBe(12);
    w.dryCar!();
    wait(2);
    expect(w.cb.done).toHaveBeenCalledTimes(1);
    expect(w.cb.mission).not.toHaveBeenCalled();
  });
});
