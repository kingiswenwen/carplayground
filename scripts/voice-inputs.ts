import {tickets} from '../src/game/playroom/shelf';
import content from '../content/r3.json' with {type: 'json'};
import {pathToFileURL} from 'node:url';
import {storyBooks, storyPlayStages, type StoryBook} from '../src/domain/story-books';
import {checkStoryCatalog} from './story-catalog';
import profiles from '../content/vehicle-profiles.json';
import {
  creekLine, creekLines, toyLine, seatLine, stepLine, stepLines, storyChoiceLine, storyLine, storyPlayLine, vehicleTypeLine,
  voiceAssetId, voiceModel, voiceOptions, workshopLine, type CreekVoice, type StepLine, type Voice,
} from '../src/domain/voice-lines';
import {missions} from '../src/game/v2/missions';

type Folder = 'story-books' | 'voices';
type VoiceInput = {id: string; text: string; voice: typeof voiceModel[Voice]; folder: Folder};

function paired(id: string, text: string, defaultFolder: Folder = 'voices'): VoiceInput[] {
  return voiceOptions.map(voice => {
    const asset = voiceAssetId(id, voice);
    return {id: asset, text, folder: asset === id ? defaultFolder : 'voices', voice: voiceModel[voice]};
  });
}

export function storyVoiceInputs(books: readonly StoryBook[]): VoiceInput[] {
  return books.flatMap(book => [
    ...book.frames.flatMap(({text}, i) => paired(storyLine(book, i), text, 'story-books')),
    ...book.choices.flatMap(choice => [
      ...paired(storyLine(book, choice.id), choice.result.text, 'story-books'),
      ...paired(storyChoiceLine(book, choice), choice.label),
      ...storyPlayStages.flatMap(part => paired(storyPlayLine(book, choice, part), choice.play[part])),
      ...paired(storyPlayLine(book, choice, 'ending'), choice.ending),
    ]),
  ]);
}

const creekVoiceInputs = Object.entries(creekLines).flatMap(([line, text]) => paired(creekLine(line as CreekVoice), text));

const toyVoiceInputs = Object.entries(tickets).flatMap(([id, entry]) => paired(toyLine(id), entry.invitation));

export const voiceInputs = [
  ...toyVoiceInputs,
  ...creekVoiceInputs,
  ...storyVoiceInputs(storyBooks),
  ...missions.flatMap(mission => mission.scenarios.flatMap(scenario =>
    (['prompt', 'success'] as const).flatMap(part => paired(workshopLine(mission.id, scenario.id, part), scenario[part])))),
  ...content.cars.flatMap(car => paired(car.audio, car.name).filter(clip =>
    !car.audio.startsWith('vehicle-name-') || clip.id !== car.audio)),
  ...[...new Set(profiles.map(profile=>profile.bodyStyle))].flatMap(text => paired(vehicleTypeLine(text), text)),
  ...Object.entries(stepLines).flatMap(([step, text]) => paired(stepLine(step as StepLine), text)),
  ...paired(seatLine.id, seatLine.text),
];

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const books = checkStoryCatalog();
  const argument = process.argv[2];
  if (argument === '--next') {
    console.log(`ST${String(Number(books[books.length - 1].id.slice(2)) + 1).padStart(2, '0')}`);
  } else if (argument === 'playroom') {
    console.log(JSON.stringify(toyVoiceInputs));
  } else if (argument === 'creek') {
    console.log(JSON.stringify(creekVoiceInputs));
  } else {
    const book = books.find(item => item.id === argument);
    if (!book) throw Error('未知绘本编号：' + argument);
    console.log(JSON.stringify(storyVoiceInputs([book])));
  }
}
