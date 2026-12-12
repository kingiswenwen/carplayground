import {describe, expect, it} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {activityIds} from '../src/domain/content-ids';
import {storyBooks} from '../src/domain/story-books';
import {Bridge, Night, Ramp, Tow, Wash} from '../src/game/playroom/OutdoorToys';
import {Crossing, Garage, Picnic, Studio, Wheels} from '../src/game/playroom/TownToys';
import {
  activityFor,
  featured,
  isToy,
  jumpDistance,
  nearestSlot,
  sampleTrip,
  stationInfo,
  tickets,
  toyHref,
  type ToyId,
} from '../src/game/playroom/shelf';
const stations = {
  bridge: Bridge,
  wash: Wash,
  light: Night,
  ramp: Ramp,
  tow: Tow,
  garage: Garage,
  picnic: Picnic,
  studio: Studio,
  wheels: Wheels,
  crossing: Crossing,
};
const ids = Object.keys(tickets) as ToyId[];
const never = () => {
  throw Error('Rendering a hint must never play or record the child’s turn');
};
describe('幼儿玩具入口', () => {
  it('covers every existing activity, dispatch, creek and book choice', () => {
    expect([...ids].sort()).toEqual([...activityIds, 'D01', 'D02', 'D03', 'creek'].sort());
    expect(new Set(ids.map((id) => tickets[id].title)).size).toBe(30);
    for (const id of ids) {
      expect(activityIds).toContain(activityFor(id));
      expect(toyHref(id, 'CAR03')).toContain('car=CAR03');
    }
    for (const book of storyBooks)
      for (const branch of book.choices) expect(isToy(branch.activity)).toBe(true);
    expect(new Set(featured.map((id) => tickets[id].station)).size).toBe(featured.length);
    expect(isToy('__proto__')).toBe(false);
  });
  it.each(ids)(
    '%s starts with an actual focusable object and a visible hand, not a result or worksheet',
    (id) => {
      const {station} = tickets[id];
      expect(stationInfo[station]).toBeDefined();
      const body = renderToStaticMarkup(
        createElement(stations[station], {
          id,
          carId: 'CAR01',
          round: 0,
          gentle: true,
          cue: never,
          finish: never,
          saveArt: never,
          changedArt: never,
          replayRound: never,
        }),
      );
      expect(body).toContain('role="button"');
      expect(body).toContain('tabindex="0"');
      expect(body).toContain('toy-hint');
      expect(body).not.toContain('workshop-board');
    },
  );
});
describe('孩子改变动作就改变结果', () => {
  it('two adjacent large drop targets prefer the nearest empty one, not the first one', () => {
    const slots = [
      {x: 251, y: 257},
      {x: 320, y: 257},
      {x: 389, y: 257},
    ];
    expect(nearestSlot(slots[1], slots, [], true)).toBe(1);
    expect(nearestSlot(slots[1], slots, [1], true)).toBe(0);
    expect(nearestSlot({x: 500, y: 350}, slots, [], true)).toBeUndefined();
    expect(nearestSlot({x: 251, y: 339}, slots, [], true)).toBe(0);
    expect(nearestSlot({x: 251, y: 339}, slots, [], false)).toBeUndefined();
  });
  it('a longer pull goes farther, sand shortens the same pull, and gestures stay bounded', () => {
    expect(jumpDistance(95, false)).toBeGreaterThan(jumpDistance(35, false));
    expect(jumpDistance(95, true)).toBeLessThan(jumpDistance(95, false));
    expect(jumpDistance(-10, true)).toBe(jumpDistance(0, true));
    expect(jumpDistance(1000, false)).toBe(jumpDistance(125, false));
  });
  it('stores an entire gesture within the existing artwork format, including both ends', () => {
    const marks = Array.from({length: 300}, (_, i) => ({x: i / 300, color: i < 150 ? 'red' : 'blue'}));
    const sample = sampleTrip(marks, 100);
    expect(sample).toHaveLength(100);
    expect(sample[0]).toBe(marks[0]);
    expect(sample.at(-1)).toBe(marks.at(-1));
    expect(sampleTrip(marks.slice(0, 2), 100)).toEqual(marks.slice(0, 2));
  });
});
