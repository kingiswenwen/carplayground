import type {LocationId} from '../game/valley/trip';
import type {ToyId} from '../game/playroom/shelf';
import {compareTrials, type Cue, type SpokenCue} from './discovery';
import type {StoryChoice} from './story-books';

// A completed free-play activity must not inherit the plot of a book that
// happens to use the same toy. These defaults describe only the visible result.
export const completion: Record<Exclude<ToyId, 'P01' | 'S01'> | 'draw', SpokenCue> = {
  creek: 'carClear',
  draw: 'carClear',
  H03: 'washFinish',
  L02: 'ropeFree',
  D03: 'ropeFree',
  H02: 'overBridge',
  T02: 'overBridge',
  T03: 'did-ribbon',
  M01: 'parked',
  E01: 'parked',
  M03: 'parked',
  D02: 'parked',
  L03: 'nightParked',
  M02: 'did-spaces',
  E02: 'arrived',
  C02: 'cakeDone',
  H01: 'arrived',
  L01: 'arrived',
  C03: 'arrived',
  S03: 'did-cover',
  S02: 'foundAll',
  C01: 'savedArt',
  A01: 'savedArt',
  A02: 'savedArt',
  T01: 'did-repair',
  T04: 'did-track',
  E03: 'did-crossing',
  D01: 'did-crossing',
  M04: 'paradeDone',
};

export function finishCue(
  id: LocationId,
  choice?: Pick<StoryChoice, 'id' | 'activity'>,
): SpokenCue | undefined {
  // Ramp results are calculated from the two trials. The bridge handles the
  // passenger independently, even after the first successful crossing.
  if (id === 'creek' || id === 'draw' || id === 'S01' || id === 'P01' || !(id in completion)) return;
  if (choice?.activity === id) {
    switch (choice.id) {
      case 'backpack':
        // The two beds report their live state. Another flower can open
        // during the short animation that precedes the completion event.
        return;
      case 'cover':
        return 'did-cover';
      case 'ride':
        return 'did-ride';
      case 'guests':
        return 'did-guests';
      case 'bank':
        return 'did-bank';
      case 'bridge':
        return 'did-bridge';
      case 'friend':
        return 'did-friend';
      case 'chimes':
        return 'did-chimes';
      case 'ink':
        return 'did-ink';
      case 'chalk':
        return 'did-chalk';
      case 'photo':
        return 'did-photo';
      case 'repair':
        return 'did-repair';
      case 'winch':
      case 'rescue':
        return 'ropeFree';
    }
  }
  return completion[id as keyof typeof completion];
}

export type TripKind = 'seeds' | 'theatre' | 'rain' | 'outing';
export function tripCues(kind: TripKind, lit: boolean, covered: boolean): {loaded: Cue; arrival: Cue} {
  switch (kind) {
    case 'seeds':
      return {loaded: 'seedGo', arrival: 'seedStop'};
    case 'theatre':
      return {loaded: lit ? 'rideNow' : 'lightFirst', arrival: 'rideStop'};
    case 'rain':
      return {loaded: covered ? 'rain' : 'paperAboard', arrival: 'paperStop'};
    default:
      return {loaded: 'goNow', arrival: 'unload'};
  }
}

export function crossingCue(parade: boolean, english: boolean, arrivals: number, passed: number): SpokenCue {
  if (parade) return (['parade', 'paradeOne', 'paradeTwo', 'paradeDone'] as const)[passed] ?? 'parade';
  if (passed) return 'did-crossing';
  if (arrivals === 3) return english ? 'wordGo' : 'duckClear';
  if (arrivals === 2) return 'duckTwo';
  if (arrivals === 1) return 'duckOne';
  return english ? 'wordStop' : 'crossing';
}

export function parkingCue(parked: number, night: boolean, long: boolean, english: boolean): Cue {
  if (parked === 2) return night ? 'nightParked' : 'bothBay';
  if (parked === 1) return 'oneBay';
  return night ? 'nightGarage' : long ? 'longBay' : english ? 'wordStar' : 'garage';
}

export function gardenCue(seeds: number, water: number, active: number): Cue {
  if ((seeds & water) === 3) return 'sideBySide';
  if (seeds & water & active) return 'bloom';
  if (seeds && water && !(seeds & water)) return 'differentBeds';
  if (seeds & water) return 'nextFlower';
  if (water) return 'wet';
  if (seeds) return 'dry';
  return 'plant';
}

export function rampCue(
  surface: boolean,
  previous: {pull: number; sand: boolean},
  trial: {pull: number; sand: boolean},
): Cue {
  const cue = compareTrials(previous, trial);
  if (surface && (cue === 'far' || cue === 'same')) return 'swap';
  if (!surface && cue === 'sand') return 'again';
  if (cue === 'same' && trial.pull >= 116) return 'biggerOrSmaller';
  return cue;
}

// Avoid finishing an instruction that is now physically wrong. Normal
// descriptive lines can finish before the most recent observation is read.
const changesDirection = new Set<SpokenCue>([
  'wordStop',
  'wordGo',
  'redLight',
  'duckClear',
  'creek',
  'lowerBridge',
  'boatWait',
  'boatClear',
  'carOnBridge',
  'bridgeReady',
  'bearRide',
  'bearHome',
  'nightRide',
  'rideStop',
  'seedStop',
  'paperStop',
  'unload',
  'plant',
  'bloom',
  'sideBySide',
  'backOut',
  'bothBay',
  'parked',
  'nightParked',
  'wrongBay',
  'wrongWheel',
  'readyRope',
  'ropeFree',
  'towWash',
  'washFinish',
  'saveMiss',
  'savedArt',
  'cleanTrail',
  'mudTrail',
]);
export function supersedesCue(next: SpokenCue) {
  return changesDirection.has(next) || next.startsWith('did-');
}
