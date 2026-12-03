export type VehicleClass = 'short' | 'touring' | 'helper';

export const vehicleProfiles = {
  short: {width: 1, length: 1, seats: 1, cargo: 1},
  touring: {width: 2, length: 2, seats: 2, cargo: 3},
  helper: {width: 2, length: 2, seats: 1, cargo: 2},
} as const;

export type Stop = {
  id: string;
  x: number;
  y: number;
  title: string;
  symbol: string;
  bay?: number;
};
export type Vehicle = {
  id: string;
  title: string;
  profile: VehicleClass;
  start: string;
  appearance?: string;
  marker?: 'red' | 'blue' | 'white';
};
export type Condition = {control: string; equals: string};
export type Cargo = {
  id: string; title: string; symbol: string; start: string; goal?: string;
  passenger?: boolean; handling?: Condition;
};
export type Choice = {id: string; title: string; symbol: string; value?: number; axle?: number; after?: Condition};
export type Control = {
  id: string;
  title: string;
  options: readonly Choice[];
  initial: string;
  stop?: string;
  vehicle?: string;
};
export type RoadCheck =
  | {kind: 'choice'; control: string; equals: string; message: string}
  | {kind: 'vehicle'; id: string; message: string}
  | {kind: 'cargo'; id: string; message: string}
  | {kind: 'length'; max: number; message: string}
  | {kind: 'wheel'; min: number; message: string}
  | {kind: 'clearance'; max: number; message: string}
  | {kind: 'span'; min: number; message: string}
  | {kind: 'load'; capacity: number; message: string};
export type Road = {
  id: string;
  from: string;
  to: string;
  width?: number;
  oneWay?: boolean;
  checks?: readonly RoadCheck[];
  title?: string;
  wet?: boolean;
  closed?: string;
};

export type Goal =
  | {kind: 'park'; cars: Readonly<Record<string, string>>; visited?: readonly {vehicle: string; stop: string}[]; conditions?: readonly Condition[]}
  | {kind: 'cargo'; ids: readonly string[]; dry?: boolean}
  | {kind: 'compare'; count: number; vary?: 'surface' | 'push' | 'condition'}
  | {kind: 'rescue'; vehicle: string; stop: string}
  | {kind: 'create'; minRuns: number; conditions?: readonly Condition[]}
  | {kind: 'sequence'; checkpoint: string; order: readonly string[]}
  | {kind: 'all'; goals: readonly Goal[]};

export type Experiment = {surface: string; push: string; condition?: string; lamp?: boolean};
export type Rescue = {vehicle: string; helper: string; from: string; to: string; grip: string};
export type Family = 'delivery' | 'dispatch' | 'construction' | 'science' | 'service' | 'creation';
export type Scenario = {
  id: string;
  prompt: string;
  success: string;
  stops: readonly Stop[];
  roads: readonly Road[];
  vehicles: readonly Vehicle[];
  cargo?: readonly Cargo[];
  controls?: readonly Control[];
  experiment?: Experiment;
  rescue?: Rescue;
  testTrack?: 'ramp' | 'low-bar';
  freeDraw?: boolean;
  goal: Goal;
};
export type Path = {stops: string[]; roads: string[]};
export type CargoPosition = {at: 'stop' | 'car'; id: string; wet?: boolean};
export type Trial = {surface: string; push: string; condition?: string; distance: number};
export type InkPoint = {x: number; y: number};
export const maximumInkPoints = 160;
export const maximumWorkshopRuns = 60;
export const fullPaperNote = '这张画纸画满了。可以先保存，再打开一张新画纸。';
export function validInkPoint(point: unknown): point is InkPoint {
  if (!point || typeof point !== 'object' || !('x' in point) || !('y' in point)) return false;
  const {x, y} = point;
  return typeof x === 'number' && x >= 0 && x <= 1 && typeof y === 'number' && y >= 0 && y <= 1;
}
export type Run = {vehicle: string; stops: string[]; ink?: string; tread?: string; points?: InkPoint[]};
export type Snapshot = {
  cars: Readonly<Record<string, string>>;
  cargo: Readonly<Record<string, CargoPosition>>;
  choices: Readonly<Record<string, string>>;
  trials: readonly Trial[];
  runs: readonly Run[];
};
export type Command =
  | {kind: 'drive'; vehicle: string; path: Path}
  | {kind: 'load'; vehicle: string; cargo: string}
  | {kind: 'unload'; vehicle: string; cargo: string}
  | {kind: 'choose'; vehicle: string; control: string; choice: string}
  | {kind: 'stroke'; vehicle: string; points: InkPoint[]}
  | {kind: 'test'; vehicle: string}
  | {kind: 'tow'; vehicle: string};
