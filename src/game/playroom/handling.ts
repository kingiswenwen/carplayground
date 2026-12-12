import {limit, type Point} from './shelf';

// Compare in screen pixels: zooming the toy or rotating the device must not change a tap into a drag.
export const gestureSlop = (pointer: string, draggable: boolean) =>
  pointer === 'mouse' ? (draggable ? 4 : 6) : draggable ? 7 : 14;

export const deck = {left: 194, span: 84, start: 88, end: 536, wheelLead: 49};
export const bridgeSlots = Array.from({length: 3}, (_, i) => ({
  x: deck.left + (i + 0.5) * deck.span,
  y: 260,
}));
export function driveLimit(slots: readonly (number | null)[]) {
  const gap = slots.indexOf(null);
  return gap < 0 ? deck.end : deck.left + gap * deck.span - deck.wheelLead;
}
export function boardUnderWheel(carX: number) {
  const i = Math.floor((carX - deck.left) / deck.span);
  return i >= 0 && i < 3 ? i : -1;
}

export type Patch = 'mud' | 'wet' | 'foam' | 'clean';
export type WashTool = 'sponge' | 'hose';
export const patchCount = 12;
export const newMud = (): Patch[] => Array<Patch>(patchCount).fill('mud');
export function dirtSpots(lap: number): Point[] {
  // Three broad hand-sized areas on the body. Shift the splatter a little after another mud bath.
  return Array.from({length: patchCount}, (_, i) => {
    const group = Math.floor(i / 4),
      part = i % 4;
    return {
      x: 209 + group * 110 + [-21, 6, 26, -8][part] + [0, 8, -9][(lap + group) % 3],
      y: 216 + [-4, -16, 6, 17][part] + [0, 5, -4][(lap + group) % 3],
    };
  });
}
export function distanceToStroke(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const t = limit(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
export function washStroke(
  state: readonly Patch[],
  spots: readonly Point[],
  tool: WashTool,
  a: Point,
  b: Point,
  radius: number,
): Patch[] {
  return state.map((v, i) => {
    if (distanceToStroke(spots[i], a, b) > radius || v === 'clean') return v;
    if (tool === 'sponge') return 'foam';
    return v === 'foam' ? 'clean' : 'wet';
  });
}
