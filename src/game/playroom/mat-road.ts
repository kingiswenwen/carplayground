import {boundMat, rollMat, type MatState} from './drive-mat';
import {distance, limit, type Point} from './shelf';

// The road that is drawn and the road driven on come from the same cubic spans.
const start: Point = {x: 167, y: 333};
const spans = [
  [61, 338, 50, 248, 124, 180],
  [198, 112, 282, 198, 363, 178],
  [444, 158, 525, 147, 518, 224],
  [511, 301, 415, 281, 330, 314],
  [245, 347, 210, 355, 167, 333],
] as const;
export const matRoadPath = `M${start.x} ${start.y}` + spans.map((v) => 'C' + v.join(' ')).join('') + 'Z';
const ring: Point[] = [];
let from = start;
for (const [ax, ay, bx, by, x, y] of spans) {
  for (let j = 0; j < 18; j++) {
    const t = j / 18,
      u = 1 - t;
    ring.push({
      x: from.x * u ** 3 + 3 * ax * u * u * t + 3 * bx * u * t * t + x * t ** 3,
      y: from.y * u ** 3 + 3 * ay * u * u * t + 3 * by * u * t * t + y * t ** 3,
    });
  }
  from = {x, y};
}
function nearest(p: Point) {
  return ring.reduce((n, q, i) => (distance(q, p) < distance(ring[n], p) ? i : n), 0);
}
function arc(a: number, b: number, step: number) {
  const points = [ring[a]];
  let length = 0;
  while (a !== b) {
    const n = (a + step + ring.length) % ring.length;
    length += distance(ring[a], ring[n]);
    points.push(ring[n]);
    a = n;
  }
  return {points, length};
}
export function planMatTrip(a: Point, target: Point, byRoad: boolean) {
  const b = boundMat(target);
  let pts: Point[] = [a, b];
  if (byRoad && distance(a, b) > 48) {
    const i = nearest(a),
      j = nearest(b),
      cw = arc(i, j, 1),
      ccw = arc(i, j, -1);
    pts = [a, ...(cw.length < ccw.length ? cw : ccw).points, b];
  }
  const points = pts.filter((p, i) => !i || distance(p, pts[i - 1]) > 0.001);
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + distance(points[i - 1], points[i]));
  return {points, lengths, total: lengths.at(-1)!};
}
export function travelMat(s: MatState, trip: ReturnType<typeof planMatTrip>, before: number, after: number) {
  const d = limit(after, 0, 1) * trip.total,
    prev = before * trip.total;
  let state = s;
  for (let i = 1; i < trip.points.length; i++) {
    const stop = trip.lengths[i];
    if (stop <= prev) continue;
    const a = trip.points[i - 1],
      b = trip.points[i];
    if (stop <= d) {
      state = rollMat(state, b);
      continue;
    }
    if (d > trip.lengths[i - 1]) {
      const t = (d - trip.lengths[i - 1]) / (stop - trip.lengths[i - 1]);
      state = rollMat(state, {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t});
    }
    break;
  }
  return state;
}

// Authoring uses the exact same road samples as tap-to-travel.
export const matRoadPoints: readonly Readonly<Point>[] = ring;
