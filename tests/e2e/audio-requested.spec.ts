import {test,expect,type Page} from '@playwright/test';

const playing=(page:Page)=>page.evaluate(()=>{
 const howler=Reflect.get(window,'Howler') as unknown as {_howls:{playing:()=>boolean}[]}|undefined;
 return howler?howler._howls.filter(clip=>clip.playing()).length:0;
});
const soundId=(page:Page)=>page.evaluate(()=>{
 const howler=Reflect.get(window,'Howler') as unknown as {_howls:{_sounds:{_id:number}[]}[]};
 return howler._howls[0]?._sounds[0]?._id;
});

test('静音故事可主动听当前幕，从第一幕从头听也会重新播放',async({page})=>{
 await page.goto('/#/stories/ST01');
 await expect(page.locator('.picture-story')).toHaveAttribute('data-save','saved');
 expect(await playing(page)).toBe(0);
 await page.getByRole('button',{name:'听这一幕',exact:true}).click();
 await expect.poll(()=>playing(page)).toBe(1);
 const previous=await soundId(page);
 await page.getByRole('button',{name:'从头听',exact:true}).click();
 await expect.poll(()=>soundId(page)).not.toBe(previous);
 await expect.poll(()=>playing(page)).toBe(1);
 await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','0');
 await page.getByRole('button',{name:'下一幕',exact:true}).click();
 await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','1');
 expect(await playing(page)).toBe(0);
 await expect(page.getByRole('button',{name:'开启声音',exact:true})).toBeVisible();
});

test('家长试听可以停止，退出入口回到原按钮，试听保持原静音设置',async({page})=>{
 await page.goto('/#/explore');
 const gate=page.getByRole('button',{name:/家长设置/});
 await gate.click();
 await page.getByRole('dialog',{name:'请家长来看看'}).press('Escape');
 await expect(gate).toBeFocused();
 await gate.click();
 await page.getByRole('link',{name:'我是家长，进入设置'}).click();
 const soundSetting=page.getByRole('checkbox',{name:/声音引导/});
 await expect(soundSetting).not.toBeChecked();
 await page.getByRole('button',{name:'听一段中文引导'}).click();
 await expect.poll(()=>playing(page)).toBe(1);
 await page.getByRole('button',{name:'停止试听'}).click();
 await expect.poll(()=>playing(page)).toBe(0);
 await expect(soundSetting).not.toBeChecked();
 await page.reload();
 await expect(soundSetting).not.toBeChecked();
});

test('独立游戏使用固定录音，静音时能主动听完并继续操作', async ({page}) => {
  await page.goto('/#/play/H01?car=CAR01');
  const guide = page.getByRole('button', {name: '听玩法', exact: true});
  await expect(guide).toBeVisible();
  const recording = page.waitForRequest(request => /guide-H01-base-prompt(?:-[\w-]+)?\.mp3$/.test(new URL(request.url()).pathname));
  await guide.click();
  await recording;
  await expect.poll(() => playing(page)).toBe(1);
  await page.getByRole('button', {name: '停止朗读', exact: true}).click();
  await expect.poll(() => playing(page)).toBe(0);
  await expect(page.getByRole('button', {name: '开启声音', exact: true})).toBeVisible();
});

test('故事棋盘可以边听边操作，旁白等当前一句播完再更新', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/#/stories/ST03?step=1');
  const sound = page.getByRole('button', {name: '开启声音', exact: true});
  await sound.click();
  await page.getByRole('button', {name: '用车灯照弯道', exact: true}).click();
  const intro = page.waitForRequest(request => /scene-ST03-beam-intro(?:-[\w-]+)?\.mp3$/.test(new URL(request.url()).pathname));
  await page.getByRole('link', {name: /一起玩/}).click();
  await intro;
  await expect.poll(() => playing(page)).toBe(1);
  const previous = await soundId(page);
  await page.getByRole('button', {name: '打开车灯试一试', exact: true}).click();
  await expect(page.getByRole('complementary', {name: '故事旁白'})).toHaveAttribute('data-story-stage', 'progress');
  expect(await soundId(page)).toBe(previous);
  await expect.poll(() => soundId(page), {timeout: 14_000}).not.toBe(previous);
  await expect.poll(() => playing(page)).toBe(1);
  await page.getByRole('button', {name: '停止朗读', exact: true}).click();
  await expect.poll(() => playing(page)).toBe(0);
});
