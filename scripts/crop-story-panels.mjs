import sharp from 'sharp';
import path from 'node:path';

const [sheet, ...names] = process.argv.slice(2);
if (names.length !== 6 || new Set(names).size !== 6 || names.some(name => !/^[a-z][a-z0-9-]{0,47}$/.test(name))) {
  throw Error('用法：node scripts/crop-story-panels.mjs 分镜原稿.png 左上 右上 左中 右中 左下 右下');
}
const image = sharp(sheet);
const {width, height} = await image.metadata();
if (!width || !height || Math.abs(width / 2 - height / 3) > width * 0.035 || width / 2 < 368) {
  throw Error('分镜原稿须为两列三行，每格近似正方形且至少 368 像素');
}
const inset = 4;
await Promise.all(names.map((name, i) => {
  const column = i % 2;
  const row = Math.floor(i / 2);
  const x = Math.round(width * column / 2);
  const y = Math.round(height * row / 3);
  return image.clone().extract({
    left: x + inset,
    top: y + inset,
    width: Math.round(width * (column + 1) / 2) - x - 2 * inset,
    height: Math.round(height * (row + 1) / 3) - y - 2 * inset,
  }).webp({quality: 86, effort: 5}).toFile(path.resolve('src/assets/story-books', name + '.webp'));
}));
