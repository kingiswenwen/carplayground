import {expect, test} from '@playwright/test';

test.use({reducedMotion: 'reduce', viewport: {width: 390, height: 844}});

test('立体小镇保留泥迹、点选和键盘操作，丢失图形上下文仍能冲水', async ({page}) => {
  await page.goto('/#/explore?classic=1');
  const scene = page.locator('.mat-board'),
    field = scene.locator('.mat-field');
  const car = field.getByRole('button', {name: '推小车自由兜风'});
  await expect(scene).toHaveAttribute('data-scene', 'ready', {timeout: 45000});
  await expect(scene.locator('canvas')).toHaveAttribute('data-car', 'CAR01');
  await field.getByRole('button', {name: '开进泥坑'}).press('Enter');
  await expect(field).toHaveAttribute('data-muddy', 'true');
  await page.getByRole('button', {name: '看平面'}).click();
  await expect(scene.locator('canvas')).toHaveCount(0);
  await expect(car).toHaveAttribute('transform', 'translate(167 333)');
  await page.getByRole('button', {name: '看立体'}).click();
  await expect(scene).toHaveAttribute('data-scene', 'ready', {timeout: 45000});
  await expect(field).toHaveAttribute('data-muddy', 'true');
  await scene.locator('canvas').dispatchEvent('webglcontextlost');
  await expect(scene).toHaveAttribute('data-scene', 'failed');
  await field.getByRole('button', {name: '开去冲水'}).click();
  await expect(field).toHaveAttribute('data-muddy', 'false');
  await page.getByRole('button', {name: '重试立体'}).click();
  await expect(scene).toHaveAttribute('data-scene', 'ready', {timeout: 45000});
  await expect(car).toHaveAttribute('transform', 'translate(124 180)');
  await field.getByRole('button', {name: '开去转风车'}).press('Space');
  await expect(field).toHaveAttribute('data-zone', 'mill');
});
