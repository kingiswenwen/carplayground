import {Vector2, CubicBezierCurve, LineCurve, CurvePath} from 'three';
export interface VehicleBox {
  x: number;
  z: number;
  yaw: number;
  length: number;
  width: number;
}
export type Lane = {x: number; station: number};
export const laneX = (i: number) => (i === 0 ? -2.45 : 2.45);
export const laneZ = (i: number) => 5.275 + i * 0.225;
export const initialX = (i: number) => (i === 0 ? 5.024 : -5.024);
export const sill = -0.572;
export const line = 1.82;
export const bayHalf = 2.017;
export function road(i: number, dest: number, parkZ: number) {
  const a = initialX(i),
    z = laneZ(i),
    b = laneX(dest);
  const curve = new CubicBezierCurve(
    new Vector2(a, z),
    new Vector2(a * 0.763, z - 1.509),
    new Vector2(b, line + 2.031),
    new Vector2(b, line),
  );
  const path = new CurvePath<Vector2>();
  path.add(curve);
  path.add(new LineCurve(new Vector2(b, line), new Vector2(b, parkZ)));
  const length = path.getLength();
  function at(meters: number) {
    const t = Math.max(0, Math.min(1, meters / length));
    const pos = path.getPoint(t),
      heading = path.getTangent(t);
    return {x: pos.x, z: pos.y, yaw: Math.atan2(-heading.y, heading.x)};
  }
  return {at, length, entry: curve.getLength()};
}
// Separating axes for the two oriented rectangles (including mirrors).
export function touching(a: VehicleBox, b: VehicleBox, margin = 0.022) {
  const axes = (r: VehicleBox) => [
    [Math.cos(r.yaw), -Math.sin(r.yaw)],
    [Math.sin(r.yaw), Math.cos(r.yaw)],
  ];
  const aa = axes(a),
    bb = axes(b);
  for (const [x, z] of [...aa, ...bb]) {
    const projection = (p: number[]) => Math.abs(x * p[0] + z * p[1]);
    const gap = Math.abs((a.x - b.x) * x + (a.z - b.z) * z);
    const widths =
      0.5 *
      (a.length * projection(aa[0]) +
        a.width * projection(aa[1]) +
        b.length * projection(bb[0]) +
        b.width * projection(bb[1]));
    if (gap >= widths + margin) return false;
  }
  return true;
}
export function touchesWall(v: VehicleBox) {
  for (const center of [laneX(0), laneX(1)]) {
    for (const s of [-1, 1])
      if (
        touching(
          v,
          {x: center + s * 2.186, z: sill - 2.699, yaw: Math.PI / 2, length: 5.585, width: 0.343},
          0.015,
        )
      )
        return true;
  }
  return false;
}
export function parkingStop(axle: number, radius: number, depth: number) {
  const blockZ = sill - depth + 0.964;
  const reach = Math.sqrt(Math.max(0, radius * radius - Math.max(0, radius - 0.24) ** 2));
  return blockZ + 0.155 + axle + reach;
}
