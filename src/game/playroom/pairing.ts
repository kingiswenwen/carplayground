export type Pick = {side: 'car' | 'bay'; i: number};
// A matching pair is symmetric. Two taps on the same object are not a match.
export function choosePair(previous: Pick | undefined, next: Pick) {
  return {match: !!previous && previous.side !== next.side && previous.i === next.i, pick: next};
}
