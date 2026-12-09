import {describe, expect, it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {rollMat, matStops, startMat, boundMat} from '../src/game/playroom/drive-mat';
import {planMatTrip, travelMat} from '../src/game/playroom/mat-road';
import {choosePair} from '../src/game/playroom/pairing';
import {towGeometry, towedX, Tow} from '../src/game/playroom/TowToy';
import {DriveMat} from '../src/game/playroom/DriveMat';
import {Crossing, Picnic} from '../src/game/playroom/TownToys';
import type {PlayProps} from '../src/game/playroom/Stage';

describe('不必先猜顺序', () => {
  it('home includes a real drivable object, three destinations and an independent link to the bridge', () => {
    const s = renderToStaticMarkup(createElement(DriveMat, {sound: false, carId: 'CAR01'}));
    for (const name of ['推小车自由兜风', '开进泥坑', '开去冲水', '开去转风车', '出发去溪谷彩虹桥'])
      expect(s).toContain(name);
  });
  it('both orders recognize only a matching car and shelter, not repeated taps', () => {
    const a = {side: 'car', i: 0} as const,
      b = {side: 'bay', i: 0} as const;
    expect(choosePair(a, b).match).toBe(true);
    expect(choosePair(b, a).match).toBe(true);
    expect(choosePair(a, a).match).toBe(false);
    expect(choosePair(undefined, b).match).toBe(false);
    expect(choosePair(b, {side: 'car', i: 1}).match).toBe(false);
  });
  it('the car, not only the auxiliary tool, has a target at entry', () => {
    const never = () => {
      throw Error('entry is not a turn');
    };
    const props: PlayProps = {
      id: 'H01',
      carId: 'CAR01',
      round: 0,
      gentle: true,
      cue: never,
      finish: never,
      changedArt: never,
      saveArt: never,
      replayRound: never,
    };
    for (const [C, id, label] of [
      [Picnic, 'H01', '推着小车去野餐'],
      [Crossing, 'E03', '推小车过路口'],
      [Tow, 'L02', '推拖车去救援'],
    ] as const)
      expect(renderToStaticMarkup(createElement(C, {...props, id}))).toContain(`aria-label="${label}"`);
  });
  it('an empty trip is not a delivery; in rain both the umbrella and the cargo are available at entry', () => {
    const noop = () => {};
    const s = renderToStaticMarkup(
      createElement(Picnic, {
        id: 'S03',
        carId: 'CAR03',
        round: 0,
        gentle: true,
        cue: noop,
        finish: noop,
        saveArt: noop,
        changedArt: noop,
        replayRound: noop,
      }),
    );
    expect(s).toContain('撑起雨伞');
    expect(s).toContain('让彩纸上车');
    expect(s).not.toContain('让伙伴下车或卸货');
  });
});
describe('兜风地毯上的连续行驶', () => {
  it('crossing a puddle between sparse pointer events also leaves mud on the wheels and tracks behind', () => {
    const s = {...startMat(), p: {x: 61, y: 333}};
    const n = rollMat(s, {x: 310, y: 333});
    expect(n.zone).toBe(null);
    expect(n.muddy).toBe(true);
    expect(n.prints.length).toBeGreaterThan(2);
    expect(n.effect).toBe('mud');
    expect(s.prints).toHaveLength(0);
  });
  it('the wash clears the wheels, not the history; no clean prints appear on the following drive', () => {
    const dirty = rollMat(startMat(), matStops.mud);
    const clean = rollMat(dirty, matStops.wash);
    expect(clean.muddy).toBe(false);
    expect(clean.prints.length).toBeGreaterThan(0);
    expect(rollMat(clean, {x: 220, y: 143}).prints).toEqual(clean.prints);
  });
  it('the mill reacts to distance, not the number of clicks; stationary input does not replay an entry event', () => {
    const s = rollMat(startMat(), matStops.mill);
    expect(s.blades).toBeGreaterThan(0);
    expect(rollMat(s, s.p)).toBe(s);
    const next = rollMat(s, {x: s.p.x + 10, y: s.p.y});
    expect(next.blades).toBeGreaterThan(s.blades);
    expect(next.serial).toBe(s.serial);
  });
  it('the visible car stays on the board; long sessions retain a bounded trail', () => {
    let s = rollMat(startMat(), matStops.mud);
    for (let i = 0; i < 300; i++) s = rollMat(s, {x: i % 2 ? 0 : 800, y: 385});
    expect(s.p).toEqual(boundMat({x: 0, y: 385}));
    expect(s.prints.length).toBeLessThanOrEqual(65);
  });
  it('moving the tow truck forward slackens the cable instead of pushing the rescued car back into mud', () => {
    const f = towedX(towGeometry.hitch, towGeometry.stuck);
    expect(f).toBe(towGeometry.stuck);
    const moved = towedX(206, f);
    expect(moved).toBeLessThan(f);
    expect(towedX(226, moved)).toBe(moved);
    expect(towedX(99, moved)).toBeLessThan(towGeometry.dry);
  });
});

describe('点地点沿路走，手推仍能自由选路', () => {
  it('named stops use the short loop, while a grass destination is a direct trip', () => {
    const a = matStops.mud,
      b = matStops.wash;
    const road = planMatTrip(a, b, true),
      grass = planMatTrip(a, b, false);
    expect(road.points.length).toBeGreaterThan(4);
    expect(road.total).toBeGreaterThan(grass.total);
    expect(road.total).toBeLessThan(grass.total * 1.8);
    expect(road.points.at(-1)).toEqual(b);
  });
  it('reduced-motion traversal visits intermediate stations and finishes at exactly the same destination', () => {
    const a = rollMat(startMat(), matStops.mud),
      r = planMatTrip(a.p, matStops.mill, true);
    const one = travelMat(a, r, 0, 1);
    let n = a;
    for (let i = 0; i < 20; i++) n = travelMat(n, r, i / 20, (i + 1) / 20);
    expect(one.p).toEqual(matStops.mill);
    expect(n.p).toEqual(one.p);
    expect(n.zone).toBe(one.zone);
    expect(n.muddy).toBe(one.muddy);
    expect(n.serial).toBe(one.serial);
  });
});
