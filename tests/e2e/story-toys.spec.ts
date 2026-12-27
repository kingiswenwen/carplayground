import sharp from 'sharp';
import {expect, test, type CDPSession, type Locator, type Page} from '@playwright/test';
import {getStoryBook} from '../../src/domain/story-books';

test.use({viewport: {width: 320, height: 720}, hasTouch: true, reducedMotion: 'reduce'});

function setup(page: Page) {
  const board = page.locator('.motor-stage');
  const room = page.locator('.motor-room');
  const action = (name: string) => board.getByRole('button', {name, exact: true});
  const finish = page.getByRole('link', {name: '继续故事', exact: true});
  async function start(bookId: string, choiceId: string) {
    const book = getStoryBook(bookId)!;
    const choice = book.choices.find(item => item.id === choiceId)!;
    await page.goto(`/?classic=1#/stories/${bookId}?step=1&origin=studio`);
    await page.getByRole('link', {name: choice.label, exact: true}).tap();
    await expect(board).toBeInViewport({ratio: .98});
    await page.addStyleTag({content: '.motor-room-head h1,.motor-kicker,.motor-caption strong{color:transparent!important}'});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    return choice.ending;
  }
  async function checkEnding(ending: string) {
    await expect(room).toHaveAttribute('data-complete', 'true');
    await finish.tap();
    await expect(page.locator('.storybook-narrative')).toHaveText(ending);
    await page.reload();
    await expect(page.locator('.storybook-narrative')).toHaveText(ending);
  }
  return {board, room, action, finish, start, checkEnding};
}

async function screenPoint(svg: Locator, x: number, y: number) {
  return svg.evaluate((el, [px, py]) => {
    const point = new DOMPoint(px, py).matrixTransform((el as SVGGraphicsElement).getScreenCTM()!);
    return {x: point.x, y: point.y};
  }, [x, y]);
}

async function drag(touch: CDPSession, board: Locator, thing: Locator, x: number, y: number,
  options: {dx?: number; dy?: number; cancel?: boolean; halfway?: () => Promise<void>} = {}) {
  const from = await screenPoint(thing, options.dx ?? 0, options.dy ?? 0);
  const to = await screenPoint(board, x, y);
  await touch.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [from]});
  for (let step = 1; step <= 8; step++) {
    await touch.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{
      x: from.x + (to.x - from.x) * step / 8, y: from.y + (to.y - from.y) * step / 8,
    }]});
    if (step === 4) await options.halfway?.();
  }
  await touch.send('Input.dispatchTouchEvent', {type: options.cancel ? 'touchCancel' : 'touchEnd', touchPoints: []});
}

test('花洒先湿润一角，海绵在原地起泡，另一角的泥会留下', async ({page, context, browserName}) => {
  test.skip(browserName !== 'chromium', 'Uses touch dispatch');
  const {board, action, start, checkEnding, room} = setup(page);
  const ending = await start('ST07', 'wash');
  const fingers = await context.newCDPSession(page);
  const patch = (state: string) => board.locator(`[data-wash-patch="${state}"]`);
  await drag(fingers, board, action('拿花洒冲泡泡'), 423, 221);
  await expect(patch('wet').first()).toBeVisible();
  expect(await patch('mud').count()).toBeGreaterThan(0);
  await expect(patch('clean')).toHaveCount(0);
  await drag(fingers, board, action('拿海绵擦泥巴'), 205, 220);
  await expect(patch('foam').first()).toBeVisible();
  await page.reload();
  await expect(patch('foam').first()).toBeVisible();
  while (await patch('mud').count() + await patch('wet').count() > 0) await action('拿海绵擦泥巴').tap();
  while (await patch('foam').count() > 0) await action('拿花洒冲泡泡').tap();
  await expect(room).toHaveAttribute('data-complete', 'true');
  await expect(action('再玩一次泥巴')).toBeVisible();
  await checkEnding(ending);
});

