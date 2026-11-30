export type DispatchCar = 'short' | 'long';
type RoadChoice = 'upper' | 'middle' | 'lower';
type Point = {x: number; y: number};

export const dispatchStops = {
  nw: {x: 13, y: 22}, nu: {x: 35, y: 22}, ne: {x: 61, y: 22}, large: {x: 85, y: 22},
  west: {x: 13, y: 50}, mid: {x: 35, y: 50}, east: {x: 61, y: 50}, first: {x: 85, y: 50},
  sw: {x: 13, y: 78}, su: {x: 35, y: 78}, se: {x: 61, y: 78}, small: {x: 85, y: 78},
} satisfies Record<string, Point>;
export type Stop = keyof typeof dispatchStops;
type Positions = Record<DispatchCar, Stop | null>;
type Bay = {stop: Stop; size: DispatchCar; name: string};
type Road = {from: Stop; to: Stop; choice?: RoadChoice; closed?: boolean};
type Mission = {
  title: string; instruction: string; success: string;
  start: Positions; bays: readonly Bay[]; roads: readonly Road[];
};
type Session = {mission: number; positions: Positions; moves: Positions[]};

const largeBay = {stop: 'large', size: 'long', name: '长车位'} as const;
const smallBay = {stop: 'small', size: 'short', name: '短车位'} as const;
const road = (from: Stop, to: Stop, choice?: RoadChoice, closed = false): Road => ({from, to, choice, closed});

export const dispatchMissions: readonly Mission[] = [
  {
    title: '小车第一次出发', instruction: '点小车，再点车位。', success: '小车开进车位啦！',
    start: {short: 'west', long: null},
    bays: [{stop: 'first', size: 'short', name: '车位'}],
    roads: [road('west', 'first')],
  },
  {
    title: '给长车留个位置', instruction: '两辆车都要停下。给长车留出够长的位置。', success: '短车和长车都有车位了！',
    start: {short: 'nw', long: 'sw'},
    bays: [largeBay, smallBay],
    roads: [
      road('nw', 'west'), road('sw', 'west'), road('west', 'east'),
      road('east', 'ne'), road('east', 'se'), road('ne', 'large'), road('se', 'small'),
    ],
  },
  {
    title: '封路了，换条路', instruction: '中间在修路。选一条路，让两辆车都找到车位。', success: '绕过施工路段，两辆车都停好啦！',
    start: {short: 'west', long: 'sw'},
    bays: [largeBay, smallBay],
    roads: [
      road('nw', 'west'), road('west', 'sw'),
      road('ne', 'east'), road('east', 'se'),
      road('nw', 'nu'), road('nu', 'ne', 'upper'), road('ne', 'large'),
      road('west', 'mid'), road('mid', 'east', 'middle', true),
      road('sw', 'su'), road('su', 'se', 'lower'), road('se', 'small'),
    ],
  },
];

export const dispatchCars = ['short', 'long'] as const;
export const otherCar = (car: DispatchCar) => car === 'short' ? 'long' : 'short';
export const carName = (car: DispatchCar) => car === 'long' ? '长车' : '小车';
export const routeName: Record<RoadChoice, string> = {upper: '走上边', middle: '走中间', lower: '走下边'};
export type DispatchPath = {stops: Stop[]; choice?: RoadChoice};

export function roadBetween(mission: Mission, a: Stop, b: Stop) {
  return mission.roads.find(({from, to}) => (from === a && to === b) || (from === b && to === a));
}

export function dispatchPaths(mission: Mission, from: Stop, to: Stop): DispatchPath[] {
  if (from === to) return [];
  const candidates = new Map<RoadChoice | undefined, DispatchPath>();
  function walk(stops: Stop[], choice?: RoadChoice) {
    const here = stops[stops.length - 1];
    if (here === to) {
      const existing = candidates.get(choice);
      if (!existing || existing.stops.length > stops.length) candidates.set(choice, {stops, choice});
      return;
    }
    for (const path of mission.roads) {
      const next = path.from === here ? path.to : path.to === here ? path.from : undefined;
      if (next && !stops.includes(next) && !(choice && path.choice)) walk([...stops, next], choice ?? path.choice);
    }
  }
  walk([from]);
  const localPath = candidates.get(undefined);
  if (localPath) return [localPath];
  return (['upper', 'middle', 'lower'] as const).flatMap(choice => {
    const path = candidates.get(choice);
    return path ? [path] : [];
  });
}

export type Obstacle = {at: Stop; approach: Stop; reason: 'closed' | 'occupied' | 'too-short'};
export type DriveResult = {visited: Stop[]; obstacle?: Obstacle};
export function tryDispatch(mission: Mission, positions: Positions, car: DispatchCar, path: DispatchPath): DriveResult {
  const visited = [path.stops[0]];
  for (const at of path.stops.slice(1)) {
    const approach = visited[visited.length - 1];
    const bay = mission.bays.find(bay => bay.stop === at);
    const reason = roadBetween(mission, approach, at)?.closed ? 'closed'
      : positions[otherCar(car)] === at ? 'occupied'
      : car === 'long' && bay?.size === 'short' ? 'too-short' : undefined;
    if (reason) return {visited, obstacle: {at, approach, reason}};
    visited.push(at);
  }
  return {visited};
}

export function isParked(mission: Mission, stop: Stop | null) {
  return mission.bays.some(bay => bay.stop === stop);
}

export function isDispatchComplete(mission: Mission, positions: Positions) {
  return dispatchCars.every(car => mission.start[car] === null || isParked(mission, positions[car]));
}

export function newDispatchSession(mission = 0): Session {
  return {mission, positions: dispatchMissions[mission].start, moves: []};
}

export function recordDispatchMove(session: Session, car: DispatchCar, destination: Stop): Session {
  if (session.positions[car] === destination) return session;
  return {...session, positions: {...session.positions, [car]: destination}, moves: [...session.moves.slice(-23), session.positions]};
}

export function undoDispatchMove(session: Session): Session {
  return session.moves.length > 0
    ? {...session, positions: session.moves[session.moves.length - 1], moves: session.moves.slice(0, -1)}
    : session;
}

const storageKey = 'carplayground-dispatch-v1';
export function restoreDispatch(): Session {
  try {
    const stored: Partial<Session> = JSON.parse(sessionStorage.getItem(storageKey) ?? '{}');
    const mission = Number.isInteger(stored.mission) ? dispatchMissions[stored.mission!] : undefined;
    if (mission) {
      const stops = new Set(mission.roads.flatMap(({from, to}) => [from, to]));
      const valid = (positions: Positions | undefined) => positions && positions.short !== positions.long && !mission.bays.some(bay => bay.stop === positions.long && bay.size === 'short') &&
        dispatchCars.every(car => mission.start[car] === null ? positions[car] === null : positions[car] !== null && stops.has(positions[car]));
      if (valid(stored.positions) && Array.isArray(stored.moves) && stored.moves.length <= 24 && stored.moves.every(valid)) {
        return stored as Session;
      }
    }
  } catch {
    // A blocked storage API or outdated snapshot starts a fresh board.
  }
  return newDispatchSession();
}

export function saveDispatch(session: Session) {
  try { sessionStorage.setItem(storageKey, JSON.stringify(session)); }
  catch { /* The active board remains usable with storage disabled. */ }
}
