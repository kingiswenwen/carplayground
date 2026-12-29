import type {World} from './world';

// Derive the next turn from the scene's saved pieces. A restored game needs
// no second counter, and an interrupted drag cannot advance the puzzle.
export function turnOrder(
  w: Pick<World, 'challenge' | 'round' | 'cb'>,
  firstRound: number[],
  done: (index: number) => boolean,
) {
  const order = firstRound.map((_, i) =>
    w.challenge ? firstRound[(i + w.round) % firstRound.length] : i,
  );
  const next = () => order.find((i) => !done(i)) ?? -1;
  const ready = (i: number) => !w.challenge || next() === i;
  const accept = (i: number) => {
    if (ready(i)) return true;
    w.cb.ring('stop');
    return false;
  };
  return {order, next, ready, accept};
}
