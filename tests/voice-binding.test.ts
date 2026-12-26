import {expect, it} from 'vitest';
import {existsSync} from 'node:fs';
import {lines, question} from '../src/domain/discovery';
import {
  completion,
  finishCue,
  gardenCue,
  parkingCue,
  crossingCue,
  rampCue,
  tripCues,
  supersedesCue,
} from '../src/domain/scene-voice';
import {pictureClues} from '../src/domain/picture-clues';
import {roads, stops, stopInfo, replayPages, routesAfter} from '../src/domain/expeditions';
import {tickets} from '../src/game/playroom/shelf';
import {vehicleTypeLine, voiceAssetId, voiceOptions} from '../src/domain/voice-lines';
import {classicVoiceFor, narrators, vehicleClip} from '../src/domain/narrators';
import carLines from '../content/vehicle-talk.json';
import {storyBooks} from '../src/domain/story-books';
import content from '../content/r3.json';
import profiles from '../content/vehicle-profiles.json';
import pack from '../content/story-media.json';

it('all child-facing map locations and activities have an opening prompt in each narration pack', () => {
  const paths = ['welcome', 'fork', 'atlas', 'trail', 'draw', ...Object.keys(tickets)];
  expect(new Set(paths).size).toBe(35);
  for (const path of paths) {
    const cue = question(path);
    expect(cue, path).toBeTruthy();
    for (const name of narrators)
      expect(Object.hasOwn(pack.audio, cue + '-' + name + '.mp3'), path + ' ' + name).toBe(true);
  }
  for (const cue of Object.values(completion)) expect(lines[cue]).toBeTruthy();
  expect(question('not-a-game')).toBeUndefined();
});

it('the same vehicle in three books has the right mission and destination', () => {
  expect(question('C02')).toBe('pickCake');
  expect(question('C02', 'ST09')).toBe('seedTrip');
  expect(question('E02', 'ST07')).toBe('pickBunny');
  expect(question('A02', 'ST11')).toBe('ink');
  expect(question('A02', 'ST03')).toBe('makeRoad');
  expect(tripCues('theatre', false, false)).toEqual({loaded: 'lightFirst', arrival: 'rideStop'});
  expect(tripCues('theatre', true, false).loaded).toBe('rideNow');
  expect(tripCues('seeds', false, false)).toEqual({loaded: 'seedGo', arrival: 'seedStop'});
  expect(tripCues('rain', false, false).loaded).toBe('paperAboard');
  expect(tripCues('rain', false, true)).toEqual({loaded: 'rain', arrival: 'paperStop'});
  expect(tripCues('outing', false, false).arrival).toBe('unload');
});

it('free play never inherits an unrelated ending and two branches of the same activity differ', () => {
  expect(finishCue('A01')).toBe('savedArt');
  expect(finishCue('C02')).toBe('cakeDone');
  expect(finishCue('C02', stopInfo('backpack').choice)).toBeUndefined();
  expect(finishCue('H02', stopInfo('friend').choice)).toBe('did-friend');
  expect(finishCue('H02', stopInfo('chimes').choice)).toBe('did-chimes');
  expect(finishCue('H02')).toBe('overBridge');
  expect(finishCue('E02', stopInfo('bank').choice)).toBe('arrived');
  expect(finishCue('A02', stopInfo('ink').choice)).toBe('did-ink');
  expect(finishCue('A02', stopInfo('chalk').choice)).toBe('did-chalk');
  expect(finishCue('creek')).toBeUndefined();
  expect(finishCue('S01')).toBeUndefined();
});

it('the lamp, duck count and vehicle round determine the prompt, including on restore', () => {
  expect([0, 1, 2, 3].map((n) => crossingCue(false, true, n, 0))).toEqual([
    'wordStop',
    'duckOne',
    'duckTwo',
    'wordGo',
  ]);
  expect(crossingCue(false, false, 3, 0)).toBe('duckClear');
  expect(crossingCue(false, true, 3, 1)).toBe('did-crossing');
  expect([0, 1, 2, 3].map((n) => crossingCue(true, false, 0, n))).toEqual([
    'parade',
    'paradeOne',
    'paradeTwo',
    'paradeDone',
  ]);
  for (const cue of [
    'wordGo',
    'wordStop',
    'boatClear',
    'bearHome',
    'bearRide',
    'rideStop',
    'backOut',
    'wrongWheel',
    'seedStop',
    'did-ride',
  ] as const)
    expect(supersedesCue(cue), cue).toBe(true);
});

