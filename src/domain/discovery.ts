import transitions from '../../content/story-links.json' with {type: 'json'};
import {pictureLines} from './picture-clues';
import expeditions from '../../content/expeditions.json' with {type: 'json'};
import talk from '../../content/talk.json' with {type: 'json'};
import dialogue from '../../content/dialogue.json' with {type: 'json'};
import {tickets, isToy} from '../game/playroom/shelf';

export const lines: Record<string, string> = {
  ...talk,
  ...dialogue,
  ...expeditions,
  ...pictureLines,
  ...transitions,
};
export type Cue = keyof typeof talk;
export type SpokenCue = Cue | keyof typeof expeditions;
export const isCue = (name: unknown): name is Cue => typeof name === 'string' && Object.hasOwn(talk, name);
const special: Partial<Record<string, Cue>> = {
  welcome: 'helloTown',
  fork: 'forkRoad',
  atlas: 'townMap',
  trail: 'trailRide',
  creek: 'creek',
  draw: 'creek',
  T03: 'turn',
  M02: 'spaces',
  M04: 'parade',
  S01: 'pull',
  P01: 'surface',
  S03: 'pickPaper',
  A02: 'makeRoad',
  L03: 'nightGarage',
  E01: 'wordStar',
  E02: 'findRabbit',
  E03: 'wordStop',
  C02: 'pickCake',
  C03: 'pickFriend',
  H01: 'bagApple',
  L01: 'bunnyWater',
  M03: 'longBay',
  D02: 'longBay',
  'ST07-E02': 'pickBunny',
  'ST09-C02': 'seedTrip',
  'ST11-A02': 'ink',
};
export function question(id: string, book?: string): Cue | undefined {
  const specific = special[book + '-' + id] ?? special[id];
  if (specific || !isToy(id)) return specific;
  const station = tickets[id].station;
  return station === 'ramp' ? 'pull' : station;
}

type Trial = {pull: number; sand: boolean};
export function compareTrials(previous: Trial, next: Trial): Cue {
  const changedForce = previous.pull !== next.pull;
  if (previous.sand !== next.sand) return changedForce ? 'both' : 'sand';
  return Math.abs(previous.pull - next.pull) < 9 ? 'same' : 'far';
}

// The valley uses different props and mechanics from the classic reader.
export const actions: Record<string, string> = {
  T03: '转动路块',
  H02: '铺三块桥板',
  T02: '补好木桥',
  H01: '捎上苹果和野餐包',
  S02: '打灯找朋友',
  A02: '画一条轮印路',
  S03: '给彩纸撑伞',
  L02: '用拖钩拉车',
  M01: '按图案送车回家',
  M02: '画三个车位',
  T04: '装大轮子试车',
  A01: '盖印章做海报',
  H03: '洗掉泥点',
  E02: '接小兔上车',
  T01: '装轮胎试跑',
  S01: '比一比哪次跳得远',
  E03: '等小鸭过街',
  C02: '种下种子浇浇水',
  M03: '找合适的车棚',
  C03: '选个野餐伙伴',
};
