import {distance, limit, type Point} from './shelf';

export const matStops = {mud: {x: 167, y: 333}, wash: {x: 124, y: 180}, mill: {x: 465, y: 202}} as const;
export type MatStop = keyof typeof matStops;
export type Print = Point & {angle: number};
export type MatState = {
  p: Point;
  face: number;
  tilt: number;
  muddy: boolean;
  zone: MatStop | null;
  last: Print | null;
  prints: Print[];
  blades: number;
  effect: MatStop | null;
  serial: number;
};
export const startMat = (): MatState => ({
  p: {x: 318, y: 316},
  face: 1,
  tilt: -5,
  muddy: false,
  zone: null,
  last: null,
  prints: [],
  blades: 0,
  effect: null,
  serial: 0,
});
export const boundMat = (p: Point): Point => ({x: limit(p.x, 60, 540), y: limit(p.y, 118, 380)});
export function matZone(p: Point): MatStop | null {
  for (const name of ['mud', 'wash', 'mill'] as const) {
    const c = matStops[name];
    if (
      ((p.x - c.x) / (name === 'mud' ? 68 : 51)) ** 2 + ((p.y - c.y) / (name === 'mud' ? 33 : 42)) ** 2 <=
      1
    )
      return name;
  }
  return null;
}
// Process intervening terrain as well as the endpoint: fast fingers and reduced-motion
// tap travel visit the same mud/water/wind as slowly moving across the mat.
export function rollMat(old: MatState, point: Point): MatState {
  const p = boundMat(point),
    a = old.p,
    dx = p.x - a.x,
    dy = p.y - a.y,
    length = distance(a, p);
  if (!length) return old;
  const n = Math.ceil(length / 7);
  let {zone, muddy, blades, last, serial, effect} = old;
  const prints = old.prints.slice();
  for (let i = 1; i <= n; i++) {
    const q = {x: a.x + (dx * i) / n, y: a.y + (dy * i) / n},
      z = matZone(q);
    if (z && z !== zone) {
      serial++;
      effect = z;
      if (z === 'mud') muddy = true;
      else if (z === 'wash') muddy = false;
    }
    if (z === 'mill') blades = (blades + (length / n) * 1.9) % 360;
    if (muddy && (!last || distance(last, q) >= 12)) {
      last = {...q, angle: (Math.atan2(dy, dx) * 180) / Math.PI};
      prints.push(last);
    }
    zone = z;
  }
  return {
    p,
    zone,
    muddy,
    blades,
    serial,
    effect,
    last,
    prints: prints.slice(-65),
    tilt: limit(((Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI) * 0.4, -21, 21),
    face: Math.abs(dx) < 0.4 ? old.face : Math.sign(dx),
  };
}
