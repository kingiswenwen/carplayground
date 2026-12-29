import {test,expect,type Page} from '@playwright/test';

const playing=(page:Page)=>page.evaluate(()=>{
 const howler=Reflect.get(window,'Howler') as unknown as {_howls:{playing:()=>boolean}[]}|undefined;
 return howler?howler._howls.filter(clip=>clip.playing()).length:0;
});
const soundId=(page:Page)=>page.evaluate(()=>{
 const howler=Reflect.get(window,'Howler') as unknown as {_howls:{_sounds:{_id:number}[]}[]};
 return howler._howls[0]?._sounds[0]?._id;
});

test('静音时提示开声，开启后从第一幕从头听会重新播放',async({page})=>{
 await page.goto('/#/stories/ST01');
 await expect(page.locator('.picture-story')).toHaveAttribute('data-save','saved');
 expect(await playing(page)).toBe(0);
 await page.getByRole('button',{name:'听这一幕',exact:true}).click();
 await expect(page.locator('.audio-notice')).toContainText('声音已关');
 expect(await playing(page)).toBe(0);
 await page.locator('.voices-sound').click();
 await expect.poll(()=>playing(page)).toBe(1);
 const previous=await soundId(page);
 await page.getByRole('button',{name:'从头听',exact:true}).click();
 await expect.poll(()=>soundId(page)).not.toBe(previous);
 await expect.poll(()=>playing(page)).toBe(1);
 await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','0');
 await page.locator('.voices-sound').click();
 await page.getByRole('button',{name:'下一幕',exact:true}).click();
 await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','1');
 expect(await playing(page)).toBe(0);
 await expect(page.locator('.voices-sound')).toHaveAttribute('aria-pressed','false');
});

test('家长试听可以停止，退出入口回到原按钮，关闭声音后刷新仍静音',async({page})=>{
 await page.goto('/?classic=1#/explore');
 const gate=page.getByRole('button',{name:/家长设置/});
 await gate.click();
 await page.getByRole('dialog',{name:'请家长来看看'}).press('Escape');
 await expect(gate).toBeFocused();
 await gate.click();
 await page.getByRole('link',{name:'我是家长，进入设置'}).click();
 const soundSetting=page.getByRole('checkbox',{name:/声音引导/});
 await expect(soundSetting).not.toBeChecked();
 await page.getByRole('button',{name:'听一段中文引导'}).click();
 await expect(page.locator('.audio-notice')).toContainText('声音已关');
 expect(await playing(page)).toBe(0);
 await soundSetting.check();
 await page.getByRole('button',{name:'听一段中文引导'}).click();
 await expect.poll(()=>playing(page)).toBe(1);
 await page.getByRole('button',{name:'停止试听'}).click();
 await expect.poll(()=>playing(page)).toBe(0);
 await soundSetting.uncheck();
 await expect(soundSetting).not.toBeChecked();
 await page.reload();
 await expect(soundSetting).not.toBeChecked();
});

test('独立游戏使用固定录音，静音时提示开声，开声后能听并停止', async ({page}) => {
  await page.goto('/?classic=1#/play/H01?car=CAR01');
  const guide = page.getByRole('button', {name: '听玩法', exact: true});
  await expect(guide).toBeVisible();
  const recording = page.waitForRequest(request => /toy-H01(?:-[\w-]+)?\.mp3$/.test(new URL(request.url()).pathname));
  await guide.click();
  await expect(page.locator('.audio-notice')).toContainText('声音已关');
  expect(await playing(page)).toBe(0);
  await page.getByRole('banner').getByRole('button',{name:'开启声音'}).click();
  await recording;
  await expect.poll(() => playing(page)).toBe(1);
  await page.getByRole('button', {name: '停止朗读', exact: true}).click();
  await expect.poll(() => playing(page)).toBe(0);
  await expect(page.getByRole('banner').getByRole('button', {name: '关闭声音', exact: true})).toBeVisible();
});

