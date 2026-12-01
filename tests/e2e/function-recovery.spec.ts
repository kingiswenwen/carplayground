import {test,expect} from '@playwright/test';
import {localRows} from './storage-helpers';

test('玩法页面模块失败有恢复入口，重新打开保留原玩法 @smoke',async({page})=>{
 await page.goto('/#/explore');await page.getByRole('link',{name:'停车广场',exact:true}).click();await expect(page.getByRole('link',{name:'两辆车都要回家',exact:true})).toBeVisible();
 let blocked=true;
 await page.route('**/*',route=>blocked&&route.request().resourceType()==='script'&&/TownWorkshop[.-]/.test(route.request().url())?route.abort():route.continue());
 await page.getByRole('link',{name:'两辆车都要回家',exact:true}).click();
 await expect(page.getByRole('button',{name:'重新打开当前页面'})).toBeVisible();
 await page.screenshot({path:test.info().outputPath('e2e-evidence/module-recovery.png')});
 blocked=false;await page.getByRole('button',{name:'重新打开当前页面'}).click();
 await expect(page.locator('.town-workshop')).toHaveAttribute('data-mission','M01');
});

test('家长可调整拖车容错，刷新后保留设置 @smoke', async ({page}) => {
  await page.goto('/#/parent');
  const precision = page.getByRole('combobox', {name: '操作难度'});
  await expect(precision).toHaveValue('gentle');
  await precision.selectOption('explore');
  await expect.poll(async () => (await localRows(page, 'settings'))[0]?.difficulty).toBe('explore');
  await page.reload();
  await expect(precision).toHaveValue('explore');
  await expect(page.getByRole('checkbox', {name: /声音引导/})).toBeVisible();
});
