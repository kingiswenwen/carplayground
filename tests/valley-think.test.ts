import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';
import {jumpDistance, tickets} from '../src/game/playroom/shelf';
import {regions} from '../src/game/valley/regions';
import {Think} from '../src/game/valley/Think';
import {choicesFor, puzzles} from '../src/game/valley/think-puzzles';

describe('地图上的想一想', () => {
  it('每站有一题，低龄能直接看图选择，探索岛有三种选择', () => {
    expect(Object.keys(puzzles).sort()).toEqual(Object.keys(tickets).sort());
    const questions = new Set();
    for (const region of regions) {
      for (const id of region.stops) {
        const puzzle = puzzles[id];
        const choices = choicesFor(puzzle, 0);
        questions.add(puzzle.question);
        expect(choices).toHaveLength(region.id === 'isle' ? 3 : 2);
        expect(new Set(choices.map(choice => choice[0])).size).toBe(choices.length);
        expect(puzzle.reason).not.toBe(puzzle.hint);
        if (region.id === 'bay') {
          expect(choices.every(([, ...icons]) => icons.length > 0)).toBe(true);
        }
      }
    }
    expect(questions.size).toBe(30);
  });

  it('调换位置后，有且只有一个正确选项，图文一起移动', () => {
    for (const puzzle of Object.values(puzzles)) {
      const initial = [puzzle.answer, ...puzzle.alternatives];
      const positions = initial.map((_, first) => {
        const choices = choicesFor(puzzle, first);
        expect(new Set(choices)).toEqual(new Set(initial));
        return choices.indexOf(puzzle.answer);
      });
      expect(new Set(positions).size).toBe(initial.length);
      expect(choicesFor(puzzle, 0)).toEqual(initial);
    }
  });

  it('所有题目都能显示可听题的对话框和完整备选图案，未作答不能结算', () => {
    for (const id of regions.flatMap(region => [...region.stops])) {
      const html = renderToStaticMarkup(createElement(Think, {id, onClose() {}, onComplete() {}}));
      expect(html).toContain('<dialog');
      expect(html).toContain('听题');
      expect(html).toContain(puzzles[id].question);
      for (const [label] of choicesFor(puzzles[id], 0)) expect(html).toContain(label);
      // A missing icon silently falls back to the generic star preview.
      expect(html).not.toContain('data:image/webp');
      expect(html).not.toContain('think-go');
    }
  });

  it('沙地实验与小镇中的路面和弹簧规则一致', () => {
    for (const pull of [20, 60, 100]) {
      expect(jumpDistance(pull, true)).toBeLessThan(jumpDistance(pull, false));
      expect(jumpDistance(pull, false)).toBeLessThan(jumpDistance(pull + 20, false));
    }
  });
});
