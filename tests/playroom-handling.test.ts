import {describe, expect, it} from 'vitest';
import {
  boardUnderWheel,
  deck,
  dirtSpots,
  distanceToStroke,
  driveLimit,
  gestureSlop,
  newMud,
  washStroke,
  type Patch,
} from '../src/game/playroom/handling';

describe('手指与玩具之间的因果', () => {
  it('a wobbling finger can still tap, without treating a deliberate sweep as a button press', () => {
    expect(gestureSlop('touch', false)).toBeGreaterThan(9);
    expect(gestureSlop('touch', true)).toBeLessThan(12);
    expect(gestureSlop('mouse', true)).toBeLessThan(gestureSlop('touch', true));
  });
  it('the front wheel stops at the first gap, even when the child fills the far end first', () => {
    expect(driveLimit([null, null, 0])).toBe(deck.left - deck.wheelLead);
    expect(driveLimit([2, null, 0])).toBe(deck.left + deck.span - deck.wheelLead);
    expect(driveLimit([2, 1, 0])).toBe(deck.end);
  });
  it('a musical key follows where a plank was put, not the default order', () => {
    const slots = [2, 0, 1];
    expect(slots[boardUnderWheel(deck.left + 1)]).toBe(2);
    expect(slots[boardUnderWheel(deck.left + deck.span + 8)]).toBe(0);
    expect(boardUnderWheel(deck.end)).toBe(-1);
  });
  it('dry mud can get wet, rinsing removes only foam, and a clean patch stays clean', () => {
    const p = dirtSpots(0),
      a = p[0];
    let s = washStroke(newMud(), p, 'hose', a, a, 1);
    expect(s[0]).toBe('wet');
    expect(s.slice(1)).toEqual(newMud().slice(1));
    s = washStroke(s, p, 'sponge', a, a, 1);
    expect(s[0]).toBe('foam');
    s = washStroke(s, p, 'hose', a, a, 1);
    expect(s[0]).toBe('clean');
    expect(washStroke(s, p, 'sponge', a, a, 1)[0]).toBe('clean');
  });
  it('fast sparse pointer samples wash along their segment, never the rest of the car', () => {
    expect(distanceToStroke({x: 5, y: 2}, {x: 0, y: 0}, {x: 10, y: 0})).toBe(2);
    const p = dirtSpots(0),
      s = washStroke(newMud(), p, 'sponge', {x: 100, y: 217}, {x: 345, y: 217}, 42);
    expect(s.slice(0, 8)).toEqual(Array(8).fill('foam'));
    expect(s.slice(8)).toEqual(Array(4).fill('mud'));
  });
  it('after another mud bath, three accessible tap targets still cover every patch', () => {
    for (let lap = 0; lap < 4; lap++) {
      const spots = dirtSpots(lap);
      let s: Patch[] = newMud();
      for (const tool of ['sponge', 'hose'] as const)
        for (let group = 0; group < 3; group++) {
          const a = spots[group * 4],
            p = {x: a.x + 21, y: a.y + 4};
          s = washStroke(s, spots, tool, p, p, 54);
        }
      expect(s.every((v) => v === 'clean')).toBe(true);
    }
    expect(dirtSpots(0)).not.toEqual(dirtSpots(1));
  });
});
