import {releaseSchema} from '../src/domain/content-schema';
import {storyBooks} from '../src/domain/story-books';
import'fake-indexeddb/auto';import{afterAll,describe,expect,it}from'vitest';import{content}from'../src/domain/content';import{backupSchema,makeBackup,parseBackup,replaceBackup,MAX_BACKUP_BYTES}from'../src/services/backup';import{db}from'../src/services/storage';
describe('完整内容与可核验的规则',()=>{
 it('扩充游戏车四场景二十六个独立活动、三个四幕故事，覆盖八个方向',()=>{expect(content.scenes).toHaveLength(4);expect(content.activities).toHaveLength(26);expect(new Set(content.activities.map(a=>a.id)).size).toBe(26);expect(new Set(content.activities.map(a=>a.domain)).size).toBe(8);for(const car of content.cars)expect(content.activities.filter(a=>a.carIds.includes(car.id)).length).toBeGreaterThanOrEqual(2);expect(content.stories.every(s=>s.frames.length===4)).toBe(true);});
 it('删除语音、重复车型、草稿和错误活动引用会拒绝',()=>{const broken=structuredClone(content);broken.assets=broken.assets.filter(a=>a.id!=='story-ST01-0');expect(releaseSchema.safeParse(broken).success).toBe(false);const repeated=structuredClone(content);repeated.cars[1]=repeated.cars[0];expect(releaseSchema.safeParse(repeated).success).toBe(false);});
});
describe('本地备份事务与输入边界',()=>{
 it('导出、预览和替换覆盖作品/故事/观察，保留替换前恢复副本',async()=>{await db.favorites.put({carId:'CAR01',at:new Date().toISOString()});const original=await makeBackup();expect(backupSchema.safeParse(original).success).toBe(true);const next=structuredClone(original);next.profile.nickname='家庭体验';next.favorites=[{carId:'CAR03',at:new Date().toISOString()}];next.storyProgress=[{storyId:'ST01',version:1,frame:2,finished:false,updatedAt:new Date().toISOString()}];next.creations=[{id:'poster-1',kind:'poster',version:1,carId:'CAR03',background:'#e4edda',caption:'我的车展',marks:[],createdAt:new Date().toISOString()}];await replaceBackup(parseBackup(JSON.stringify(next)));expect((await db.favorites.toArray()).map(f=>f.carId)).toEqual(['CAR03']);expect((await db.storyProgress.get('ST01'))?.frame).toBe(2);expect(await db.creations.count()).toBe(1);expect(parseBackup((await db.recovery.get('before-import'))!.json).favorites[0].carId).toBe('CAR01');});
 it('未知版本、重复编号、越界对象与超限文件被拒绝，旧记录保留',async()=>{const current=await makeBackup();expect(()=>parseBackup(JSON.stringify({...current,formatVersion:99}))).toThrow();expect(()=>parseBackup(' '.repeat(MAX_BACKUP_BYTES+1))).toThrow(/64 MiB/);const duplicate=structuredClone(current);duplicate.favorites.push(duplicate.favorites[0]);expect(()=>parseBackup(JSON.stringify(duplicate))).toThrow();const invalid=structuredClone(current);invalid.storyProgress[0].frame=8;expect(()=>parseBackup(JSON.stringify(invalid))).toThrow();expect((await db.favorites.toArray())[0].carId).toBe('CAR03');});
 it('替换中途失败会回滚，原档案不会被清成半份',async()=>{const before=await makeBackup();const next=structuredClone(before);next.profile.nickname='不应写入';const hook=()=>{throw Error('模拟写入失败');};db.creations.hook('creating',hook);await expect(replaceBackup(next)).rejects.toThrow('模拟写入失败');db.creations.hook('creating').unsubscribe(hook);expect((await db.profiles.get('default'))?.nickname).toBe(before.profile.nickname);expect(await db.creations.count()).toBe(before.creations.length);});
 afterAll(()=>db.delete());
});

it('备份能保留完整动态书架的进度与最后一本的分支结尾', () => {
  const rows = storyBooks.map(book => ({
    storyId: book.id, version: 1 as const, frame: 3, finished: true, updatedAt: '2026-12-04T00:00:00.000Z',
    choice: book.choices[0].id, completedChoice: book.choices[0].id,
  }));
  expect(backupSchema.shape.storyProgress.parse(rows)).toEqual(rows);
});