test('暗弯会挡住没开灯的小车，可以先推车再接小兔', async ({page, context, browserName}) => {
  test.skip(browserName !== 'chromium', 'Uses touch dispatch');
  const {board, room, action, start, checkEnding} = setup(page);
  const ending = await start('ST07', 'ride');
  const fingers = await context.newCDPSession(page);
  const car = action('推着小车去剧场');
  await drag(fingers, board, car, 420, 260);
  await expect(car).toHaveAttribute('transform', 'translate(306 246)');
  await expect(room).toHaveAttribute('data-complete', 'false');
  await drag(fingers, board, action('抱小兔上车'), 272, 206);
  await action('点亮小车的车灯').tap();
  await drag(fingers, board, car, 470, 261);
  await action('抱小兔下车').tap();
  await expect(room).toHaveAttribute('data-complete', 'true');
  await car.tap();
  await expect(car).toHaveAttribute('transform', 'translate(170 246)');
  await checkEnding(ending);
});

test('轮胎可以反着装，两只圆槽的轮毂会留在车上', async ({page, context, browserName}) => {
  test.skip(browserName !== 'chromium', 'Uses touch dispatch');
  const {board, room, action, start, checkEnding} = setup(page);
  const ending = await start('ST08', 'repair');
  const fingers = await context.newCDPSession(page);
  const car = action('推工坊小车试试轮子');
  await drag(fingers, board, car, 490, 193);
  await expect(car).toHaveAttribute('transform', 'translate(354 192)');
  await drag(fingers, board, action('装上第2个轮胎'), 280, 230, {cancel: true});
  await expect(board.locator('[data-fitted]')).toHaveCount(0);
  await drag(fingers, board, action('装上第2个轮胎'), 285, 235);
  await expect(board.locator('[data-wheel-slot="0"]')).toHaveAttribute('data-fitted', '1');
  await expect(room).toHaveAttribute('data-complete', 'false');
  await action('装上第1个轮胎').tap();
  await drag(fingers, board, car, 532, 192);
  await expect(board.locator('[data-wheel-slot="1"]')).toHaveAttribute('data-fitted', '0');
  await checkEnding(ending);
});

test('换路面会改变落点，两次相同的尝试也能继续玩', async ({page}) => {
  const {board, room, action, start, checkEnding} = setup(page);
  const ending = await start('ST08', 'compare');
  const car = action('拉小车，松手起跳');
  const flags = board.locator('[data-landing]');
  await car.tap();
  await expect(flags).toHaveCount(1);
  await car.tap();
  await expect(flags).toHaveCount(2);
  await expect(room).toHaveAttribute('data-complete', 'false');
  const first = await flags.first().getAttribute('data-landing');
  await action('换成软沙路面').tap();
  await car.tap();
  await expect(room).toHaveAttribute('data-complete', 'true');
  expect(await flags.last().getAttribute('data-landing')).not.toBe(first);
  await checkEnding(ending);
});

test('小鸭半途停下会保留位置，等它们过完才能推车过去', async ({page, context, browserName}) => {
  test.skip(browserName !== 'chromium', 'Uses touch dispatch');
  const {board, room, action, start, checkEnding} = setup(page);
  const ending = await start('ST09', 'crossing');
  const fingers = await context.newCDPSession(page);
  const car = action('推小车过路口');
  const ducks = action('带鸭宝宝过斑马线');
  await drag(fingers, board, car, 524, 275, {halfway: async () => {
    await expect(car).toHaveAttribute('transform', 'translate(185 275)');
  }});
  await drag(fingers, board, ducks, 350, 279);
  const paused = await ducks.getAttribute('transform');
  expect(paused).not.toBe('translate(350 327)');
  await page.reload();
  await expect(ducks).toHaveAttribute('transform', paused!);
  await expect(room).toHaveAttribute('data-complete', 'false');
  await drag(fingers, board, ducks, 350, 196);
  await drag(fingers, board, car, 544, 276);
  await expect(room).toHaveAttribute('data-complete', 'true');
  await drag(fingers, board, car, 333, 275);
  await expect(car).not.toHaveAttribute('transform', 'translate(535 275)');
  await checkEnding(ending);
});

