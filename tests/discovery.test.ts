import {narrators} from '../src/domain/narrators';
import {expect, it} from 'vitest';
import {statSync} from 'node:fs';
import books from '../content/story-books.json';
import {tickets} from '../src/game/playroom/shelf';
import {lines, actions, question, compareTrials} from '../src/domain/discovery';

it('给每个游戏和故事分支配对问题与三套录音', () => {
  for (const id of [...Object.keys(tickets), 'draw']) expect(lines[question(id)!], id).toBeTruthy();
  for (const book of books) {
    for (let i = 0; i < 4; i++) expect(lines[book.id + '-' + i]).toBeTruthy();
    for (const {activity} of book.choices) {
      expect(actions[activity]).toBeTruthy();
      expect(lines[question(activity, book.id)!]).toBeTruthy();
    }
  }
  for (const key of Object.keys(lines))
    for (const voice of narrators) {
      // A two-syllable name can be under one second at 64 kbps.
      const minimum = key.startsWith('island-') ? 6000 : 10000;
      expect(statSync('src/assets/talk/' + key + '-' + voice + '.mp3').size, key + voice).toBeGreaterThan(minimum);
    }
});

it('一次只比较一个条件，微小误差不当作明显差异', () => {
  const start = {pull: 44, sand: false};
  expect(compareTrials(start, {pull: 45, sand: false})).toBe('same');
  expect(compareTrials(start, {pull: 87, sand: false})).toBe('far');
  expect(compareTrials(start, {pull: 44, sand: true})).toBe('sand');
  expect(compareTrials(start, {pull: 87, sand: true})).toBe('both');
});

it('十二个岛都有独立报站词，先听到地名', () => {
  const islands = {creek:'开合桥', M01:'停车', H03:'洗车', L02:'救援', T01:'装轮胎', S01:'坡道',
    S02:'探照灯', E03:'过马路', E02:'野餐', A02:'画画', trail:'兜风', books:'绘本'};
  for (const [id, caption] of Object.entries(islands)) {
    expect(lines['island-' + id]?.startsWith(caption), id).toBe(true);
  }
});
