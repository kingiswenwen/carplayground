import books from '../../content/story-books.json' with {type: 'json'};
import type {ActivityId} from './content-ids';

export type StoryFrame = {title: string; text: string; art: string};
export const storyIdPattern = /^ST(?:0[1-9]|[1-9]\d{1,5})$/;
export const storyPalettes = ['park', 'gold', 'dusk', 'aqua', 'clay'] as const;
export const storyPlayStages = ['intro', 'progress', 'success'] as const;
export type StoryPlayStage = typeof storyPlayStages[number];
export const storyToyActivities = {wash: 'H03', ride: 'E02', repair: 'T01', compare: 'S01', crossing: 'E03', backpack: 'C02',
  chimes: 'H02', lantern: 'S02', winch: 'L02', ink: 'A02', sheds: 'M03', guests: 'C03'} as const satisfies Record<string, ActivityId>;
export type StoryToy = keyof typeof storyToyActivities;
export type StoryMilestone =
  | {kind: 'control'; id: string; option: string}
  | {kind: 'cargo'; id: string; at: 'car' | 'stop'; target: string}
  | {kind: 'stop'; vehicle: string; stop: string}
  | {kind: 'trial'}
  | {kind: 'moves'};
export type StoryChoice = {
  id: string; label: string; symbol: string; activity: ActivityId; playLabel: string; result: StoryFrame;
  play: Record<StoryPlayStage, string>; ending: string;
  toy?: StoryToy;
  milestones: readonly StoryMilestone[];
  landmarks?: Readonly<Record<string, string>>;
  cargoNames?: Readonly<Record<string, string>>;
  cast?: Readonly<Record<string, {name: string; model?: string}>>;
  minimumRuns?: number;
};
export type StoryBook = {
  id: string;
  title: string;
  invitation: string;
  palette: typeof storyPalettes[number];
  cover: string;
  activity: ActivityId;
  playLabel: string;
  frames: readonly StoryFrame[];
  choices: readonly StoryChoice[];
};

export const storyBooks = books as readonly StoryBook[];
export const getStoryBook = (id: string) => storyBooks.find(book => book.id === id);
export const getStoryChoice = (book: StoryBook, id: unknown) => book.choices.find(choice => choice.id === id);
