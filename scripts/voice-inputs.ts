import {content} from '../src/domain/content';
import {storyBooks, storyPlayStages} from '../src/domain/story-books';
import {seatLine, storyLine, storyPlayLine, workshopLine} from '../src/domain/voice-lines';
import {missions} from '../src/game/v2/missions';

type VoiceInput = {id: string; text: string; voice: 'zf_001' | 'zm_009'; folder: 'story-books' | 'voices'};
export const voiceInputs: VoiceInput[] = [];

for (const book of storyBooks) {
  book.frames.forEach(({text}, i) => voiceInputs.push({id: storyLine(book, i), text, folder: 'story-books', voice: 'zf_001'}));
  for (const choice of book.choices) {
    voiceInputs.push({id: storyLine(book, choice.id), text: choice.result.text, folder: 'story-books', voice: 'zf_001'});
    for (const part of storyPlayStages) {
      voiceInputs.push({id: storyPlayLine(book, choice, part), text: choice.play[part], folder: 'voices', voice: 'zf_001'});
    }
    voiceInputs.push({id: storyPlayLine(book, choice, 'ending'), text: choice.ending, folder: 'voices', voice: 'zf_001'});
  }
}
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