it('garden feedback does not claim a dry or empty bed has bloomed', () => {
  expect(gardenCue(0, 0, 0)).toBe('plant');
  expect(gardenCue(1, 0, 1)).toBe('dry');
  expect(gardenCue(0, 2, 2)).toBe('wet');
  expect(gardenCue(1, 2, 2)).toBe('differentBeds');
  expect(gardenCue(1, 3, 1)).toBe('bloom');
  expect(gardenCue(1, 3, 2)).toBe('nextFlower');
  expect(gardenCue(3, 3, 1)).toBe('sideBySide');
});

it('parking progress and ramp comparisons follow the current experiment', () => {
  expect([2, 1, 0].map((n) => parkingCue(n, true, false, false))).toEqual([
    'nightParked',
    'oneBay',
    'nightGarage',
  ]);
  expect(parkingCue(0, false, true, false)).toBe('longBay');
  expect(parkingCue(0, false, false, true)).toBe('wordStar');
  const hard = {sand: false, pull: 125},
    soft = {...hard, sand: true};
  expect(rampCue(false, hard, hard)).toBe('biggerOrSmaller');
  expect(rampCue(true, hard, hard)).toBe('swap');
  expect(rampCue(true, hard, soft)).toBe('sand');
  expect(rampCue(false, hard, soft)).toBe('again');
  expect(rampCue(true, hard, {sand: true, pull: 72})).toBe('both');
});

it('all clues and all reachable story sentences resolve under all three narrators', () => {
  const script = new Set<string>();
  for (const book of storyBooks) {
    for (const [index, clue] of pictureClues[book.id].entries()) {
      for (const key of ['ask', 'found'] as const) {
        const name = book.id + '-' + key + '-' + index;
        expect(lines[name]).toBe(clue[key]);
        script.add(name);
      }
    }
  }
  for (const first of stops)
    for (const second of roads[first]) {
      const pair = [{stop: first}, {stop: second}];
      for (const offset of [0, 1, 2])
        for (const third of routesAfter(pair, offset))
          for (const {key} of replayPages([...pair, {stop: third}])) script.add(key);
    }
  for (const key of script)
    for (const actor of narrators) {
      expect(Object.hasOwn(pack.audio, key + '-' + actor + '.mp3'), key + ' ' + actor).toBe(true);
    }
});

it('a fixed catalogue voice is optional and an unrecorded new model can still pronounce its original name', () => {
  expect(classicVoiceFor({voice: 'male'})).toBe('male');
  expect(classicVoiceFor({voice: 'male', narrator: 'Vivian'})).toBe('female');
  expect(classicVoiceFor({voice: 'female', narrator: 'Uncle_fu'})).toBe('male');
  expect(classicVoiceFor({voice: 'female', narrator: 'Uncle_fu', fixedVoice: true})).toBe('female');
  expect(vehicleClip('vehicle-name-CAR9999', true)).toBe('vehicle-name-CAR9999');
});

it('car names and body styles have three narrated and two original recordings each', () => {
  const labels = new Set<string>();
  for (const car of content.cars) {
    const type = profiles.find((p) => p.id === car.id)!.bodyStyle;
    for (const [id, text] of [
      [car.audio, '这是' + car.name + '。'],
      [vehicleTypeLine(type), '这是一辆' + type + '。'],
    ]) {
      if (labels.has(id)) continue;
      labels.add(id);
      expect(carLines[id as keyof typeof carLines], id).toBe(text);
      expect(vehicleClip(id, true)).toBe('talk-' + id);
      expect(vehicleClip(id, false)).toBe(id);
      for (const speaker of narrators) {
        const name = id + '-' + speaker + '.mp3';
        expect(Object.hasOwn(pack.audio, name), name).toBe(true);
        expect(existsSync('src/assets/talk/' + name), name).toBe(true);
      }
      for (const voice of voiceOptions) {
        const clip = voiceAssetId(id, voice);
        const file = /^vehicle-name-CAR\d+$/.test(clip)
          ? 'public/' + content.assets.find((a) => a.id === clip)!.path
          : 'src/assets/voices/' + clip + '.mp3';
        expect(existsSync(file), file).toBe(true);
      }
    }
  }
  expect(labels.size).toBe(content.cars.length + new Set(profiles.map((p) => p.bodyStyle)).size);
});
