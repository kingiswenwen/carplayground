import {expect,it} from 'vitest';
import {storyBooks} from '../src/domain/story-books';
import {readerMission,readerTitles,endingLines} from '../src/domain/reader';
import {lines} from '../src/domain/discovery';
import {childCarName} from '../src/domain/showroom-labels';
import {content} from '../src/domain/content';

it('绘本每个分支都有题目、任务和已录制的叙事结尾',()=>{
  for(const book of storyBooks){
    expect(book.choices).toContain(readerMission(book));
    for(const choice of book.choices){
      expect(readerMission(book,choice)).toBe(choice);
      const titles = readerTitles(book,choice);
      expect(titles).toHaveLength(4);
      expect(titles.every(Boolean)).toBe(true);
      expect(lines['go-'+choice.id]).toBeTruthy();
      for(const key of endingLines(book,choice)){
        expect(lines[key]).toBeTruthy();
        expect(key).not.toBe('retell');
      }
    }
  }
  expect(readerMission(storyBooks[0]).id).toBe('ribbon');
  expect(readerMission(storyBooks[8]).id).toBe('backpack');
});
it('在展车型儿童标签均为中文或数字，可区分同一品牌车型',()=>{
  const names=content.cars.map(childCarName);
  expect(names.filter(s=>/[a-z]/i.test(s))).toEqual([]);
  expect(names.filter((s,i)=>names.indexOf(s)!==i)).toEqual([]);
});
