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
      expect(statSync('src/assets/talk/' + key + '-' + voice + '.mp3').size).toBeGreaterThan(10000);
    }
});

it('一次只比较一个条件，微小误差不当作明显差异', () => {
  const start = {pull: 44, sand: false};
  expect(compareTrials(start, {pull: 45, sand: false})).toBe('same');
  expect(compareTrials(start, {pull: 87, sand: false})).toBe('far');
  expect(compareTrials(start, {pull: 44, sand: true})).toBe('sand');
  expect(compareTrials(start, {pull: 87, sand: true})).toBe('both');
});