export type Outcome = {
  state: Snapshot;
  note: string;
  blocked?: {stop?: string; road?: string};
  run?: Run;
};

export function startScenario(scenario: Scenario): Snapshot {
  return {
    cars: Object.fromEntries(scenario.vehicles.map(car => [car.id, car.start])),
    cargo: Object.fromEntries((scenario.cargo ?? []).map(item => [item.id, {at: 'stop', id: item.start}])),
    choices: Object.fromEntries((scenario.controls ?? []).map(control => [control.id, control.initial])),
    trials: [],
    runs: [],
  };
}

export function routes(scenario: Scenario, from: string, to: string): Path[] {
  if (!scenario.stops.some(stop => stop.id === from) || from === to) return [];
  const found: Path[] = [];
  function visit(path: Path) {
    const last = path.stops.at(-1);
    if (last === to) {
      found.push(path);
      return;
    }
    for (const road of scenario.roads) {
      const next = road.from === last ? road.to : !road.oneWay && road.to === last ? road.from : '';
      if (next && !path.stops.includes(next)) visit({stops: [...path.stops, next], roads: [...path.roads, road.id]});
    }
  }
  visit({stops: [from], roads: []});
  return found.sort((a, b) => a.roads.length - b.roads.length).slice(0, 4);
}

export function carried(state: Snapshot, vehicle: string) {
  return Object.entries(state.cargo).filter(([, cargo]) => cargo.at === 'car' && cargo.id === vehicle);
}

const matches = (state: Snapshot, condition: Condition) => state.choices[condition.control] === condition.equals;

export function isMet(goal: Goal, state: Snapshot, scenario: Scenario): boolean {
  switch (goal.kind) {
    case 'all': return goal.goals.every(part => isMet(part, state, scenario));
    case 'park':
      return Object.entries(goal.cars).every(([car, stop]) => state.cars[car] === stop) &&
        (goal.visited ?? []).every(({vehicle, stop}) => state.runs.some(run => run.vehicle === vehicle && run.stops.includes(stop))) &&
        (goal.conditions ?? []).every(condition => matches(state, condition));
    case 'cargo':
      return goal.ids.every(id => {
        const position = state.cargo[id];
        return position?.at === 'stop' && position.id === scenario.cargo?.find(cargo => cargo.id === id)?.goal &&
          (!goal.dry || !position.wet);
      });
    case 'compare':
      return state.trials.some((first, index) => {
        const comparable = state.trials.slice(index + 1).filter(other => {
          const changes = (['surface', 'push', 'condition'] as const).filter(factor => first[factor] !== other[factor]);
          return changes.length === 1 && (!goal.vary || changes[0] === goal.vary) && other.distance !== first.distance;
        });
        return new Set([first.distance, ...comparable.map(trial => trial.distance)]).size >= goal.count;
      });
    case 'rescue':
      return state.cars[goal.vehicle] === goal.stop;
    case 'create':
      return state.runs.length >= goal.minRuns && (goal.conditions ?? []).every(condition => matches(state, condition));
    case 'sequence': {
      const reached = state.runs.filter(run => run.stops.slice(1).includes(goal.checkpoint));
      return reached.length >= goal.order.length &&
        reached.slice(-goal.order.length).every((run, index) => run.vehicle === goal.order[index]);
    }
  }
}

function selectedChoice(scenario: Scenario, state: Snapshot, id: string) {
  return scenario.controls?.find(control => control.id === id)?.options.find(option => option.id === state.choices[id]);
}

export function choiceValue(scenario: Scenario, state: Snapshot, id: string) {
  return selectedChoice(scenario, state, id)?.value ?? 0;
}

