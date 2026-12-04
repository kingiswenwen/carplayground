import type {StoryBook, StoryChoice, StoryMilestone, StoryPlayStage} from '../../domain/story-books';
import type {Scenario, Snapshot} from './rules';

export type StoryPlay = {book: StoryBook; choice: StoryChoice};

export function storyWorkshopScenario(scenario: Scenario, play: StoryPlay | undefined): Scenario {
  if (!play) return scenario;
  const {landmarks, minimumRuns} = play.choice;
  const stops = landmarks ? scenario.stops.map(stop => {
    const title = landmarks[stop.id];
    return title ? {...stop, title} : stop;
  }) : scenario.stops;
  const goal = minimumRuns && scenario.goal.kind === 'create'
    ? {...scenario.goal, minRuns: minimumRuns}
    : scenario.goal;
  return {...scenario, stops, goal};
}

function reached(event: StoryMilestone, state: Snapshot): boolean {
  switch (event.kind) {
    case 'control': return state.choices[event.id] === event.option;
    case 'cargo': return state.cargo[event.id]?.at === event.at && state.cargo[event.id]?.id === event.target;
    case 'stop': return state.cars[event.vehicle] === event.stop;
    case 'trial': return state.trials.length > 0;
    case 'moves': return state.runs.length > 0;
  }
}

export function storyPlayStage(play: StoryPlay, snapshot: Snapshot, complete: boolean): StoryPlayStage {
  if (complete) return 'success';
  return play.choice.milestones.some(event => reached(event, snapshot)) ? 'progress' : 'intro';
}
