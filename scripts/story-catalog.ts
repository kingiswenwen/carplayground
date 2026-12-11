import {z} from 'zod';
import {activityIds} from '../src/domain/content-ids';
import {getCar} from '../src/domain/content';
import {
  storyBooks, storyIdPattern, storyPalettes, storyToyActivities, type StoryChoice, type StoryMilestone, type StoryToy,
} from '../src/domain/story-books';
import {getMission} from '../src/game/v2/missions';
import {maximumWorkshopRuns, type Scenario} from '../src/game/v2/rules';

const title = z.string().trim().min(1).max(32);
const copy = z.string().trim().min(1).max(160);
const key = z.string().regex(/^[A-Za-z][A-Za-z0-9-]{0,31}$/);
const assetName = z.string().regex(/^[a-z][a-z0-9-]{0,47}$/);
const option = z.string().trim().min(1).max(32);
const frame = z.strictObject({title, text: copy, art: assetName});
const milestone = z.discriminatedUnion('kind', [
  z.strictObject({kind: z.literal('control'), id: key, option}),
  z.strictObject({kind: z.literal('cargo'), id: key, at: z.enum(['car', 'stop']), target: key}),
  z.strictObject({kind: z.literal('stop'), vehicle: key, stop: key}),
  z.strictObject({kind: z.literal('trial')}),
  z.strictObject({kind: z.literal('moves')}),
]);
const choice = z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9-]{0,15}$/),
  label: title, symbol: assetName, activity: z.enum(activityIds), playLabel: title, result: frame,
  toy: z.enum(Object.keys(storyToyActivities) as StoryToy[]).optional(),
  play: z.strictObject({intro: copy, progress: copy, success: copy}), ending: copy,
  milestones: z.array(milestone).min(1).max(8),
  landmarks: z.record(key, title).optional(),
  cargoNames: z.record(key, title).optional(),
  cast: z.record(key, z.strictObject({name: title, model: z.string().regex(/^CAR\d+$/).optional()})).optional(),
  minimumRuns: z.number().int().min(1).max(maximumWorkshopRuns).optional(),
});
const catalog = z.array(z.strictObject({
  id: z.string().regex(storyIdPattern), title, invitation: copy, palette: z.enum(storyPalettes),
  cover: assetName, activity: z.enum(activityIds), playLabel: title,
  frames: z.tuple([frame, frame, frame, frame]), choices: z.tuple([choice, choice]),
})).min(1);

function validMilestone(event: StoryMilestone, scenario: Scenario) {
  const stop = (id: string) => scenario.stops.some(item => item.id === id);
  const vehicle = (id: string) => scenario.vehicles.some(item => item.id === id);
  switch (event.kind) {
    case 'control': return scenario.controls?.some(item => item.id === event.id && item.options.some(option => option.id === event.option));
    case 'cargo': return scenario.cargo?.some(item => item.id === event.id) && (event.at === 'car' ? vehicle(event.target) : stop(event.target));
    case 'stop': return vehicle(event.vehicle) && stop(event.stop);
    case 'trial': return !!scenario.experiment;
    case 'moves': return !scenario.experiment && (scenario.roads.length > 0 || scenario.freeDraw);
  }
}

function checkChoice(storyId: string, option: StoryChoice) {
  if (option.toy && storyToyActivities[option.toy] !== option.activity) {
    throw Error(`绘本 ${storyId}/${option.id} 的玩具和活动编号不一致`);
  }
  const mission = getMission(option.activity);
  if (!mission) throw Error(`绘本 ${storyId}/${option.id} 引用了不存在的玩法`);
  const scenario = mission.scenarios[0];
  if (option.milestones.some(event => !validMilestone(event, scenario)) ||
      Object.keys(option.landmarks ?? {}).some(id => !scenario.stops.some(stop => stop.id === id)) ||
      Object.keys(option.cargoNames ?? {}).some(id => !scenario.cargo?.some(cargo => cargo.id === id)) ||
      Object.entries(option.cast ?? {}).some(([id, role]) => !scenario.vehicles.some(vehicle => vehicle.id === id) || (role.model && !getCar(role.model))) ||
      (option.minimumRuns !== undefined && scenario.goal.kind !== 'create')) {
    throw Error(`绘本 ${storyId}/${option.id} 的地点、里程碑或完成目标与玩法不一致`);
  }
}

export function checkStoryCatalog(rows: unknown = storyBooks) {
  const books = catalog.parse(rows);
  const titles = new Set<string>();
  let previous = 0;
  for (const book of books) {
    const number = Number(book.id.slice(2));
    if (number <= previous || titles.has(book.title)) throw Error(`绘本编号应递增，且标题不可重复：${book.id}`);
    previous = number;
    titles.add(book.title);
    const [left, right] = book.choices;
    if (left.id === right.id || left.activity === right.activity ||
        !book.choices.some(option => option.activity === book.activity)) {
      throw Error(`绘本 ${book.id} 需要两条不同且包含默认玩法的分支`);
    }
    book.choices.forEach(option => checkChoice(book.id, option));
  }
  return books;
}
