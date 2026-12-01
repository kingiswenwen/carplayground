import {expect, test} from 'vitest';
import {activityIds} from '../src/domain/content-ids';
import {missions} from '../src/game/v2/missions';
import {findSolution} from './town-workshop-solver';

test('新版整套覆盖 26 个活动和 3 个独立调度任务', () => {
  expect(missions.map(mission => mission.id).sort()).toEqual([...activityIds, 'D01', 'D02', 'D03'].sort());
});

for (const mission of missions) for (const scenario of mission.scenarios) {
  test(`${mission.id} ${scenario.id} ${mission.name} 具有可实际执行的解法`, () => {
    const stops = new Set(scenario.stops.map(stop => stop.id));
    const cars = new Set(scenario.vehicles.map(car => car.id));
    const choices = new Map((scenario.controls ?? []).map(control => [control.id, new Set(control.options.map(option => option.id))]));
    expect(stops.size).toBe(scenario.stops.length);
    expect(new Set(scenario.stops.map(stop => `${stop.x}/${stop.y}`)).size).toBe(scenario.stops.length);
    expect(cars.size).toBe(scenario.vehicles.length);
    expect(scenario.roads.every(road => stops.has(road.from) && stops.has(road.to))).toBe(true);
    expect(scenario.roads.flatMap(road => road.checks ?? []).every(check =>
      check.kind !== 'choice' || choices.get(check.control)?.has(check.equals))).toBe(true);
    const solved = findSolution(scenario);
    expect(solved?.depth, mission.id + '/' + scenario.id).toBeGreaterThan(mission.id === 'A02' ? 0 : 1);
  });
}