test('两块花圃彼此独立，先浇水或先播种都会长出芽', async ({page, context, browserName}) => {
  test.skip(browserName !== 'chromium', 'Uses touch dispatch');
  const {board, room, action, start, checkEnding} = setup(page);
  const ending = await start('ST09', 'backpack');
  const fingers = await context.newCDPSession(page);
  const car = action('推小车去花圃');
  const bag = action('拿起种子背包');
  const seed = action('拿种子放进花圃');
  const water = action('拿水壶浇花圃');
  const bed = (i: number) => board.locator(`[data-garden-bed="${i}"]`);
  await drag(fingers, board, car, 263, 237);
  await drag(fingers, board, bag, 210, 186);
  await drag(fingers, board, car, 525, 237, {dx: 45, dy: 10});
  await drag(fingers, board, action('拿下车上的种子背包'), 530, 350);
  await drag(fingers, board, seed, 541, 136, {cancel: true});
  await expect(bed(1)).toHaveAttribute('data-seeded', 'false');
  await drag(fingers, board, seed, 541, 136);
  await expect(bed(1)).toHaveAttribute('data-seeded', 'true');
  await expect(bed(1)).toHaveAttribute('data-sprouted', 'false');
  await expect(bed(0)).toHaveAttribute('data-seeded', 'false');
  await action('长花圃').tap();
  await water.tap();
  await expect(bed(1)).toHaveAttribute('data-sprouted', 'true');
  await expect(bed(0)).toHaveAttribute('data-wet', 'false');
  await expect(room).toHaveAttribute('data-complete', 'true');
  await drag(fingers, board, water, 408, 128);
  await expect(bed(0)).toHaveAttribute('data-wet', 'true');
  await expect(bed(0)).toHaveAttribute('data-sprouted', 'false');
  await drag(fingers, board, seed, 419, 116);
  await expect(bed(0)).toHaveAttribute('data-sprouted', 'true');
  await checkEnding(ending);
});

for (const voice of ['female', 'male'] as const) {
  test(`六个玩具都使用家长选择的${voice === 'female' ? '女声' : '男声'}`, async ({page}) => {
    test.setTimeout(60_000);
    await page.goto('/#/parent');
    const preference = page.getByRole('combobox', {name: '车名和兼容版音色'});
    await preference.selectOption(voice);
    await page.reload();
    await expect(preference).toHaveValue(voice);
    for (const id of ['ST07', 'ST08', 'ST09']) {
      const book = getStoryBook(id)!;
      for (const choice of book.choices) {
        await page.goto(`/?classic=1#/stories/${id}?step=1&origin=studio`);
        await page.getByRole('link', {name: choice.label, exact: true}).tap();
        const suffix = voice === 'male' ? '-male' : '';
        const pattern = new RegExp(`/scene-${id}-${choice.id}-intro${suffix}(?:-[\\w-]{8})?\\.mp3$`);
        const response = page.waitForResponse(result => pattern.test(new URL(result.url()).pathname));
        await page.getByRole('banner').getByRole('button',{name:'开启声音'}).tap();
        expect((await response).ok()).toBe(true);
        await page.getByRole('button', {name: '停止朗读', exact: true}).tap();
        await expect(page.getByRole('button', {name: '听这一段', exact: true})).toBeVisible();
        await page.getByRole('banner').getByRole('button',{name:'关闭声音'}).tap();
      }
    }
  });
}

// 2026-W51. Follow the shelf links, then use the scene without its text or audio.
const newRoutes = [
  ['ST10', 'chimes', ['铺上叶子木板', '铺上星星木板', '铺上太阳木板'], '推车过桥'],
  ['ST10', 'lantern', ['照亮第3位朋友', '照亮第1位朋友'], '照亮第2位朋友'],
  ['ST11', 'winch', ['把拖钩送给伙伴'], '拉出泥坑'],
  ['ST11', 'ink', ['开过蓝颜料'], '开过红颜料'],
  ['ST12', 'sheds', ['叶子车棚', '送叶子车回家', '星星车棚'], '送星星车回家'],
  ['ST12', 'guests', ['让皮球上车', '推着小车去野餐'], '让伙伴下车或卸货'],
] as const;

