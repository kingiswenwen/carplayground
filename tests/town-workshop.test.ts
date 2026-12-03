import {describe, expect, it, vi} from 'vitest';
import {getMission, representativeMissions} from '../src/game/v2/missions';
import {applyCommand, isMet, maximumWorkshopRuns, routes, startScenario, type Command, type Scenario, type Snapshot} from '../src/game/v2/rules';
import {readWorkshop, saveWorkshop} from '../src/game/v2/workshop-storage';

it('密集轮印和旧版撤回记录在配额内一起保存', () => {
  const mission = getMission('A02')!;
  const scenario = mission.scenarios[0];
  const board = {variant: 0, snapshot: startScenario(scenario), undo: [] as Snapshot[]};
  const state = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => state.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (value.length > 1_200_000) throw new Error('quota');
      state.set(key, value);
    },
  });
  try {
    for (let step = 0; step < 48; step++) {
      const to = step % 2 === 0 ? 'end' : 'start';
      board.undo = [...board.undo.slice(-23), board.snapshot];
      board.snapshot = applyCommand(scenario, board.snapshot,
        {kind: 'drive', vehicle: 'car', path: routes(scenario, board.snapshot.cars.car, to)[0]}).state;
    }
    saveWorkshop('A02', 'CAR03', board);
    const draw = (snapshot: Snapshot, stroke: number) => applyCommand(scenario, snapshot, {kind: 'stroke', vehicle: 'car',
      points: Array.from({length: 150}, (_, index) => ({x: .1 + index / 200, y: .5 + Math.sin(index * .3 + stroke) * .27})),
    });
    const oldDraft = readWorkshop('A02', 'CAR03', mission.scenarios)!;
    oldDraft.snapshot = draw(oldDraft.snapshot, 1).state;
    saveWorkshop('A02', 'CAR03', oldDraft);
    expect(readWorkshop('A02', 'CAR03', mission.scenarios)).toEqual(oldDraft);

    const draft = {variant: 0, snapshot: startScenario(scenario), undo: [] as Snapshot[]};
    for (let stroke = 0; stroke < maximumWorkshopRuns; stroke++) {
      draft.undo = [...draft.undo.slice(-23), draft.snapshot];
      draft.snapshot = draw(draft.snapshot, stroke).state;
    }
    saveWorkshop('A02', 'CAR03', draft);
    expect(readWorkshop('A02', 'CAR03', mission.scenarios)).toEqual(draft);
    expect(draw(draft.snapshot, maximumWorkshopRuns).state).toBe(draft.snapshot);
  } finally {
    vi.unstubAllGlobals();
  }
});

function play(scenario: Scenario) {
  let state = startScenario(scenario);
  const take = (command: Command) => {
    const outcome = applyCommand(scenario, state, command);
    state = outcome.state;
    return outcome;
  };
  const travel = (vehicle: string, destination: string, via?: string) => {
    const path = routes(scenario, state.cars[vehicle], destination).find(path => !via || path.stops.includes(via))!;
    expect(path).toBeTruthy();
    return take({kind: 'drive', vehicle, path});
  };
  return {
    take, travel, state: () => state, done: () => isMet(scenario.goal, state, scenario),
    choose: (control: string, choice: string, vehicle = 'car') => take({kind: 'choose', vehicle, control, choice}),
    load: (cargo: string, vehicle = 'car') => take({kind: 'load', cargo, vehicle}),
    unload: (cargo: string, vehicle = 'car') => take({kind: 'unload', cargo, vehicle}),
  };
}

