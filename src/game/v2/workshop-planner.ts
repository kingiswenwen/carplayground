import {applyCommand, isMet, routes, startScenario, type Command, type Goal, type Scenario, type Snapshot} from './rules';

function signature(scenario: Scenario, state: Snapshot) {
  const relevant = (goal: Goal): unknown => {
    switch (goal.kind) {
      case 'all': return goal.goals.map(relevant);
      case 'park': return (goal.visited ?? []).map(({vehicle, stop}) =>
        state.runs.some(run => run.vehicle === vehicle && run.stops.includes(stop)));
      case 'compare': return [...new Set(state.trials.map(trial => JSON.stringify(trial)))].sort();
      case 'sequence': return state.runs.filter(run => run.stops.slice(1).includes(goal.checkpoint)).slice(-goal.order.length).map(run => run.vehicle);
      case 'create': return Math.min(goal.minRuns, state.runs.length);
      default: return null;
    }
  };
  return JSON.stringify([state.cars, state.cargo, state.choices, relevant(scenario.goal)]);
}

function commands(scenario: Scenario, state: Snapshot, driver?: string): Command[] {
  return scenario.vehicles.flatMap(vehicle => {
    if (driver && vehicle.id !== driver) return [];
    const result: Command[] = [];
    const here = state.cars[vehicle.id];
    for (const stop of scenario.stops) {
      for (const path of routes(scenario, here, stop.id)) result.push({kind: 'drive', vehicle: vehicle.id, path});
    }
    for (const item of scenario.cargo ?? []) {
      const position = state.cargo[item.id];
      if (position.at === 'stop' && position.id === here) result.push({kind: 'load', vehicle: vehicle.id, cargo: item.id});
      if (position.at === 'car' && position.id === vehicle.id) result.push({kind: 'unload', vehicle: vehicle.id, cargo: item.id});
    }
    for (const control of scenario.controls ?? []) {
      if (control.stop && control.stop !== here || control.vehicle && control.vehicle !== vehicle.id) continue;
      for (const option of control.options) {
        if (option.id !== state.choices[control.id]) result.push({kind: 'choose', vehicle: vehicle.id, control: control.id, choice: option.id});
      }
    }
    if (scenario.experiment) result.push({kind: 'test', vehicle: vehicle.id});
    if (scenario.rescue?.helper === vehicle.id) result.push({kind: 'tow', vehicle: vehicle.id});
    return result;
  });
}

export function findSolution(scenario: Scenario, initial = startScenario(scenario), driver?: string, limit = 26_000) {
  const queue: {state: Snapshot; depth: number; parent: number; command?: Command}[] = [{state: initial, depth: 0, parent: -1}];
  const seen = new Set([signature(scenario, initial)]);
  for (let i = 0; i < queue.length && i < limit; i++) {
    const {state, depth} = queue[i];
    if (isMet(scenario.goal, state, scenario)) {
      const solution: Command[] = [];
      for (let index = i; queue[index].command; index = queue[index].parent) solution.push(queue[index].command!);
      return {depth, examined: i + 1, commands: solution.reverse()};
    }
    for (const command of commands(scenario, state, driver)) {
      const {state: next} = applyCommand(scenario, state, command);
      if (next === state) continue;
      const key = signature(scenario, next);
      if (!seen.has(key)) {
        seen.add(key);
        queue.push({state: next, depth: depth + 1, parent: i, command});
      }
    }
  }
  return null;
}

export function nextStoryCommand(scenario: Scenario, state: Snapshot, driver?: string) {
  const direct = driver && findSolution(scenario, state, driver, 4_000);
  const next = (direct || findSolution(scenario, state, undefined, 12_000))?.commands[0] ?? null;
  if (next?.kind !== 'drive') return next;
  const {blocked, run} = applyCommand(scenario, state, next);
  if (!blocked || !run) return next;
  // A partial run can help the search. Show the child the place the car can actually reach.
  const roads = next.path.roads.slice(0, run.stops.length - 1);
  const safe = routes(scenario, run.stops[0], run.stops.at(-1)!)
    .find(path => path.roads.length === roads.length && path.roads.every((road, index) => road === roads[index]));
  return safe ? {...next, path: safe} : next;
}
