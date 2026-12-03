import books from '../../content/story-books.json' with {type: 'json'};
import type {ActivityId} from './content-ids';

export type StoryFrame = {title: string; text: string; art: string};
export const storyPlayStages = ['intro', 'progress', 'success'] as const;
export type StoryPlayStage = typeof storyPlayStages[number];
export type StoryChoice = {
  id: string; label: string; symbol: string; activity: ActivityId; playLabel: string; result: StoryFrame;
  play: Record<StoryPlayStage, string>; ending: string;
};
export type StoryBook = {
  id: string;
  title: string;
  invitation: string;
  cover: string;
  activity: ActivityId;
  playLabel: string;
  frames: readonly StoryFrame[];
  choices: readonly StoryChoice[];
};

export const storyBooks = books as readonly StoryBook[];
export const getStoryBook = (id: string) => storyBooks.find(book => book.id === id);
export const getStoryChoice = (book: StoryBook, id: unknown) => book.choices.find(choice => choice.id === id);
