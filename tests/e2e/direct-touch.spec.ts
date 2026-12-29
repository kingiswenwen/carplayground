import {childCarName} from '../../src/domain/showroom-labels';
import {test,expect} from '@playwright/test';
import {vehicleModels} from '../../src/domain/vehicle-models';
import {content} from '../../src/domain/content';
const modelIds=new Set(vehicleModels.map(m=>m.id));

test('立体车库支持品牌筛选、连续滚动与对应模型默认打开 @smoke',async({page})=>{
 // This journey opens the showroom and two detail viewers, including GLB loads.
 test.setTimeout(90000);
 await page.goto('/#/cars');await expect(page.locator('.car-gallery-card')).toHaveCount(modelIds.size);await expect(page.locator('.garage-count')).toContainText(String(modelIds.size));
 const cards=page.locator('.car-gallery-card');
 await expect(cards.first()).toContainText('日产');
 await cards.last().scrollIntoViewIfNeeded();
 await expect(cards.last()).toBeInViewport();
 await expect(page.locator('.garage-pager')).toHaveCount(0);
 const porsches=content.cars.filter(car=>car.brand==='Porsche'&&modelIds.has(car.id));
 await page.getByRole('combobox',{name:'按汽车品牌筛选'}).click();await page.getByRole('option',{name:'保时捷',exact:true}).click();
 await expect(page.locator('.car-gallery-card')).toHaveCount(porsches.length);
 await expect(page.locator('.car-gallery-card .garage-car-name')).toHaveText(porsches.map(childCarName));
 await page.goto('/#/cars/CAR21');await expect(page.locator('.vehicle-webgl[data-ready=true]')).toHaveAttribute('data-car','CAR21',{timeout:45000});
 await page.goto('/#/cars/CAR03');await expect(page.locator('.vehicle-webgl[data-ready=true]')).toHaveAttribute('data-car','CAR03',{timeout:45000});
 await expect(page.getByRole('region',{name:'车型详情'})).toContainText('尾翼');
});
