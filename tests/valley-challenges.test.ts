import {expect, it} from 'vitest';
import {scene} from './valley-harness';
import {art} from '../src/game/valley/art';
import {creek} from '../src/game/valley/creek';
import {night} from '../src/game/valley/night';
import {makeJump, middlePull, ramp} from '../src/game/valley/ramp';

const games = {creek, S01: ramp, P01: ramp, S02: night, A01: art, C01: art, A02: art};
async function play(id: keyof typeof games, challenge = true) {
  const game = await scene(id, games[id], challenge);
  game.wait(0.05);
  if (challenge) expect(game.w.cb.mission).toHaveBeenCalled();
  else expect(game.w.cb.mission).not.toHaveBeenCalled();
  return game;
}

it('keeps the car ashore until the boat is clear and the bridge is lowered, including after reload', async () => {
  const a = await play('creek');
  a.tap('car');
  a.wait(4);
  expect(a.w.data).toMatchObject({green: false, passes: 0, x: -5.58});
  a.tap('wheel');
  a.wait(1);
  expect(a.w.data.passing).toBe(true);
  a.w.save();
  const b = await play('creek');
  b.wait(3);
  expect(b.w.data).toMatchObject({passes: 1, green: false});
  b.tap('car');
  b.wait(3);
  expect(b.w.finished).toBe(false);
  b.tap('wheel');
  b.wait(1);
  expect(b.w.data.green).toBe(true);
  b.tap('car');
  b.wait(4);
  expect(b.w.cb.done).toHaveBeenCalledOnce();
  const free = await play('creek', false);
  expect(free.w.data.passes).toBe(0);
  free.tap('car');
  free.wait(4);
  expect(free.w.finished).toBe(true);
});

it.each(['S01', 'P01'] as const)('%s keeps both flags fixed until a new jump finishes inside them', async (id) => {
  const a = await play(id);
  a.w.experiment!(30);
  a.wait(5);
  a.w.experiment!(30);
  a.wait(5);
  expect(a.w.data.targetRange).toBeUndefined();
  if (id === 'P01') a.tap('asphalt');
  a.w.experiment!(id === 'S01' ? 107 : 30);
  a.wait(5);
  expect(a.w.finished).toBe(false);
  const flags = a.w.data.targetRange;
  expect(flags).toHaveLength(2);
  a.w.save();
  const b = await play(id);
  b.w.experiment!(30);
  b.wait(5);
  expect(b.w.data.targetRange).toEqual(flags);
  expect(b.w.finished).toBe(false);
  if (id === 'S01') b.w.experiment!(65);
  else b.tap('car');
  b.wait(5);
  expect(b.w.fact).toBe('betweenAgain');
  expect(b.w.cb.done).toHaveBeenCalledOnce();
});

it('keeps the original two-jump comparison available outside challenges', async () => {
  const a = await play('S01', false);
  for (const pull of [30, 107]) {
    a.w.experiment!(pull);
    a.wait(5);
  }
  expect(a.w.cb.done).toHaveBeenCalledOnce();
  expect(a.w.data.targetRange).toBeUndefined();
});

it('offers a reachable middle even at the weakest and strongest launches', () => {
  for (let pull = 0; pull <= 125; pull++) {
    const range: [number, number] = [makeJump(pull, true).landing, makeJump(pull, false).landing];
    expect([false, true].some(sand => {
      const n = middlePull(range, sand);
      if (n === undefined) return false;
      const x = makeJump(n, sand).landing;
      return x > range[0] && x < range[1];
    })).toBe(true);
  }
});

it('remembers the first hiding place across a reload, with a second try after the wrong bush', async () => {
  const a = await play('S02');
  for (const i of [2, 0, 1]) {
    a.tap('friend' + i);
    a.wait(1);
  }
  a.wait(2);
  expect(a.w.data).toMatchObject({seen: [2, 0, 1], remembering: true});
  expect(a.w.finished).toBe(false);
  a.w.save();
  const b = await play('S02');
  b.tap('bush0');
  b.wait(2);
  expect(b.w.finished).toBe(false);
  b.tap('bush2');
  expect(b.w.cb.done).toHaveBeenCalledOnce();
});

it.each(['A01', 'C01'] as const)('%s saves free drawings but only awards an alternating pattern', async (id) => {
  const a = await play(id);
  for (const ink of [0, 0, 1, 0]) {
    a.tap('ink' + ink);
    a.tap('paper');
  }
  a.tap('camera');
  await Promise.resolve();
  expect(a.w.cb.save).toHaveBeenCalledOnce();
  expect(a.w.finished).toBe(false);
  a.w.save();
  const b = await play(id);
  b.tap('ink1');
  b.tap('paper');
  expect(b.w.data.repeated).toBe(true);
  b.tap('undo');
  expect(b.w.data.repeated).toBe(false);
  b.tap('paper');
  b.tap('camera');
  await Promise.resolve();
  expect(b.w.cb.done).toHaveBeenCalledOnce();
});

it('reaches both rings with the same tyre marks used to save the drawing', async () => {
  const a = await play('A02');
  a.tap('circle1');
  expect(a.w.data.reached).toBe(1);
  a.tap('camera');
  await Promise.resolve();
  expect(a.w.finished).toBe(false);
  a.tap('circle0');
  expect(a.w.data.reached).toBe(2);
  a.tap('camera');
  await Promise.resolve();
  expect(a.w.cb.done).toHaveBeenCalledOnce();
});

it('keeps ordinary art open-ended', async () => {
  const a = await play('A01', false);
  a.tap('paper');
  a.tap('camera');
  await Promise.resolve();
  expect(a.w.data.repeated).toBe(false);
  expect(a.w.cb.done).toHaveBeenCalledOnce();
});
