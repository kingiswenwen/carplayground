import {test, expect, type Page} from '@playwright/test';
import {storyBooks} from '../../src/domain/story-books';
test.use({hasTouch:true,viewport:{width:402,height:874}});
const sound = (page:Page) => page.locator('.port-preferences button[data-short^="声音"]');
const volume = (page:Page) => page.getByRole('slider',{name:'音量',exact:true});
test('静音选薇薇和35%音量后刷新，进绘本、看车不重开声音',async({page})=>{
  await page.goto('/#/parent');
  await expect(volume(page)).toBeVisible();
  await sound(page).tap();
  await expect(sound(page)).toHaveAttribute('aria-pressed','true');
  await sound(page).tap();
  await page.getByRole('button',{name:'薇薇',exact:true}).tap();
  await volume(page).fill('35');
  await page.reload();
  await expect(volume(page)).toHaveValue('35');
  for (const key of ['stories','stories/ST01?step=0','cars','parent']) {
    await page.goto('/#/'+key);
    await expect(sound(page)).toBeEnabled();
    await expect(sound(page)).toHaveAttribute('aria-pressed','false');
  }
  await expect(page.getByRole('button',{name:'薇薇',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(volume(page)).toHaveValue('35');
});
test('另一标签页修改音量不应恢复其过期的开声设置',async({page,context})=>{
  await page.goto('/#/parent');
  await expect(sound(page)).toBeEnabled();
  await sound(page).tap();
  await expect(sound(page)).toHaveAttribute('aria-pressed','true');
  const other=await context.newPage();
  await other.goto('/#/parent');
  await expect(sound(other)).toHaveAttribute('aria-pressed','true');
  await sound(page).tap();
  await page.getByRole('button',{name:'薇薇',exact:true}).tap();
  await expect(sound(page)).toHaveAttribute('aria-pressed','false');
  await volume(other).fill('35');
  await other.reload();
  await expect(volume(other)).toHaveValue('35');
  await expect(sound(other)).toHaveAttribute('aria-pressed','false');
  await expect(volume(page)).toHaveValue('35');
  await expect(other.getByRole('button',{name:'薇薇',exact:true})).toHaveAttribute('aria-pressed','true');
});

test('两种书架都标明完整书名，书名牌也能打开绘本',async({page})=>{
  test.setTimeout(90000);
  await page.goto('/#/stories');
  await expect(page.locator('.library-volume strong')).toHaveText(storyBooks.map(b=>b.title));
  await page.goto('/#/explore/atlas?car=pickup&area=shelf');
  const labels=page.locator('.shelf-book .entry-label');
  await expect(labels).toHaveText(storyBooks.map(b=>b.title),{timeout:60000});
  for(const viewport of [{width:320,height:568},{width:402,height:874},{width:844,height:390},{width:768,height:1024},{width:1440,height:900}]){
    await page.setViewportSize(viewport);
    await expect.poll(()=>labels.evaluateAll(items=>items.filter(el=>{
      const box=el.getBoundingClientRect();
      return el.scrollWidth>el.clientWidth+1 || document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)!==el;
    }).map(el=>el.textContent))).toEqual([]);
  }
  await labels.first().tap();
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','0');
});
test('地图、书架和家长区都可直达插花，完成和再玩独立于绘本进度',async({page})=>{
  test.setTimeout(120000);
  for(const path of ['explore/atlas','explore/atlas?area=picnic','explore/atlas?area=studio','explore/atlas?area=shelf','stories','parent']){
    await page.goto('/#/'+path);
    await page.getByRole('link',{name:/^插花/}).tap({timeout:60000});
    for(const name of ['向日葵','小雏菊','粉色花'])await page.getByRole('button',{name,exact:true}).tap();
    await expect(page.locator('.flower-work [role=status]')).toContainText('插花完成');
    await page.getByRole('button',{name:'重新插花'}).tap();
    await expect(page.locator('.flower-work [role=status]')).toContainText('0 / 3');
    await page.locator('.flower-room nav a').first().tap();
    await expect.poll(()=>page.evaluate(()=>location.hash)).toBe('#/'+path);
  }
});

test('单标签静音换讲述人，开声并刷新后仍用暖暖讲玩法', async ({page}) => {
  const clips: string[] = [];
  page.on('request', req => {
    if (req.url().includes('.mp3')) clips.push(req.url());
  });
  await page.goto('/#/stories');
  const picker = page.getByRole('group', {name: '选择并试听讲述人'});
  const warm = picker.getByRole('button', {name: '暖暖', exact: true});
  await picker.getByRole('button', {name: '薇薇', exact: true}).tap();
  await warm.tap();
  await expect(warm).toHaveAttribute('aria-pressed', 'true');
  expect(clips).toEqual([]);
  await picker.getByRole('button', {name: '开启声音'}).tap();
  await expect(warm).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(warm).toHaveAttribute('aria-pressed', 'true');
  await expect(sound(page)).toHaveAttribute('aria-pressed', 'true');
  // A second tap on the narrator could mask a stale playback voice.
  await page.getByRole('button', {name: '听一听怎么玩'}).tap();
  await expect.poll(() => clips.some(url => url.includes('library-Serena'))).toBe(true);
  expect(clips.every(url => !/library-(Vivian|Uncle_fu)/.test(url))).toBe(true);
});
