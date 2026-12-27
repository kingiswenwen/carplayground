import {isStop, isRide, type Moment, type Stop} from '../domain/expeditions';
import {isCue} from '../domain/discovery';
import {loadValue, saveValue} from '../game/valley/trip';

// Only game graphics are used. Keep one small postcard per story in the current
// tab, and just the active chain (up to three stops) across launches.
const recent = new Map<string, Moment>();
const memoryKey = 'story-ride';
const nextKey = 'story-ride-current';
const optionsKey = 'story-ride-options';
export function readOffset() {
  const index = loadValue<number>(optionsKey, 0);
  return Number.isSafeInteger(index) && index >= 0 ? index : 0;
}
export function saveOffset(index: number) {
  saveValue(optionsKey, index);
}
export function clearStop() {
  pendingStop(null);
}
let inMemoryStop: Stop | null | undefined;
function pendingStop(stop: Stop | null) {
  inMemoryStop = saveValue(nextKey, stop) ? undefined : stop;
}
export function stationNumberFor(stop: string) {
  const ride = readRide();
  const index = ride.findIndex(item => item.stop === stop);
  return index < 0 ? Math.min(3, ride.length + 1) : index + 1;
}
export function rememberStop(stop: Stop) {
  if (isRide([...readRide(), {stop}])) pendingStop(stop);
}
export function unfinishedStop(ride: Moment[]) {
  const stop = inMemoryStop === undefined ? loadValue<unknown>(nextKey, null) : inMemoryStop;
  return isStop(stop) && isRide([...ride, {stop}]) ? stop : undefined;
}
let temporary: Moment[] | undefined;
function valid(value: unknown): value is Moment {
  if (!value || typeof value !== 'object') return false;
  const m = value as Partial<Moment>;
  return (
    isStop(m.stop) &&
    (m.fact === undefined || isCue(m.fact)) &&
    (m.photo === undefined ||
      (typeof m.photo === 'string' &&
        m.photo.length < 150000 &&
        /^data:image\/(jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(m.photo)))
  );
}
export function recentMoment(stop: string) {
  if (!isStop(stop)) return;
  const key = 'cartown-page/' + stop;
  if (recent.has(key)) return recent.get(key);
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    if (valid(value) && value.stop === stop) return value;
  } catch {
    /* Illustration remains available with disabled storage. */
  }
}
export function keepMoment(moment: Moment) {
  const key = 'cartown-page/' + moment.stop;
  recent.set(key, moment);
  try {
    sessionStorage.setItem(key, JSON.stringify(moment));
  } catch {
    /* Tab memory only. */
  }
}
export function readRide(): Moment[] {
  if (temporary) return temporary;
  const data = loadValue<unknown>(memoryKey, []);
  if (!Array.isArray(data) || data.length > 3 || !data.every(valid) || !isRide(data)) return [];
  return data;
}
export function writeRide(ride: Moment[]) {
  pendingStop(null);
  saveOffset(0);
  temporary = saveValue(memoryKey, ride) ? undefined : ride;
}
export function addStop(moment: Moment) {
  const ride = readRide();
  // A stale back/forward entry can't append a duplicate or make a fourth stop.
  const next = [...ride, moment];
  if (isRide(next)) writeRide(next);
}
// Completion saves the result immediately. The explicit return can then
// attach a postcard without appending the same stop a second time.
export function finishStop(moment: Moment) {
  const ride = readRide();
  if (ride.at(-1)?.stop === moment.stop) {
    if (moment.photo) writeRide([...ride.slice(0, -1), moment]);
  } else addStop(moment);
}
export function resetStoryMoments() {
  pendingStop(null);
  saveValue(optionsKey, null);
  recent.clear();
  temporary = undefined;
  saveValue(memoryKey, null);
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k?.startsWith('cartown-page/')) sessionStorage.removeItem(k);
    }
  } catch {
    /* No tab storage. */
  }
}
