import type {Mark} from '../services/storage';
export type Parcel = 'rabbit' | 'cake' | 'dinosaur' | 'ball' | 'bear' | 'apple' | 'bag' | 'water' | 'paper';
const errands: Record<string, Parcel[]> = {
  E02: ['rabbit'],
  C02: ['cake'],
  C03: ['dinosaur', 'ball', 'bear'],
  H01: ['apple', 'bag'],
  L01: ['rabbit', 'water'],
  S03: ['paper'],
};

// Keep each puzzle stable during a visit. Turning the table or reloading should
// never change which two pieces fit. Replay deliberately rotates the layout.
export const pairIndex = (index: number, round: number) => (round % 2 ? 1 - index : index);
export function cargoPlan(id: string, plants: boolean, round: number) {
  const requested: Parcel[] = plants ? ['bag'] : [...errands[id]];
  if (id === 'C03') return {items: requested, wanted: [] as Parcel[], capacity: 1};
  const other: Parcel[] = plants
    ? ['ball', 'cake']
    : id === 'S03'
      ? ['apple', 'ball']
      : id === 'E02'
        ? ['dinosaur', 'bear']
        : id === 'C02'
          ? ['water', 'apple']
          : ['ball', 'dinosaur'];
  const items = [...requested];
  items.splice((round + requested.length) % (requested.length + 1), 0, other[round % 2]);
  return {items, wanted: requested, capacity: requested.length};
}

export function pattern(items: readonly Pick<Mark, 'shape'>[]) {
  const last = items.at(-1)?.shape;
  const previous = items.at(-2)?.shape;
  if (!last) return {length: 0};
  if (!previous || last === previous) return {length: 1};
  let length = 2;
  while (length < items.length && items[items.length - 1 - length].shape === (length % 2 ? previous : last))
    length++;
  return {length, next: previous};
}

export const deckSymbols = ['sun', 'star', 'leaf'] as const;
export const friendNames = ['rabbit', 'bear', 'duck'] as const;
export const friendCues = ['leftFirst', 'bearFirst', 'duckFirst'] as const;
export type SymbolName =
  | Parcel
  | 'sun'
  | 'leaf'
  | 'star'
  | 'flower'
  | 'duck'
  | 'plank'
  | 'car'
  | 'waterDrop'
  | 'soap'
  | 'shine'
  | 'wheel'
  | 'flag'
  | 'boat'
  | 'umbrella'
  | 'link'
  | 'lamp'
  | 'arrow'
  | 'question';
export type Clue = {icon: SymbolName; filled: boolean; selected?: boolean};
export const clue = (icon: SymbolName, filled = false, selected = false): Clue => ({icon, filled, selected});
