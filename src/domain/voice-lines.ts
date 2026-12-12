import type {StoryBook, StoryChoice, StoryPlayStage} from './story-books';

export const voiceOptions = ['female', 'male'] as const;
export type Voice = typeof voiceOptions[number];
export const voiceModel = {female: 'zf_001', male: 'zm_009'} as const;
export const baseVoice = (id: string): Voice => id.startsWith('guide-') ? 'male' : 'female';
export const voiceAssetId = (id: string, voice: Voice) => voice === baseVoice(id) ? id : `${id}-${voice}`;

export const storyLine = (book: StoryBook, part: string | number) => `reader-${book.id}-${part}`;
export const storyPlayLine = (book: StoryBook, choice: StoryChoice, part: StoryPlayStage | 'ending') =>
  `scene-${book.id}-${choice.id}-${part}`;
export const workshopLine = (mission: string, scenario: string, part: 'prompt' | 'success') =>
  `guide-${mission}-${scenario}-${part}`;
export const toyLine = (id: string) => `toy-${id}`;
export const seatLine = {id: 'word-seat', text: '座椅。Seat.'};
export const vehicleTypeLine = (text: string) => `type-${[...text].map(char => char.codePointAt(0)!.toString(16)).join('-')}`;
export const storyChoiceLine = (book: StoryBook, choice: StoryChoice) => `branch-${book.id}-${choice.id}`;

export const stepLines = {
  load: '点亮起来的东西，把它装上车。',
  unload: '小车到了。点亮起来的东西，把它放下来。',
  drive: '点亮起来的地方，让小车开过去。',
  route: '选一条亮起来的路。',
  choose: '点一件亮起来的东西，试试看。',
  test: '点亮起来的按钮，看看会怎样。',
  tow: '点亮起来的按钮，请伙伴车帮忙。',
  select: '点亮起来的小车，换它来帮忙。',
  undo: '点回转箭头，撤回刚才一步，再试一次。',
  continue: '这一段完成啦。点箭头，接着听故事。',
  try: '看看哪个东西亮了，点一下试试看。',
} as const;
export type StepLine = keyof typeof stepLines;
export const stepLine = (step: StepLine) => `step-${step}`;

export const creekLines = {
  intro: '小蓝车想回家，桥还抬着。摸一摸岸边你的小车。',
  short: '小车停在岸边了。再往后拉一点试试。',
  plate: '木板压下去了，桥落下来了。小蓝车能走了。',
  jump: '小车跳到对岸了。旁边的转柄连着木桥。',
  latch: '桥扣住了。两边的小车都能走这条路了。',
  home: '小蓝车到家啦。你还可以在这里开一会儿。',
  shore: '小蓝车在等桥落下来。',
} as const;
export type CreekVoice = keyof typeof creekLines;
export const creekLine = (line: CreekVoice) => `creek-${line}`;
