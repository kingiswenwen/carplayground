import {maximumInkPoints, maximumWorkshopRuns, validInkPoint, type Run, type Scenario, type Snapshot} from './rules';

export type SavedBoard = {
  variant: number;
  snapshot: Snapshot;
  undo: Snapshot[];
  artwork?: {id: string; caption: string; saved: boolean};
};
type CompactSnapshot = Omit<Snapshot, 'runs'> & {runs: number[]};
type CompactBoard = Omit<SavedBoard, 'snapshot' | 'undo'> & {
  snapshot: CompactSnapshot;
  undo: CompactSnapshot[];
  sharedRuns: Run[];
};
const prefix = 'carplayground-workshop-v2:';
const keyFor = (mission: string, carId: string) => `${prefix}${mission}:${carId}`;

function unpack(board: SavedBoard | CompactBoard | null): SavedBoard | null {
  if (!board || !('sharedRuns' in board)) return board;
  if (!Array.isArray(board.sharedRuns) || board.sharedRuns.length > maximumWorkshopRuns + 24 || !Array.isArray(board.undo)) return null;
  const {sharedRuns, ...draft} = board;
  const snapshot = (state: CompactSnapshot): Snapshot => ({
    ...state,
    runs: state.runs.map(index => sharedRuns[index]),
  });
  return {...draft, snapshot: snapshot(draft.snapshot), undo: draft.undo.map(snapshot)};
}

function pack(board: SavedBoard): SavedBoard | CompactBoard {
  if (![board.snapshot, ...board.undo].some(state => state.runs.some(run => run.points))) return board;
  // Each undo snapshot shares the earlier strokes. Store their points once.
  const sharedRuns: Run[] = [];
  const indexes = new Map<Run, number>();
  const earlierRuns = new Map<string, number>();
  const snapshot = (state: Snapshot): CompactSnapshot => ({
    ...state,
    runs: state.runs.map(run => {
      const index = indexes.get(run);
      if (index !== undefined) return index;
      // Older drafts decoded each copy of a drive as a separate object.
      const key = run.points ? undefined : JSON.stringify(run);
      const earlier = key === undefined ? undefined : earlierRuns.get(key);
      const packed = earlier ?? sharedRuns.push(run) - 1;
      indexes.set(run, packed);
      if (key !== undefined) earlierRuns.set(key, packed);
      return packed;
    }),
  });
  return {...board, snapshot: snapshot(board.snapshot), undo: board.undo.map(snapshot), sharedRuns};
}

function validSnapshot(scenario: Scenario, value: Snapshot | undefined) {
  const stops = new Set(scenario.stops.map(stop => stop.id));
  return !!value?.cars && !!value.cargo && !!value.choices && Array.isArray(value.runs) &&
    Array.isArray(value.trials) && value.runs.length <= maximumWorkshopRuns && value.trials.length <= 12 &&
    scenario.vehicles.every(car => stops.has(value.cars[car.id])) &&
    new Set(scenario.vehicles.map(car => value.cars[car.id])).size === scenario.vehicles.length &&
    (scenario.controls ?? []).every(control => control.options.some(option => option.id === value.choices[control.id])) &&
    (scenario.cargo ?? []).every(item => {
      const location = value.cargo[item.id];
      return location?.at === 'stop' ? stops.has(location.id) :
        location?.at === 'car' && scenario.vehicles.some(car => car.id === location.id);
    }) &&
    value.runs.every(run => run && scenario.vehicles.some(car => car.id === run.vehicle) &&
      Array.isArray(run.stops) && run.stops.length <= scenario.stops.length && run.stops.every((id: string) => stops.has(id)) &&
      (run.points === undefined || scenario.freeDraw && Array.isArray(run.points) &&
        run.points.length >= 2 && run.points.length <= maximumInkPoints &&
        run.points.every(validInkPoint)) &&
      (run.ink === undefined || /^#[0-9a-f]{6}$/i.test(run.ink))) &&
    value.trials.every(trial => trial && Number.isInteger(trial.distance) && trial.distance >= 1 && trial.distance <= 12);
}

export function readWorkshop(mission: string, carId: string, scenarios: readonly Scenario[]): SavedBoard | undefined {
  try {
    const board = unpack(JSON.parse(sessionStorage.getItem(keyFor(mission, carId)) ?? 'null'));
    if (!board) return;
    const scenario = Number.isInteger(board.variant) ? scenarios[board.variant] : undefined;
    if (scenario && validSnapshot(scenario, board.snapshot) && Array.isArray(board.undo) &&
        board.undo.length <= 24 && board.undo.every(state => validSnapshot(scenario, state))) {
      const work = board.artwork;
      if (work && (!/^[\w-]{1,100}$/.test(work.id) || typeof work.caption !== 'string' || work.caption.length > 80 || typeof work.saved !== 'boolean')) {
        delete board.artwork;
      }
      return board;
    }
  } catch {
    // A stale snapshot never prevents starting a fresh game.
  }
}

export function saveWorkshop(mission: string, carId: string, board: SavedBoard) {
  try { sessionStorage.setItem(keyFor(mission, carId), JSON.stringify(pack(board))); }
  catch { /* The active board still works if the browser has blocked storage. */ }
}

export function retireDispatchDraft() {
  try { sessionStorage.removeItem('carplayground-dispatch-v1'); }
  catch { /* Ignore storage restrictions. */ }
}

export function clearWorkshopProgress() {
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index--) {
      const key = sessionStorage.key(index);
      if (key?.startsWith(prefix)) sessionStorage.removeItem(key);
    }
  } catch { /* A blocked sessionStorage must not roll back user data. */ }
  retireDispatchDraft();
}
