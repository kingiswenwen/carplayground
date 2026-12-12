import {expect, type Page} from '@playwright/test';
import {tickets, type ToyId} from '../../src/game/playroom/shelf';

export const toyButton = (page: Page, name: string) => page.getByRole('button', {name, exact:true});
export async function finishToy(page: Page, id: ToyId) {
  const room = page.locator('.motor-room');
  await expect(room).toHaveAttribute('data-toy', id);
  const tap = async (...names: string[]) => {
    for (const name of names) await toyButton(page, name).click();
  };
  switch(tickets[id].station) {
    case 'wash':
      for (const [state, tool] of [['mud','拿海绵擦泥巴'],['foam','拿花洒冲泡泡']]) {
        const spots = room.locator('[data-wash-patch="'+state+'"]');
        for (let n = await spots.count(); n > 0; n = await spots.count()) {
          await tap(tool);
          expect(await spots.count()).toBeLessThan(n);
        }
      }
      break;
    case 'bridge':
      if (id==='T03') await tap('转动第1块路','转动第2块路','转动第3块路');
      else await tap('铺上星星木板','铺上叶子木板','铺上太阳木板');
      await tap('推车过桥');
      break;
    case 'garage':
      if (id==='M02') await tap('印出第1个车位','印出第2个车位','印出第3个车位');
      else await tap('星星车棚','送星星车回家','送叶子车回家','叶子车棚');
      break;
    case 'picnic': {
      const loads:Record<string,string[]>={E02:['兔兔'],C02:['蛋糕'],C03:['恐龙玩偶'],H01:['苹果','野餐包'],L01:['兔兔','水壶'],S03:['彩纸']};
      if (id==='S03') await tap('撑起雨伞');
      for (const item of loads[id]) await tap('让'+item+'上车');
      await tap(id==='S03'?'推车去画室':'推着小车去野餐','让伙伴下车或卸货');
      break;
    }
    case 'ramp':
      await tap('拉小车，松手起跳');
      await expect(toyButton(page,'拉小车，松手起跳')).toBeVisible();
      await tap(id==='P01'?'换成光滑路面':'换成软沙路面','拉小车，松手起跳');
      break;
    case 'light':
      await tap('照亮第1位朋友','照亮第2位朋友','照亮第3位朋友');
      break;
    case 'studio':
      await tap(id==='A02'?'推车画轮印':'在纸上印图案','拍照存进车库');
      await expect(page.getByRole('link',{name:/已存到车库/})).toBeVisible();
      break;
    case 'tow':
      await tap('把拖钩送给伙伴','拉出泥坑');
      break;
    case 'wheels':
      await tap('装上第2个轮胎','装上第1个轮胎','让小车试跑');
      break;
    case 'crossing':
      if (id==='M04') {
        for(let n=1;n<=3;n++){
          await tap('放行小车');
          await expect(room.locator('[aria-label="经过了'+n+'辆彩车"]')).toBeAttached();
        }
      } else await tap('带鸭宝宝过斑马线','放行小车');
  }
  await expect(room).toHaveAttribute('data-complete','true');
}
