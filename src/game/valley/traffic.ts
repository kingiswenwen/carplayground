// The swept volumes of the leaf, hull and vehicle, independent of camera and frame rate.
export const JOINT = 2.9,
  ARM = 2.875,
  MAX_ANGLE = 72,
  DECK_WIDTH = 2.64;
export const HULL_LENGTH = 2.212,
  BRIDGE_EDGE = 0.29;
const safeWidth = 1.86 + 0.65;
export const opening = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  return 2 * (JOINT - ARM * Math.cos(a) - 0.299 * Math.sin(a));
};
export const CLEAR = Array.from({length: MAX_ANGLE + 1}, (_, a) => a).find((a) => opening(a) >= safeWidth)!;
export type FerryState = {car: number; boat: number; degree: number; reach: number};
export const occupied = (x: number, reach: number) => Math.abs(x) < JOINT + reach + 0.04;
export const floating = (z: number) => Math.abs(z) < DECK_WIDTH * 0.5 + HULL_LENGTH * 0.5 + BRIDGE_EDGE;
export const safeHeight = ({car, boat, reach}: FerryState, desired: number) =>
  occupied(car, reach) ? 0 : Math.min(MAX_ANGLE, Math.max(floating(boat) ? CLEAR : 0, desired));
export function safeCar(s: FerryState, desired: number) {
  if (s.degree < 0.001 && !floating(s.boat)) return desired;
  const limit = JOINT + s.reach + 0.15;
  return s.car < 0 ? Math.min(-limit, desired) : Math.max(limit, desired);
}
export const safeBoat = (s: FerryState, desired: number) => {
  if (s.degree >= CLEAR && !occupied(s.car, s.reach)) return desired;
  const limit = DECK_WIDTH * 0.5 + HULL_LENGTH * 0.5 + BRIDGE_EDGE + 0.08;
  return s.boat < 0 ? Math.min(-limit, desired) : Math.max(limit, desired);
};
export function continuousDeck(slots: readonly number[], fromX: number, destX: number, axle: number) {
  const n = slots.length;
  const dx = Math.sign(destX - fromX);
  if (!dx) return fromX;
  const edge = fromX + dx * axle,
    span = (JOINT * 2) / n;
  for (let i = 0; i < n; i++) {
    const j = dx > 0 ? i : n - 1 - i;
    if (slots[j] !== -1) continue;
    const bound = -JOINT + (j + (dx > 0 ? 0 : 1)) * span;
    if ((edge - bound) * dx > 0.05) continue;
    const cap = bound - dx * (axle + 0.045);
    if ((destX - cap) * dx > 0) return dx > 0 ? Math.max(cap, fromX) : Math.min(cap, fromX);
  }
  return destX;
}
export function boardInUse(i: number, x: number, halfLength: number) {
  const bound = -JOINT + ((i + 0.5) * 2 * JOINT) / 3;
  return Math.abs(x - bound) < halfLength + JOINT / 3;
}