test('故事玩具可以边听边操作，旁白等当前一句播完再更新', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/?classic=1#/stories/ST03?step=1');
  const sound = page.getByRole('button', {name: '开启声音', exact: true});
  await sound.click();
  const intro = page.waitForRequest(request => /scene-ST03-beam-intro(?:-[\w-]+)?\.mp3$/.test(new URL(request.url()).pathname));
  await page.getByRole('link', {name: '用车灯照弯道', exact: true}).click();
  await intro;
  await expect.poll(() => playing(page)).toBe(1);
  const previous = await soundId(page);
  await page.getByRole('button', {name: '照亮第1位朋友', exact: true}).click();
  await expect(page.locator('.motor-caption')).toHaveAttribute('data-story-stage', 'progress');
  expect(await soundId(page)).toBe(previous);
  await expect.poll(() => soundId(page), {timeout: 14_000}).not.toBe(previous);
  await expect.poll(() => playing(page)).toBe(1);
  await page.getByRole('button', {name: '停止朗读', exact: true}).click();
  await expect.poll(() => playing(page)).toBe(0);
});

test('旧的音色偏好能迁移到新绘本，独立的讲述人选择可以跨刷新保留', async ({page}) => {
  test.setTimeout(60_000);
  await page.goto('/#/parent');
  await page.getByRole('combobox', {name: '车名和兼容版音色'}).selectOption('male');
  await page.reload();
  await expect(page.getByRole('combobox', {name: '车名和兼容版音色'})).toHaveValue('male');

  const verifyPlayback = async (name: string | RegExp, source: RegExp) => {
    const recording = page.waitForRequest(request => source.test(new URL(request.url()).pathname));
    if (name === '听这一幕' || name === '听玩法') {
      await page.getByRole('banner').getByRole('button',{name:'开启声音'}).click();
    } else {
      await page.getByRole('button', {name, exact: typeof name === 'string'}).click();
    }
    await recording;
    await expect.poll(() => playing(page)).toBe(1);
    if (name === '听这一幕' || name === '听玩法' || name === '薇薇') {
      await page.getByRole('banner').getByRole('button',{name:'关闭声音'}).click();
    }
  };
  await page.goto('/#/stories/ST01');
  await verifyPlayback('听这一幕', /ST01-0-Uncle_fu(?:-[\w-]+)?\.mp3$/);
  await page.goto('/?classic=1#/play/H01?car=CAR01');
  await verifyPlayback('听玩法', /toy-H01-male(?:-[\w-]{8})?\.mp3$/);
  await page.goto('/#/cars/CAR181');
  await page.getByRole('banner').getByRole('button',{name:'开启声音'}).click();
  await verifyPlayback('听车身类型：小型掀背车', /type-5c0f-578b-6380-80cc-8f66-male(?:-[\w-]+)?\.mp3$/);
  await verifyPlayback('听车名', /vehicle-name-CAR181-male(?:-[\w-]+)?\.mp3$/);

  await page.getByRole('banner').getByRole('button',{name:'关闭声音'}).click();
  await page.goto('/#/parent');
  await page.getByRole('combobox', {name: '车名和兼容版音色'}).selectOption('female');
  await page.goto('/#/stories/ST01');
  await verifyPlayback('听这一幕', /ST01-0-Serena(?:-[\w-]{8})?\.mp3$/);
  await page.getByRole('banner').getByRole('button',{name:'开启声音'}).click();
  await verifyPlayback('薇薇', /preview-Vivian(?:-[\w-]+)?\.mp3$/);
  await page.reload();
  await expect(page.getByRole('button',{name:'薇薇',exact:true})).toHaveAttribute('aria-pressed','true');
  await verifyPlayback('听这一幕', /ST01-0-Vivian(?:-[\w-]+)?\.mp3$/);

  // A parent may keep the two original catalogue voices, then switch back to
  // the same narrator who is telling the story.
  await page.goto('/#/parent');
  const preference = page.getByRole('combobox', {name:'车名和兼容版音色'});
  await expect(preference).toHaveValue('female');
  await preference.selectOption('narrator');
  await page.reload();
  await expect(preference).toHaveValue('narrator');
  await page.goto('/#/cars/CAR181');
  await page.getByRole('banner').getByRole('button',{name:'开启声音'}).click();
  await verifyPlayback('听车身类型：小型掀背车', /type-5c0f-578b-6380-80cc-8f66-Vivian(?:-[\w-]+)?\.mp3$/);
  await verifyPlayback('听车名', /vehicle-name-CAR181-Vivian(?:-[\w-]+)?\.mp3$/);
});
