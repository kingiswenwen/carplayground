import {creekStops, type CreekTrail} from './creek';

export type CreekPoint = {x: number; y: number};
type Pose = {point: CreekPoint; at: number; height?: number; tilt?: number; load?: number; heading?: number; size?: number};
export type CreekMotionKind = 'roll' | 'jump' | 'short' | 'cross' | 'return' | 'blocked';

export const farPartner = {x: 82, y: 58};
export const homePartner = {x: 17, y: 32};
export const westCrossing = {x: 42, y: 58};
export const eastCrossing = {x: 61, y: 58};
const rampEnd = {x: 40, y: 45};
const leftMouth = {x: 46, y: 44};
const rightMouth = {x: 63, y: 44};
const landing = {x: 69, y: 45};
const garageDriveway = {x: 24, y: 48};
const easing = 'cubic-bezier(.22,.64,.32,1)';

export function drivingPath(trail: CreekTrail): CreekPoint[] {
  const from = creekStops[trail.from];
  const to = creekStops[trail.to];
  if (trail.kind === 'jump') return [from, rampEnd, rightMouth, to];
  if (from.bank === to.bank) return [from, to];
  return from.bank === 'west' ? [from, westCrossing, eastCrossing, to] : [from, eastCrossing, westCrossing, to];
}

function jumpCourse(start: CreekPoint, box: DOMRect, distance: number): Pose[] {
  const lift = Math.min(69, box.height * .19) * Math.min(1.3, .86 + distance / 190);
  return [
    {point: start, at: 0, load: -.07, tilt: 3},
    {point: rampEnd, at: .26, tilt: -11},
    {point: leftMouth, at: .37, height: lift * .37, tilt: -16},
    {point: {x: 53, y: 45}, at: .53, height: lift, tilt: -4},
    {point: rightMouth, at: .69, height: lift * .62, tilt: 12},
    {point: landing, at: .81, load: -.19, tilt: 7},
    {point: creekStops.meadow, at: .88, height: 3, tilt: -3},
    {point: creekStops.meadow, at: 1},
  ];
}

function shortCourse(start: CreekPoint, distance: number): Pose[] {
  const attempt = Math.max(0, Math.min(1, distance / 53));
  return [
    {point: start, at: 0, load: -.07},
    {point: {x: 32, y: 49}, at: .32, tilt: -8},
    {point: {x: 39 + attempt * 3, y: 51}, at: .51, height: 3 + attempt * 8, tilt: -12},
    {point: {x: 39 + attempt, y: 55}, at: .69, load: -.14, tilt: 9},
    {point: creekStops.bank, at: .85, tilt: -3},
    {point: creekStops.bank, at: 1},
  ];
}

function heading(from: CreekPoint, to: CreekPoint, box: DOMRect) {
  return Math.atan2((to.y - from.y) * box.height, (to.x - from.x) * box.width) * 180 / Math.PI;
}

function rollCourse(points: CreekPoint[], box: DOMRect): Pose[] {
  const last = points.length - 1;
  return points.map((point, i) => ({
    point,
    at: i / last,
    heading: i === last ? heading(points[i - 1], point, box) : heading(point, points[i + 1], box),
  }));
}

function crossCourse(atHome: boolean, box: DOMRect): Pose[] {
  const points = [farPartner, eastCrossing, {x: 58, y: 58}, {x: 51, y: 58}, westCrossing, garageDriveway, homePartner];
  const course = rollCourse(atHome ? [...points].reverse() : points, box);
  const timing = [.08, .22, .33, .46, .58, .81, 1];
  const entrance = {...course[0], at: 0, size: atHome ? .64 : 1};
  return [entrance, ...course.map((pose, index) => ({
    ...pose, at: timing[index], height: index === 2 ? 3 : index === 4 ? 2 : 0,
    load: index === 3 ? -.04 : 0,
    size: atHome && index === 0 ? .64 : !atHome && index === course.length - 1 ? .64 : 1,
    heading: !atHome && index === course.length - 1 ? -114 : pose.heading,
  }))];
}

// Keep hit testing at the ground position while the body and its shadow show the height of the jump.
function frames(poses: Pose[], origin: CreekPoint, box: DOMRect, defaultHeading: number) {
  const ground: Keyframe[] = [];
  const body: Keyframe[] = [];
  const shadow: Keyframe[] = [];
  let turn = poses[0].heading ?? defaultHeading;
  for (const pose of poses) {
    const {point, at: offset, height = 0, tilt = 0, load = 0, size = 1} = pose;
    const x = (point.x - origin.x) * box.width / 100;
    const y = (point.y - origin.y) * box.height / 100;
    if (pose.heading !== undefined) turn += ((pose.heading - turn + 540) % 360) - 180;
    const scale = size + height / 530;
    ground.push({offset, transform: `translate3d(${x}px,${y}px,0)`});
    body.push({offset, transform: `translateY(${-height}px) rotate(${turn + tilt}deg) scale(${scale - load * .3},${scale + load})`});
    shadow.push({offset, transform: `rotate(${turn}deg) scale(${1 - height / 230})`, opacity: Math.max(.13, .44 - height / 220)});
  }
  return {ground, body, shadow};
}

export function creekMotion({
  kind, origin, points, box, atHome, distance,
}: {
  kind: CreekMotionKind; origin: CreekPoint; points: CreekPoint[]; box: DOMRect; atHome: boolean; distance: number;
}) {
  const start = points[0];
  const poses = kind === 'jump' ? jumpCourse(start, box, distance)
    : kind === 'short' ? shortCourse(start, distance)
    : kind === 'cross' ? crossCourse(atHome, box)
    : kind === 'blocked' ? [
      {point: origin, at: 0}, {point: {x: origin.x + (atHome ? 2 : -3), y: origin.y}, at: .44, load: -.07}, {point: origin, at: 1},
    ] : rollCourse(points, box);
  const duration = kind === 'jump' ? 920 : kind === 'short' ? 620 : kind === 'cross' ? 1220
    : kind === 'blocked' ? 290 : kind === 'return' ? 180 : 360;
  // Explicit offsets keep the takeoff, landing, and crossings in sync with their effects.
  const options: KeyframeAnimationOptions = {duration, easing: kind === 'roll' || kind === 'return' ? easing : 'linear', fill: 'forwards'};
  return {...frames(poses, origin, box, kind === 'blocked' && !atHome ? 180 : 0), options};
}