function checkRoad(check: RoadCheck, scenario: Scenario, state: Snapshot, car: Vehicle): boolean {
  switch (check.kind) {
    case 'choice': return state.choices[check.control] === check.equals;
    case 'vehicle': return car.id === check.id;
    case 'cargo': return state.cargo[check.id]?.at === 'car' && state.cargo[check.id].id === car.id;
    case 'length': return vehicleProfiles[car.profile].length + choiceValue(scenario, state, 'body') <= check.max;
    case 'wheel': return choiceValue(scenario, state, 'wheels') >= check.min;
    case 'clearance': return choiceValue(scenario, state, 'wheels') <= check.max;
    case 'span': return choiceValue(scenario, state, 'span') >= check.min;
    case 'load': return carried(state, car.id).length <= check.capacity +
      choiceValue(scenario, state, 'strength') + choiceValue(scenario, state, 'support');
  }
}

function drive(scenario: Scenario, state: Snapshot, car: Vehicle, path: Path): Outcome {
  const start = state.cars[car.id];
  if (path.stops[0] !== start || path.stops.length !== path.roads.length + 1 || !path.roads.length) {
    return {state, note: '先给小车选一个能去的地方。', blocked: {stop: start}};
  }
  let cargo = state.cargo;
  let last = start;
  let obstruction: Outcome['blocked'];
  let message = '';
  const visited = [last];
  for (const [index, roadId] of path.roads.entries()) {
    const next = path.stops[index + 1];
    const road = scenario.roads.find(item => item.id === roadId &&
      (item.from === last && item.to === next || !item.oneWay && item.to === last && item.from === next));
    const place = scenario.stops.find(stop => stop.id === next);
    if (!road || !place) return {state, note: '这段路没有接上。', blocked: {stop: last}};
    const width = vehicleProfiles[car.profile].width + choiceValue(scenario, state, 'body') +
      (selectedChoice(scenario, state, 'wheels')?.axle ?? 0);
    const occupied = Object.entries(state.cars).some(([id, stop]) => id !== car.id && stop === next);
    const failedCheck = road.checks?.find(check => !checkRoad(check, scenario, {...state, cargo}, car));
    const shortBay = place.bay && vehicleProfiles[car.profile].length + choiceValue(scenario, state, 'body') > place.bay;
    const tooWide = road.width !== undefined && width > road.width;
    message = tooWide ? scenario.testTrack ? '两边碰到门框了。' : '车身宽过了入口，换条路或换辆短车。'
      : occupied ? '前面有辆车，可以先让它挪开。'
      : shortBay ? '这个车位太短了，车尾留在外面。'
      : road.closed ?? failedCheck?.message ?? '';
    if (message) {
      obstruction = !tooWide && (occupied || shortBay) ? {stop: next} : {road: road.id};
      break;
    }
    if (road.wet && state.choices.cover !== 'closed') {
      cargo = Object.fromEntries(Object.entries(cargo).map(([id, location]) =>
        [id, location.at === 'car' && location.id === car.id ? {...location, wet: true} : location]));
    }
    last = next;
    visited.push(next);
  }
  const run = visited.length > 1 ? {
    vehicle: car.id, stops: visited, ink: state.choices.ink, tread: state.choices.tread,
  } : undefined;
  return {
    state: run ? {...state, cars: {...state.cars, [car.id]: last}, cargo, runs: [...state.runs.slice(-59), run]} : state,
    note: message || `${car.title}到了${scenario.stops.find(stop => stop.id === last)?.title ?? '目的地'}。`,
    blocked: obstruction,
    run,
  };
}

function moveCargo(scenario: Scenario, state: Snapshot, car: Vehicle, id: string, load: boolean): Outcome {
  const item = scenario.cargo?.find(cargo => cargo.id === id);
  const location = state.cargo[id];
  const stop = state.cars[car.id];
  if (!item || !location) return {state, note: '这里没有可搬的东西。', blocked: {stop}};
  if (load && (location.at !== 'stop' || location.id !== stop) || !load && (location.at !== 'car' || location.id !== car.id)) {
    return {state, note: '小车要先开到这件货旁边。', blocked: {stop}};
  }
  if (item.handling && !matches(state, item.handling)) {
    return {state, note: '车门还没打开，先把车门打开。', blocked: {stop}};
  }
  const maximum = item.passenger ? vehicleProfiles[car.profile].seats : vehicleProfiles[car.profile].cargo;
  const occupants = carried(state, car.id).filter(([id]) =>
    !!scenario.cargo?.find(item => item.id === id)?.passenger === !!item.passenger);
  if (load && occupants.length >= maximum) {
    return {state, note: item.passenger ? '座位坐满了，可以派另一辆车来接。' : '货舱满了。先卸下一件货，或者换辆能多装的车。', blocked: {stop}};
  }
  const next: CargoPosition = {...location, at: load ? 'car' : 'stop', id: load ? car.id : stop};
  return {
    state: {...state, cargo: {...state.cargo, [id]: next}},
    note: item.passenger ? `${item.title}${load ? '上车了' : '下车了'}。` : load ? `${item.title}装到${car.title}上了。`
      : `${item.title}卸下来了${location.wet ? '，纸卡湿了' : ''}。`,
  };
}

