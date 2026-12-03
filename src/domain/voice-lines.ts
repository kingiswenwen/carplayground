import type {StoryBook, StoryChoice, StoryPlayStage} from './story-books';

export const storyLine = (book: StoryBook, part: string | number) => `reader-${book.id}-${part}`;
export const storyPlayLine = (book: StoryBook, choice: StoryChoice, part: StoryPlayStage | 'ending') =>
  `scene-${book.id}-${choice.id}-${part}`;
export const workshopLine = (mission: string, scenario: string, part: 'prompt' | 'success') =>
  `guide-${mission}-${scenario}-${part}`;
export const seatLine = {id: 'word-seat', text: '座椅。Seat.'};
