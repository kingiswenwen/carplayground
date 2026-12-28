import {expect, type Page} from '@playwright/test';
import sharp from 'sharp';

// Inputs go through the live projected controls. Scene telemetry is read-only.
export const action = (page: Page, id: string) =>
  page.locator(`.valley-access [data-action="${id}"]:not([hidden])`);
export async function press(page: Page, ...ids: string[]) {
  for (const id of ids) await action(page, id).press('Enter');
}
export async function pointAt(page: Page, id: string) {
  const control = action(page, id);
  await expect(control).toBeInViewport({timeout: 15000});
  const box = (await control.boundingBox())!;
  return {x: box.x + box.width / 2, y: box.y + box.height / 2};
}
export async function tap(page: Page, id: string) {
  const {x, y} = await pointAt(page, id);
  await page.mouse.click(x, y);
}
export async function scene(page: Page, id: string) {
  const canvas = page.locator(
    `.valley[data-ready=true] canvas.valley-play[data-place="${id}"][data-ready=true]`,
  );
  await expect(canvas).toBeVisible({timeout: 60000});
  await expect(canvas).toBeInViewport({ratio: 0.98});
  const rendered = await canvas.evaluate((el) => {
    const gl = (el as HTMLCanvasElement).getContext('webgl2');
    return !!gl && !gl.isContextLost() && gl.drawingBufferWidth > 0 && gl.drawingBufferHeight > 0;
  });
  expect(rendered).toBe(true);
  // A reduced-motion scene can remain idle before its 30-frame metrics update.
  // Check actual composited pixels, not the optional performance counters.
  const rgb = await sharp(await canvas.screenshot())
    .resize(48, 36)
    .removeAlpha()
    .raw()
    .toBuffer();
  const colors = new Set<number>();
  for (let i = 0; i < rgb.length; i += 3)
    colors.add((rgb[i] >> 4) * 256 + (rgb[i + 1] >> 4) * 16 + (rgb[i + 2] >> 4));
  expect(colors.size).toBeGreaterThan(24);
  await expect(page.locator('canvas')).toHaveCount(1);
  return canvas;
}
export async function state(page: Page, expected: Record<string, unknown>) {
  const canvas = page.locator('canvas.valley-play');
  await expect
    .poll(async () => JSON.parse((await canvas.getAttribute('data-scene-state')) || '{}'), {
      timeout: 75000,
      intervals: [80, 150, 250, 400],
    })
    .toMatchObject(expected);
}
export async function completed(page: Page, done = true) {
  await expect(page.locator('.valley')).toHaveAttribute('data-complete', String(done), {timeout: 75000});
}
export async function pause(page: Page, label: string) {
  await page.getByRole('button', {name: '暂停', exact: true}).click();
  await page.getByRole('dialog').getByLabel(label, {exact: true}).click();
}

export async function bridgeJourney(page: Page) {
  await page.goto('/#/explore/creek?car=pickup');
  await scene(page, 'creek');
  await completed(page, false);
  await tap(page, 'wheel');
  await state(page, {passes: 1, passing: false});
  await press(page, 'wheel');
  await state(page, {angle: 0});
  await tap(page, 'car');
  await completed(page);
  await press(page, 'bear');
  await state(page, {aboard: true});
  await press(page, 'car');
  await state(page, {returned: true});
  await pause(page, '重新玩');
  await scene(page, 'creek');
  await completed(page, false);
  await state(page, {returned: false, aboard: false, passes: 0, angle: 0});
  await expect(action(page, 'bear')).toBeInViewport();
}

export async function washJourney(page: Page) {
  // One complete pass cleans three of the twelve independent body contacts.
  // Wait for the tool to come back from the car before the next pointer press.
  for (const tool of ['sponge', 'shower']) {
    const home = await pointAt(page, tool);
    for (let i = 1; i <= 4; i++) {
      await tap(page, tool);
      await state(page, tool === 'sponge' ? {foam: 3 * i, clean: 0} : {clean: 3 * i, foam: 12 - 3 * i});
      await expect
        .poll(async () => Math.abs((await pointAt(page, tool)).x - home.x), {timeout: 20000})
        .toBeLessThan(9);
    }
  }
  await completed(page, false);
  await page.getByRole('button',{name:'毛巾擦干',exact:true}).click();
  await state(page, {dry:true});
  await completed(page);
}

export async function parkPair(page: Page) {
  await tap(page, 'vehicle0');
  await tap(page, 'bay0');
  await state(page, {parked: [true, false]});
  await tap(page, 'bay1');
  await tap(page, 'vehicle1');
  await state(page, {parked: [true, true]});
  await completed(page);
}
