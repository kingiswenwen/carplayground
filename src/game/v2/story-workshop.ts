import type {StoryBook, StoryChoice, StoryPlayStage} from '../../domain/story-books';
import type {Scenario, Snapshot} from './rules';

export type StoryPlay = {book: StoryBook; choice: StoryChoice};

const landmarks: Readonly<Partial<Record<string, Record<string, string>>>> = {
  T03: {finish: '柳树下'},
  H02: {finish: '柳树旁的缺口'},
  T02: {end: '对岸收货处'},
  H01: {end: '生日野餐地点'},
  A02: {north: '弯道上方', south: '弯道下方', end: '亮窗下'},
};

export function storyWorkshopScenario(scenario: Scenario, play: StoryPlay | undefined): Scenario {
  if (!play) return scenario;
  const activity = play.choice.activity;
  const names = landmarks[activity];
  return {
    ...scenario,
    stops: names ? scenario.stops.map(stop => names[stop.id] ? {...stop, title: names[stop.id]} : stop) : scenario.stops,
    goal: activity === 'A02' ? {kind: 'create', minRuns: 2} : scenario.goal,
  };
}

export function storyPlayStage(play: StoryPlay, snapshot: Snapshot, complete: boolean): StoryPlayStage {
  if (complete) return 'success';
  const delivered = (cargo: string, destination: string) =>
    snapshot.cargo[cargo]?.at === 'stop' && snapshot.cargo[cargo].id === destination;
  const progressed: Readonly<Partial<Record<string, () => boolean>>> = {
    T03: () => snapshot.choices.upper === 'on' || snapshot.choices.lower === 'on',
    H02: () => snapshot.cargo.board?.at === 'car' && snapshot.cargo.board.id === 'helper',
    T02: () => delivered('block1', 'end') || delivered('block2', 'end') || delivered('block3', 'end'),
    H01: () => delivered('apple', 'end') || delivered('blanket', 'end'),
    S02: () => snapshot.trials.length > 0,
    A02: () => snapshot.runs.length > 0,
  };
  return progressed[play.choice.activity]?.() ? 'progress' : 'intro';
}
