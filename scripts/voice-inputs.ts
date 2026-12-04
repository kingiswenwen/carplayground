import {content} from '../src/domain/content';
import {pathToFileURL} from 'node:url';
import {storyBooks, storyPlayStages, type StoryBook} from '../src/domain/story-books';
import {checkStoryCatalog} from './story-catalog';
import {seatLine, storyLine, storyPlayLine, workshopLine} from '../src/domain/voice-lines';
import {missions} from '../src/game/v2/missions';

type VoiceInput = {id: string; text: string; voice: 'zf_001' | 'zm_009'; folder: 'story-books' | 'voices'};
export function storyVoiceInputs(books: readonly StoryBook[]): VoiceInput[] {
  const inputs: VoiceInput[] = [];
  for (const book of books) {
    book.frames.forEach(({text}, i) => inputs.push({id: storyLine(book, i), text, folder: 'story-books', voice: 'zf_001'}));
    for (const choice of book.choices) {
      inputs.push({id: storyLine(book, choice.id), text: choice.result.text, folder: 'story-books', voice: 'zf_001'});
      for (const part of storyPlayStages) {
        inputs.push({id: storyPlayLine(book, choice, part), text: choice.play[part], folder: 'voices', voice: 'zf_001'});
      }
      inputs.push({id: storyPlayLine(book, choice, 'ending'), text: choice.ending, folder: 'voices', voice: 'zf_001'});
    }
  }
  return inputs;
}

export const voiceInputs = storyVoiceInputs(storyBooks);
for (const mission of missions) {
  for (const scenario of mission.scenarios) {
    for (const part of ['prompt', 'success'] as const) {
      voiceInputs.push({id: workshopLine(mission.id, scenario.id, part), text: scenario[part], folder: 'voices', voice: 'zm_009'});
    }
  }
}
for (const car of content.cars) {
  if (!car.audio.startsWith('vehicle-name-')) voiceInputs.push({id: car.audio, text: car.name, folder: 'voices', voice: 'zf_001'});
}
voiceInputs.push({...seatLine, folder: 'voices', voice: 'zf_001'});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const books = checkStoryCatalog();
  const argument = process.argv[2];
  if (argument === '--next') {
    console.log(`ST${String(Number(books[books.length - 1].id.slice(2)) + 1).padStart(2, '0')}`);
  } else {
    const book = books.find(item => item.id === argument);
    if (!book) throw Error('未知绘本编号：' + argument);
    console.log(JSON.stringify(storyVoiceInputs([book])));
  }
}