for (const [bookId, id, first, last] of newRoutes) {
  test(`${bookId} ${id} 从书架进入，撤回后跳读，接着玩再回到结尾`, async ({page}) => {
    const book = getStoryBook(bookId)!;
    const choice = book.choices.find(option => option.id === id)!;
    const {board, action, finish, checkEnding} = setup(page);
    await page.goto('/?classic=1#/explore/studio');
    await page.locator(`a[href^="#/stories/${bookId}?"]`).tap();
    await page.getByRole('button', {name: '下一幕'}).tap();
    await page.getByRole('link', {name: choice.label, exact: true}).tap();
    await expect(page.locator(`[data-story-toy="${id}"]`)).toBeVisible();
    expect(page.url()).toContain(`#/play/${choice.activity}?`);
    await page.addStyleTag({content: '.motor-room-head h1,.motor-kicker,.motor-caption strong{visibility:hidden}'});
    await expect(board).toBeInViewport({ratio: .98});
    await expect(finish).toHaveCount(0);
    for (const label of first) await action(label).tap();
    await expect(page.locator('.motor-caption')).toHaveAttribute('data-story-stage', 'progress');
    await action(last).tap();
    await expect(finish).toBeVisible();
    await page.getByRole('button', {name: '撤回上一步'}).tap();
    await expect(finish).toHaveCount(0);
    await page.getByRole('link', {name: '回到故事', exact: true}).tap();
    await page.getByRole('button', {name: '先看结尾'}).tap();
    await expect(page.locator('.storybook-narrative')).toHaveText(book.frames[3].text);
    await page.getByRole('button', {name: '上一幕', exact: true}).tap();
    await page.getByRole('link', {name: /一起玩/}).tap();
    await expect(board).toBeVisible();
    await page.reload();
    await expect(page.locator('.motor-caption')).toHaveAttribute('data-story-stage', 'progress');
    if (id === 'sheds') await action('星星车棚').tap();
    await action(last).tap();
    await checkEnding(choice.ending);
  });
}

test('蓝颜料能先蘸，取消一笔会还原轮印，拐弯再穿过红色才能写完', async ({page, context, browserName}) => {
  test.skip(browserName !== 'chromium', 'Uses touch dispatch');
  const {board, start, finish, checkEnding} = setup(page);
  const ending = await start('ST11', 'ink');
  const fingers = await context.newCDPSession(page);
  const drive = (x: number, y: number, toX: number, toY: number, cancel = false) =>
    drag(fingers, board, board, toX, toY, {dx: x, dy: y, cancel});
  // A vertical SVG stroke can have a zero-width bounding box. Sample the printed
  // color on the paper between the car and each puddle, away from both.
  async function inkPixels(x: number, red: boolean) {
    const frame = sharp(await board.screenshot()).removeAlpha();
    const {width, height} = await frame.metadata();
    const data = await frame.extract({
      left: Math.round(x * width / 640), top: Math.round(194 * height / 420),
      width: Math.round(57 * width / 640), height: Math.round(37 * height / 420),
    }).raw().toBuffer();
    let pixels = 0;
    for (let i = 0; i < data.length; i += 3) {
      if ((red ? data[i] - data[i + 2] : data[i + 2] - data[i]) > 70) pixels++;
    }
    return pixels;
  }
  await drive(100, 254, 475, 281, true);
  await expect(board.locator('[data-ink]')).toHaveCount(0);
  await drive(100, 254, 473, 280);
  await drive(473, 280, 476, 134);
  expect(await inkPixels(448, false)).toBeGreaterThan(8);
  await expect(board.locator('[data-ink="0"]')).toHaveCount(0);
  await expect(finish).toHaveCount(0);
  await drive(476, 134, 211, 134);
  await expect(finish).toHaveCount(0);
  await drive(211, 134, 211, 318);
  expect(await inkPixels(182, true)).toBeGreaterThan(8);
  await checkEnding(ending);
});
