export const creekStops = {
  yard: {x: 17, y: 65, bank: 'west'},
  ramp: {x: 38, y: 45, bank: 'west'},
  plate: {x: 34, y: 73, bank: 'west'},
  bank: {x: 37, y: 57, bank: 'west'},
  meadow: {x: 71, y: 45, bank: 'east'},
  hinge: {x: 63, y: 63, bank: 'east'},
} as const;

export type CreekStop = keyof typeof creekStops;
type MoveKind = 'roll' | 'jump' | 'short';
export type CreekTrail = {from: CreekStop; to: CreekStop; kind: MoveKind};
export type CreekState = {
  car: CreekStop;
  partner: 'far' | 'home';
  latched: boolean;
  trails: CreekTrail[];
};
export type CreekEvent = 'short' | 'plate' | 'jump' | 'latch' | 'home' | 'shore';
export type CreekAction =
  | {type: 'drive'; to: CreekStop}
  | {type: 'launch'; distance: number; longCar: boolean}
  | {type: 'latch'}
  | {type: 'partner'};
export type CreekResult = {state: CreekState; event?: CreekEvent; trail?: CreekTrail};
export type CreekGame = {state: CreekState; undo: CreekState[]};

const trailLimit = 8;
const undoLimit = 16;
export const creekStorageKey = 'carplayground-town-creek-v1';

export function startCreek(): CreekGame {
  return {state: {car: 'yard', partner: 'far', latched: false, trails: []}, undo: []};
}

export function creekBridge(state: CreekState) {
  return state.latched ? 'fixed' : state.car === 'plate' ? 'temporary' : 'raised';
}

export function canCrossCreek(state: CreekState) {
  return creekBridge(state) !== 'raised';
}

export function canDriveCreek(state: CreekState, to: CreekStop) {
  return state.car !== to && (creekStops[state.car].bank === creekStops[to].bank || state.latched);
}

export function canLaunchCreek(stop: CreekStop) {
  return stop === 'yard' || stop === 'bank' || stop === 'ramp';
}

export function launchLength(distance: number, longCar: boolean) {
  return distance >= (longCar ? 53 : 42) ? 'jump' : 'short';
}

function drive(state: CreekState, to: CreekStop, kind: MoveKind, event?: CreekEvent): CreekResult {
  if (state.car === to) return {state, event};
  const trail = {from: state.car, to, kind};
  return {state: {...state, car: to, trails: [...state.trails.slice(1 - trailLimit), trail]}, event, trail};
}

export function playCreek(state: CreekState, action: CreekAction): CreekResult {
  switch (action.type) {
    case 'drive':
      if (!canDriveCreek(state, action.to)) return {state};
      return drive(state, action.to, 'roll', action.to === 'plate' && !state.latched ? 'plate' : undefined);
    case 'launch': {
      if (!canLaunchCreek(state.car)) return {state};
      const result = launchLength(action.distance, action.longCar);
      return drive(state, result === 'jump' ? 'meadow' : 'bank', result, result);
    }
    case 'latch':
      if (state.latched || creekStops[state.car].bank !== 'east') return {state};
      return {state: {...state, latched: true}, event: 'latch'};
    case 'partner':
      if (!canCrossCreek(state)) return {state, event: 'shore'};
      return state.partner === 'far'
        ? {state: {...state, partner: 'home'}, event: 'home'}
        : {state: {...state, partner: 'far'}};
  }
}

export function commitCreek(game: CreekGame, state: CreekState): CreekGame {
  return state === game.state ? game : {state, undo: [...game.undo.slice(1 - undoLimit), game.state]};
}

export function undoCreek(game: CreekGame): CreekGame {
  const previous = game.undo.at(-1);
  return previous ? {state: previous, undo: game.undo.slice(0, -1)} : game;
}

function validStop(value: unknown): value is CreekStop {
  return typeof value === 'string' && Object.hasOwn(creekStops, value);
}

function validState(state: Partial<CreekState> | null | undefined): state is CreekState {
  return !!state && validStop(state.car) && (state.partner === 'far' || state.partner === 'home') &&
    typeof state.latched === 'boolean' && Array.isArray(state.trails) && state.trails.length <= trailLimit &&
    state.trails.every(trail => !!trail && validStop(trail.from) && validStop(trail.to) &&
      (trail.kind === 'roll' || trail.kind === 'jump' || trail.kind === 'short'));
}

export function readCreek(raw: string | null): CreekGame {
  try {
    const game = JSON.parse(raw ?? 'null') as Partial<CreekGame> | null;
    if (validState(game?.state) && Array.isArray(game.undo) && game.undo.length <= undoLimit && game.undo.every(validState)) {
      return {state: game.state, undo: game.undo};
    }
  } catch { /* A damaged local draft can start over. */ }
  return startCreek();
}

export function loadCreek() {
  try { return readCreek(localStorage.getItem(creekStorageKey)); }
  catch { return startCreek(); }
}

export function saveCreek(game: CreekGame) {
  try {
    localStorage.setItem(creekStorageKey, JSON.stringify(game));
    return true;
  } catch { return false; }
}

export function clearCreekProgress() {
  try { localStorage.removeItem(creekStorageKey); }
  catch { /* The browser may restrict access to local drafts. */ }
}
