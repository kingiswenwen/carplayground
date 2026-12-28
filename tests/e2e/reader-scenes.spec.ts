import {test,expect} from '@playwright/test';
import {storyBooks} from '../../src/domain/story-books';
import {readerMission,readerTitles} from '../../src/domain/reader';

test.use({hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'});
test('逐本核对四幕、默认任务和未玩时的结尾',async({page})=>{
 test.setTimeout(120000);
 for(const b of storyBooks){
  const mission=readerMission(b);
  const titles=readerTitles(b,mission);
  await page.goto('/#/stories/'+b.id+'?step=0');
  for(let i=0;i<4;i++){
   await expect(page.locator('.picture-story')).toHaveAttribute('data-frame',String(i));
   await expect(page.locator('.chapter-progress span')).toHaveText(titles[i]);
   await expect(page.locator('.story-dot[aria-current=step]')).toHaveAttribute('aria-label','第 '+(i+1)+' 幕：'+titles[i]);
   await expect(page.locator('.storybook-page h2')).toHaveText(titles[i]);
   if(i===2)await expect(page.locator('.story-activity-link')).toHaveAttribute('href',new RegExp('/play/'+mission.activity+'\\?.*choice='+mission.id));
   if(i<3)await page.locator('.story-turn-button').tap();
  }
  await expect(page.locator('.extend-trip')).toHaveCount(0);
  await expect(page.locator('.storybook-narrative')).not.toContainText('你想让故事怎么结束');
 }
});

test('种子故事从花圃走到插花，过街只在选择该支线时出现',async({page})=>{
 await page.goto('/#/stories/ST09?step=2');
 await expect(page.locator('.storybook-page h2')).toHaveText('推车到花圃');
 await expect(page.locator('.story-activity-link')).toHaveAttribute('href',/C02.*choice=backpack/);
 await expect(page.locator('.storybook-narrative')).not.toContainText('Stop');
 await page.getByRole('button',{name:'看故事结局',exact:true}).tap();
 await expect(page.locator('.storybook-narrative')).toContainText('长出了一朵花');
 await page.getByRole('button',{name:'一起插花'}).tap();
 for(const name of ['粉色花','小雏菊','向日葵'])await page.getByRole('button',{name,exact:true}).tap();
 await expect(page.getByRole('img',{name:'花瓶里有3朵花'})).toBeVisible();
 await page.getByRole('button',{name:'重新插花'}).tap();
 await expect(page.getByRole('img',{name:'花瓶里有0朵花'})).toBeVisible();
 await page.goto('/#/stories/ST09?step=2&choice=crossing');
 await expect(page.locator('.storybook-page h2')).toHaveText('把路让给小鸭');
 await expect(page.locator('.story-activity-link')).toHaveAttribute('href',/E03.*choice=crossing/);
});

test('选择暖暖和调整音量不自动解除静音，刷新和进入小镇保持音量',async({page})=>{
 const requests:string[]=[];
 page.on('request',r=>{if(r.url().includes('.mp3'))requests.push(r.url())});
 await page.goto('/#/parent');
 const slider=page.getByRole('slider',{name:'音量',exact:true});
 await slider.fill('35');
 for(const name of ['薇薇','暖暖'])await page.getByRole('button',{name,exact:true}).tap();
 await page.reload();
 await expect(slider).toHaveValue('35');
 await expect(page.getByRole('checkbox',{name:/声音引导/})).not.toBeChecked();
 await expect(page.getByRole('button',{name:'暖暖'})).toHaveAttribute('aria-pressed','true');
 expect(requests).toEqual([]);
 await page.goto('/#/explore');
 await page.getByRole('button',{name:'声音与设置'}).tap({timeout:60000});
 await expect(slider).toHaveValue('35');
 await page.getByRole('dialog').getByRole('button',{name:'开启声音',exact:true}).tap();
 await page.getByRole('button',{name:'暖暖',exact:true}).tap();
 await expect.poll(()=>requests.some(src=>src.includes('preview-Serena'))).toBe(true);
 await expect.poll(()=>page.evaluate(()=>Reflect.get(window,'Howler')?.volume())).toBeCloseTo(.35);
});