describe('新版汽车共用规则', () => {
  it('六类各有基础题和变化题，地图的关卡对象均能解析', () => {
    expect(new Set(representativeMissions.map(mission => mission.family)).size).toBe(6);
    for (const mission of representativeMissions) {
      expect(mission.scenarios.map(scenario => scenario.id)).toEqual(['base', 'variation']);
      for (const scenario of mission.scenarios) {
        const stops = new Set(scenario.stops.map(stop => stop.id));
        expect(stops.size).toBe(scenario.stops.length);
        expect(scenario.roads.every(road => stops.has(road.from) && stops.has(road.to))).toBe(true);
        expect(scenario.vehicles.every(car => stops.has(car.start))).toBe(true);
        expect(isMet(scenario.goal, startScenario(scenario), scenario)).toBe(false);
      }
    }
  });

  for (const variant of [0, 1]) {
    it(`送货第 ${variant + 1} 题可用短车两趟，也能让旅行车带货绕行`, () => {
      const scenario = getMission('H01')!.scenarios[variant];
      let game = play(scenario);
      for (const cargo of ['apple', 'blanket']) {
        game.load(cargo);
        game.travel('car', 'end', 'gate');
        game.unload(cargo);
        if (cargo === 'apple') game.travel('car', 'start', 'gate');
      }
      expect(game.done()).toBe(true);

      game = play(scenario);
      game.travel('car', 'gate');
      game.travel('wagon', 'start');
      game.load('apple', 'wagon');
      game.load('blanket', 'wagon');
      expect(game.travel('wagon', 'end', 'gate').blocked).toEqual({road: 'start-gate'});
      expect(game.state().cargo.apple).toEqual({at: 'car', id: 'wagon'});
      game.travel('wagon', 'end', variant ? 'hill' : 'wide');
      game.unload('apple', 'wagon');
      game.unload('blanket', 'wagon');
      expect(game.done()).toBe(true);
    });

    it(`车队第 ${variant + 1} 题需要在实际受阻后安排让行`, () => {
      const game = play(getMission('M01')!.scenarios[variant]);
      expect(game.travel('car', 'rightBay').blocked).toEqual({stop: 'end'});
      expect(game.state().cars).toEqual({car: 'center', long: 'end'});
      game.travel('car', 'pullout');
      game.travel('long', 'leftBay');
      game.travel('car', 'rightBay');
      expect(game.done()).toBe(true);
    });

    it(`搭桥第 ${variant + 1} 题同时检查跨度与载重，局部修改能恢复`, () => {
      const game = play(getMission('T02')!.scenarios[variant]);
      ['block1', 'block2', 'block3'].forEach(id => game.load(id));
      expect(game.travel('car', 'end').note).toMatch(/(跨度|更宽|更长|没搭到)/);
      game.choose('span', variant ? 'extra' : 'long');
      expect(game.travel('car', 'end').note).toContain('压弯');
      expect(game.state().cars.car).toBe('river');
      game.choose('support', 'prop');
      game.travel('car', 'end');
      ['block1', 'block2', 'block3'].forEach(id => game.unload(id));
      expect(game.done()).toBe(true);
    });

    it(`科学第 ${variant + 1} 题固定一项并比较不同的实际停点`, () => {
      const game = play(getMission('P01')!.scenarios[variant]);
      game.take({kind: 'test', vehicle: 'car'});
      game.take({kind: 'test', vehicle: 'car'});
      expect(game.done()).toBe(false);
      if (variant) game.choose('push', 'strong');
      else game.choose('surface', 'rough');
      game.take({kind: 'test', vehicle: 'car'});
      expect(game.state().trials[2].distance).not.toBe(game.state().trials[0].distance);
      expect(game.done()).toBe(true);
    });

    it(`救援第 ${variant + 1} 题车辆真的从泥地移动到安全位`, () => {
      const game = play(getMission('L02')!.scenarios[variant]);
      expect(game.travel('car', 'safe').blocked?.road).toBe('mud-safe');
      if (variant) {
        game.travel('tow', 'hook');
        game.take({kind: 'tow', vehicle: 'tow'});
      } else {
        game.choose('mat', 'under');
        game.travel('car', 'safe');
      }
      expect(game.done()).toBe(true);
    });

    it(`画轮印第 ${variant + 1} 题保留每次实际开过的路线和轮胎状态`, () => {
      const game = play(getMission('A02')!.scenarios[variant]);
      game.travel('car', 'end', 'north');
      const first: Snapshot['runs'][number] = game.state().runs[0];
      game.choose('tread', 'circle');
      game.choose('ink', '#ad552f');
      game.travel(variant ? 'friend' : 'car', variant ? 'south' : 'start', 'south');
      expect(game.state().runs[0]).toEqual(first);
      expect(game.state().runs[1]).toMatchObject({ink: '#ad552f', tread: 'circle'});
      expect(game.done()).toBe(true);
    });
  }
});
