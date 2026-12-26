import clues from '../../content/picture-clues.json' with {type: 'json'};

type PictureClue = {where: number[]; name: string; ask: string; found: string};
export const pictureClues: Record<string, PictureClue[]> = clues;
export const pictureLines = Object.fromEntries(
  Object.entries(pictureClues).flatMap(([id, book]) =>
    book.flatMap((item, i) => [
      [id + '-ask-' + i, item.ask],
      [id + '-found-' + i, item.found],
    ]),
  ),
);
export type Hunt = {index: number; hint: boolean; found: boolean};
export const huntKey = (id: string, state: Hunt) => id + (state.found ? '-found-' : '-ask-') + state.index;