function testDrive(scenario: Scenario, state: Snapshot): Outcome {
  const experiment = scenario.experiment;
  if (!experiment) return {state, note: '这里没有要做的试验。'};
  const surface = state.choices[experiment.surface];
  const push = state.choices[experiment.push];
  const condition = experiment.condition ? state.choices[experiment.condition] : undefined;
  const force = choiceValue(scenario, state, experiment.push);
  const grip = Math.max(1, choiceValue(scenario, state, experiment.surface));
  const factor = experiment.condition ? Math.max(1, choiceValue(scenario, state, experiment.condition)) : 1;
  const distance = Math.max(1, Math.min(12, Math.round((force * factor) / grip)));
  return {
    state: {...state, trials: [...state.trials.slice(-11), {surface, push, condition, distance}]},
    note: `小车停在第 ${distance} 格。换一种条件，还能再比较一次。`,
  };
}

export function applyCommand(scenario: Scenario, state: Snapshot, command: Command): Outcome {
  const car = scenario.vehicles.find(vehicle => vehicle.id === command.vehicle);
  if (!car) return {state, note: '先选一辆车。'};
  const stop = state.cars[car.id];
  if (scenario.freeDraw && state.runs.length >= maximumWorkshopRuns && (command.kind === 'stroke' || command.kind === 'drive')) {
    return {state, note: fullPaperNote};
  }
  switch (command.kind) {
    case 'drive': return drive(scenario, state, car, command.path);
    case 'load': return moveCargo(scenario, state, car, command.cargo, true);
    case 'unload': return moveCargo(scenario, state, car, command.cargo, false);
    case 'test': return testDrive(scenario, state);
    case 'stroke': {
      if (!scenario.freeDraw || command.points.length < 2 || command.points.length > maximumInkPoints ||
        !command.points.every(validInkPoint)) return {state, note: '推着小车画一段轮印。'};
      const run = {vehicle: car.id, stops: [stop], points: command.points, ink: state.choices.ink, tread: state.choices.tread};
      return {state: {...state, runs: [...state.runs, run]}, note: '这笔轮印留在画纸上了。'};
    }
    case 'choose': {
      const control = scenario.controls?.find(control => control.id === command.control);
      const option = control?.options.find(option => option.id === command.choice);
      if (!option || control?.stop && control.stop !== stop || control?.vehicle && control.vehicle !== car.id) return {state, note: '先把车开到可以操作的地方。', blocked: {stop}};
      if (option.after && !matches(state, option.after)) return {state, note: '先完成旁边的准备，再试这一步。', blocked: {stop}};
      if (state.choices[control!.id] === option.id) return {state, note: option.title};
      return {
        state: {...state, choices: {...state.choices, [control!.id]: option.id},
          cars: scenario.testTrack ? {...state.cars, [car.id]: car.start} : state.cars},
        note: scenario.testTrack ? `换上了${option.title}。` : `已选${option.title}。`,
      };
    }
    case 'tow': {
      const rescue = scenario.rescue;
      if (!rescue || car.id !== rescue.helper || stop !== rescue.from || state.cars[rescue.vehicle] !== rescue.grip) {
        return {state, note: '救援车要先开到小车旁边。', blocked: {stop}};
      }
      if (Object.values(state.cars).includes(rescue.to)) return {state, note: '安全位已经有车，请先让出这里。', blocked: {stop: rescue.to}};
      const run = {vehicle: rescue.vehicle, stops: [rescue.grip, rescue.to]};
      return {state: {...state, cars: {...state.cars, [rescue.vehicle]: rescue.to}, runs: [...state.runs.slice(-59), run]}, run, note: '伙伴车把小车带到安全位了。'};
    }
  }
}
