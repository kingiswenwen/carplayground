import type {Point} from './shelf';

// World units are metres, +X right, +Z toward the child. The Blender authoring
// pass and the renderer use the same camera and inverse ground projection.
export const matCamera = {width: 600, height: 423, fov: 34, elevation: 29.5, distance: 24};
const {width, height, fov, elevation, distance} = matCamera;
const focal = height / (2 * Math.tan((fov * Math.PI) / 360));
const sin = Math.sin((elevation * Math.PI) / 180),
  cos = Math.cos((elevation * Math.PI) / 180);

// Intersect a ray through a logical playmat point with Y=0. SVG pointer events
// are already expressed in this coordinate space, independent of CSS scale.
export function matGround(p: Point) {
  const dy = p.y - height / 2;
  const z = (dy * distance) / (focal * sin + dy * cos);
  return {x: ((p.x - width / 2) * (distance - z * cos)) / focal, z};
}

export function projectMat(x: number, y: number, z: number): Point {
  const k = focal / (distance - y * sin - z * cos);
  return {x: width / 2 + x * k, y: height / 2 + (z * sin - y * cos) * k};
}

// Extra margin is part of the lens and the SVG viewBox together. Never bend
// a child's gesture or the original path to fit the car near the screen edge.
export const matFrame = {left: -67.5, top: -61, width: 735, height: 518.175};
