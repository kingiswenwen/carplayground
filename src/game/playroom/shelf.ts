import type {ActivityId} from '../../domain/content-ids';

export type Station = 'wash' | 'picnic' | 'ramp' | 'light' | 'wheels' | 'crossing';
export type ToyId = ActivityId;

export const stationInfo: Record<Station, {ink: string; paper: string; sky: string}> = {
  wash: {ink: '#146f7e', paper: '#d6f0ea', sky: '#a4dde0'},
  picnic: {ink: '#627536', paper: '#e8efbf', sky: '#c8e4bf'},
  ramp: {ink: '#92551b', paper: '#ffe8b4', sky: '#ffd199'},
  light: {ink: '#5d507f', paper: '#e6def4', sky: '#3d496d'},
  wheels: {ink: '#756144', paper: '#f7e4b7', sky: '#ebcd94'},
  crossing: {ink: '#5b7245', paper: '#e3ecc9', sky: '#c0dfcf'},
};

export type Point = {x: number; y: number};
export const limit = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const restoreNumber = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? limit(value, min, max) : fallback;
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const snap = (a: Point, b: Point, gentle: boolean) => distance(a, b) < (gentle ? 98 : 72);
export const jumpDistance = (pull: number, sand: boolean) =>
  Math.round((160 + limit(pull, 0, 125) * 1.74) * (sand ? 0.76 : 1));
export function nearestSlot(point: Point, slots: Point[], occupied: number[], gentle: boolean) {
  return slots
    .map((p, i) => ({i, d: distance(p, point), accepted: snap(p, point, gentle)}))
    .filter((s) => s.accepted && !occupied.includes(s.i))
    .sort((a, b) => a.d - b.d)[0]?.i;
}
