import {isStop, isRide, type Moment} from '../domain/expeditions';
import {isCue} from '../domain/discovery';
import {loadValue, saveValue} from '../game/valley/trip';

// Only game graphics are used. Keep one small postcard per story in the current
// tab, and just the active chain (up to three stops) across launches.
const recent = new Map<string, Moment>();
const memoryKey = 'story-ride';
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
  temporary = saveValue(memoryKey, ride) ? undefined : ride;
}
export function addStop(moment: Moment) {
  const ride = readRide();
  // A stale back/forward entry can't append a duplicate or make a fourth stop.
  const next = [...ride, moment];
  if (isRide(next)) writeRide(next);
}
export function resetStoryMoments() {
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
