import 'fake-indexeddb/auto';
import {afterAll, expect, it} from 'vitest';
import {
  clearLocalData,
  makeBackup,
  parseBackup,
  replaceBackup,
  serializeBackup,
} from '../src/services/backup';
import {db, type Album} from '../src/services/storage';

afterAll(async () => {
  await db.delete();
});
const book: Album = {
  id: 'three-stops',
  createdAt: new Date().toISOString(),
  pages: [
    {stop: 'backpack', fact: 'seedFirst'},
    {stop: 'crossing', fact: 'ducksLead'},
    {stop: 'guests', fact: 'guestDino', photo: 'data:image/jpeg;base64,/9j/AAAA'},
  ],
};
it('新旧备份都能打开。接龙、图片、讲述人和花朵印章一起恢复', async () => {
  await db.albums.put(book);
  const copy = await makeBackup();
  copy.settings.narrator = 'Vivian';
  copy.settings.fixedVoice = true;
  copy.creations.push({
    id: 'poster',
    version: 1,
    createdAt: book.createdAt,
    kind: 'poster',
    carId: 'CAR01',
    background: '#ffeecc',
    caption: '我的海报',
    marks: [{shape: 'flower', color: '#ab4343', x: 0.4, y: 0.3}],
  });
  expect(copy.albums).toEqual([book]);
  const legacy = JSON.parse(serializeBackup(copy));
  delete legacy.albums;
  delete legacy.settings.narrator;
  delete legacy.settings.fixedVoice;
  expect(parseBackup(JSON.stringify(legacy)).albums).toEqual([]);
  await clearLocalData();
  expect(await db.albums.count()).toBe(0);
  await replaceBackup(parseBackup(serializeBackup(copy)));
  expect((await db.albums.get(book.id))?.pages).toEqual(book.pages);
  expect((await db.settings.get('default'))?.narrator).toBe('Vivian');
  expect((await db.settings.get('default'))?.fixedVoice).toBe(true);
  expect((await db.creations.get('poster'))?.marks[0].shape).toBe('flower');
});
it('拒绝不连贯的路线、外部图片和伪造的提示，原绘本仍可重读', async () => {
  await db.albums.put(book);
  const previous = await makeBackup();
  for (const wrong of [
    {photo: 'https://example.org/image.jpg'},
    {fact: 'nonexistent'},
    {stop: 'ink'},
    {stop: 'crossing'},
  ]) {
    const next = structuredClone(previous);
    Object.assign(next.albums[0].pages[2], wrong);
    await expect(replaceBackup(next)).rejects.toThrow('备份版本或内容格式');
    expect(await db.albums.get(book.id)).toEqual(book);
  }
});
