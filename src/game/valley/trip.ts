import {paintHex, type ShowroomPaint} from '../../domain/showroom-paint';
import {vehicleModel} from '../../domain/vehicle-models';
import {isToy, type ToyId} from '../playroom/shelf';
export type LocationId = ToyId | 'welcome' | 'fork' | 'atlas' | 'trail' | 'draw';
export type Destination = LocationId | 'motors';
export type DriveState = {
  model: string;
  color: number;
  mud: number;
  guest: boolean;
  next: LocationId;
  challenge?: boolean;
};
export const key = 'cartown-valley-v1';
export const originalToy = 'pickup';
const empty: DriveState = {model: originalToy, color: 0xffb119, mud: 0, guest: false, next: 'fork'};
export function loadValue<T>(k: string, fallback: T): T {
  try {
    const value = JSON.parse(localStorage.getItem(key + '/' + k) ?? 'null');
    return value ?? fallback;
  } catch {
    return fallback;
  }
}
export function saveValue(k: string, x: unknown) {
  try {
    if (x == null) localStorage.removeItem(key + '/' + k);
    else localStorage.setItem(key + '/' + k, JSON.stringify(x));
    return true;
  } catch {
    return false;
  }
}
export const factoryPaint = (car: string): ShowroomPaint | null => {
  const q = loadValue<Partial<ShowroomPaint> | null>('coat/' + car, null);
  if (
    !q ||
    !(['matte', 'gloss', 'metallic'] as const).includes(q.finish!) ||
    !Number.isFinite(q.hue) ||
    !Number.isFinite(q.saturation) ||
    !Number.isFinite(q.brightness)
  )
    return null;
  if (
    q.hue! < 0 ||
    q.hue! > 360 ||
    q.brightness! < 0 ||
    q.brightness! > 100 ||
    q.saturation! < 0 ||
    q.saturation! > 100
  )
    return null;
  return q as ShowroomPaint;
};
export function savePaint(car: string, coat: ShowroomPaint | null) {
  saveValue('coat/' + car, coat);
}
export function readTrip(explicit?: string | null) {
  const data = loadValue<Partial<DriveState>>('trip', empty);
  const model =
    explicit === originalToy
      ? explicit
      : explicit && vehicleModel(explicit)
        ? explicit
        : data.model && vehicleModel(data.model)
          ? data.model
          : originalToy;
  const coat = factoryPaint(model);
  const last = data.next;
  const trip: DriveState = {
    model,
    color: coat ? Number.parseInt(paintHex(coat).slice(1), 16) : empty.color,
    mud: model === data.model && Number.isFinite(data.mud) ? Math.max(0, Math.min(1, data.mud!)) : 0,
    guest: model === data.model && data.guest === true,
    next: last && (isToy(last) || last === 'draw' || last === 'trail') ? last : 'fork',
  };
  if (data.challenge === true && last && isToy(last)) trip.challenge = true;
  return trip;
}
export function commit(t: DriveState) {
  return saveValue('trip', t);
}
export function href(dest: Destination, model?: string) {
  const path =
    dest === 'welcome'
      ? '/explore'
      : dest === 'fork' ||
          dest === 'atlas' ||
          dest === 'trail' ||
          dest === 'motors' ||
          dest === 'draw' ||
          dest === 'creek'
        ? '/explore/' + dest
        : '/play/' + dest;
  return '#' + path + (model ? '?car=' + encodeURIComponent(model) : '');
}
export function routeToValley(path: string): LocationId | undefined {
  const [_, section, activity] = path.split('/');
  if (path === '/play/dispatch') return 'D01';
  if (section === 'play' && isToy(activity)) return activity;
  if (section === 'explore') {
    if (!activity) return 'welcome';
    if (activity === 'fork') return 'fork';
    if (activity === 'draw' || activity === 'creek' || activity === 'trail' || activity === 'atlas')
      return activity;
    if (['parking', 'showroom', 'workshop', 'wash', 'park', 'studio', 'travel'].includes(activity))
      return 'atlas';
  }
  return undefined;
}

// Only the valley namespace belongs to this engine. Never clear unrelated browser data.
export function clearValleyProgress() {
  try {
    const prefix = key + '/';
    const keys = Array.from({length: localStorage.length}, (_, i) => localStorage.key(i));
    for (const item of keys) if (item?.startsWith(prefix)) localStorage.removeItem(item);
  } catch {
    /* An unavailable local store has nothing the game can restore here. */
  }
}
