import {storyBooks} from './story-books';
import type {Cue} from './discovery';

// Each next stop gives the people or objects from the previous scene a new purpose.
// The alternatives in a pair must be different activities, even across books.
export const roads = {
  ribbon: ['photo', 'crossing', 'guests'],
  friend: ['bank', 'guests', 'compare'],
  bridge: ['bank', 'ink', 'guests'],
  bank: ['guests', 'backpack', 'ink'],
  beam: ['ride', 'sheds', 'chalk'],
  chalk: ['beam', 'sheds', 'ride'],
  cover: ['photo', 'ink', 'rescue'],
  rescue: ['wash', 'repair', 'ink'],
  yield: ['spaces', 'crossing', 'sheds'],
  spaces: ['yield', 'bank', 'crossing'],
  track: ['photo', 'compare', 'repair', 'crossing'],
  photo: ['track', 'cover', 'ride'],
  wash: ['ride', 'photo', 'sheds'],
  ride: ['wash', 'lantern', 'sheds'],
  repair: ['compare', 'track', 'ribbon', 'crossing'],
  compare: ['track', 'photo', 'repair', 'crossing'],
  crossing: ['backpack', 'guests', 'bank'],
  backpack: ['crossing', 'bank', 'guests'],
  chimes: ['lantern', 'bridge', 'ride'],
  lantern: ['chimes', 'chalk', 'ride'],
  winch: ['wash', 'ink', 'repair'],
  ink: ['bank', 'bridge', 'winch'],
  sheds: ['lantern', 'wash', 'chalk'],
  guests: ['backpack', 'bank', 'crossing'],
} as const;
export type Stop = keyof typeof roads;
export const isStop = (id: unknown): id is Stop => typeof id === 'string' && Object.hasOwn(roads, id);
export const stops = Object.keys(roads) as Stop[];
export function stopInfo(stop: Stop) {
  const book = storyBooks.find((b) => b.choices.some((c) => c.id === stop))!;
  const index = book.choices.findIndex((c) => c.id === stop);
  return {book, choice: book.choices[index], panel: index + 2};
}

export type Moment = {stop: Stop; fact?: Cue; photo?: string};
// Keep old albums readable, but never offer both wheel-fitting games in a new trip.
function task(stop: Stop) {
  const id = stopInfo(stop).choice.activity;
  return id === 'T04' ? 'T01' : id;
}
const starters: Stop[] = [
  'crossing', 'repair', 'ribbon', 'backpack', 'compare', 'wash',
  'guests', 'bridge', 'photo', 'lantern', 'winch', 'bank',
  'chimes', 'ink', 'yield', 'cover', 'track', 'beam',
  'friend', 'ride', 'spaces', 'chalk', 'rescue', 'sheds',
];
export function routesAfter(route: readonly Moment[], offset = 0) {
  if (route.length >= 3) return [];
  const last = route.at(-1);
  const played = new Set(route.map(({stop}) => task(stop)));
  const pool = (last ? roads[last.stop] : starters).filter(
    (stop) => !played.has(task(stop)),
  );
  const order = [...pool.slice(offset % pool.length), ...pool.slice(0, offset % pool.length)];
  return order.slice(0, last ? 2 : 3);
}
export function stopHref(stop: Stop, model: string) {
  const {book, choice} = stopInfo(stop);
  return (
    '#/play/' +
    choice.activity +
    '?story=' +
    book.id +
    '&step=2&choice=' +
    stop +
    '&car=' +
    encodeURIComponent(model) +
    '&relay=1'
  );
}
export function invitation(route: readonly Moment[], stop: Stop) {
  const last = route.at(-1);
  // The street crossing has a standalone recorded introduction after the workshop.
  if (!last || (stop === 'crossing' && ['track','repair','compare'].includes(last.stop))) return 'go-' + stop;
  return last.stop + '-' + stop;
}

export function relayNext(station: number) {
  return station === 3 ? '下一步 · 看完整故事' : '下一幕 · 去第 ' + (station + 1) + ' 站';
}

export function replayPages(route: readonly Moment[]) {
  const sequence: {key: string; page: number}[] = [];
  route.forEach(({stop, fact}, page) => {
    const hook = page === 0 ? stopInfo(stop).book.id + '-0' : invitation(route.slice(0, page), stop);
    sequence.push({key: hook, page});
    if (fact) sequence.push({key: fact, page});
    sequence.push({key: 'did-' + stop, page});
  });
  if (route.length === 3) sequence.push({key: 'dayEnd', page: 2});
  return sequence;
}

export function isRide(items: readonly Moment[]) {
  if (items.length > 3 || !items.every((page) => page && isStop(page.stop))) return false;
  return (
    items.every((item, i) => i === 0 || roads[items[i - 1].stop].some((id) => id === item.stop)) &&
    new Set(items.map((m) => stopInfo(m.stop).choice.activity)).size === items.length
  );
}
export function isCompleteRide(items: readonly Moment[]) {
  return items.length === 3 && isRide(items);
}
