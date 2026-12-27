import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import {lines} from '../src/domain/discovery';
import {narrators} from '../src/domain/narrators';
import {storyBooks} from '../src/domain/story-books';
import {invitation, stops, roads} from '../src/domain/expeditions';
import {pictureClues} from '../src/domain/picture-clues';
import {vehicleTypeLine} from '../src/domain/voice-lines';
import catalogue from '../content/r3.json';
import profiles from '../content/vehicle-profiles.json';
import carLines from '../content/vehicle-talk.json';

type Directory = Record<string, string>;
type Index = {text: Directory; audio: Directory; art: Directory};
const sha = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');
function checkFile(index: Directory, name: string, bytes: Buffer) {
  if (!Object.hasOwn(index, name) || index[name] !== sha(bytes))
    throw Error('故事素材和登记版本不符 ' + name);
  delete index[name];
}

export async function checkStoryMedia() {
  const index: Index = JSON.parse(await fs.readFile('content/story-media.json', 'utf8'));
  const talk = new Set((await fs.readdir('src/assets/talk')).filter((f) => f.endsWith('.mp3')));
  const pages = new Set((await fs.readdir('src/assets/pages')).filter((f) => f.endsWith('.webp')));
  const count = talk.size,
    pageCount = pages.size;
  for (const stop of stops) {
    for (const next of roads[stop])
      if (!lines[invitation([{stop}], next)]) throw Error('接龙缺少过渡 ' + stop + '-' + next);
    if (!lines['did-' + stop] || !lines['go-' + stop]) throw Error('接龙缺少故事片段 ' + stop);
  }
  for (const book of storyBooks) {
    if (pictureClues[book.id]?.length !== 2) throw Error('绘本缺少找图线索 ' + book.id);
    for (let i = 0; i < 4; i++) {
      const key = book.id + '-' + i,
        file = key + '.webp';
      if (!lines[key] || !pages.delete(file)) throw Error('缺少绘本图文 ' + key);
      const bytes = await fs.readFile('src/assets/pages/' + file);
      const meta = await sharp(bytes).metadata();
      if (meta.format !== 'webp' || meta.width !== meta.height || meta.width < 560)
        throw Error('插画比例或尺寸不正确 ' + file);
      checkFile(index.art, file, bytes);
    }
  }
  const labels = new Map([
    ...catalogue.cars.map((car) => [car.audio, '这是' + car.name + '。'] as const),
    ...profiles.map(({bodyStyle}) => [vehicleTypeLine(bodyStyle), '这是一辆' + bodyStyle + '。'] as const),
  ]);
  for (const [id, label] of Object.entries(carLines)) {
    if (labels.get(id) !== label || Object.hasOwn(lines, id)) throw Error('车库配音与车型资料不符 ' + id);
  }
  for (const [key, line] of Object.entries({...lines, ...carLines})) {
    if (!/^[A-Za-z0-9_-]+$/.test(key) || !line.trim() || index.text[key] !== sha(line))
      throw Error('请核对更新过的台词 ' + key);
    delete index.text[key];
    const voices = new Set<string>();
    for (const speaker of narrators) {
      const file = key + '-' + speaker + '.mp3';
      if (!talk.delete(file)) throw Error('缺少配音 ' + file);
      const bytes = await fs.readFile('src/assets/talk/' + file);
      if (bytes.length < 5000 || voices.has(index.audio[file]))
        throw Error('录音过短或两位讲述人用了同一段配音 ' + file);
      voices.add(index.audio[file]);
      checkFile(index.audio, file, bytes);
    }
  }
  if (
    talk.size ||
    pages.size ||
    [index.audio, index.text, index.art].some((data) => Object.keys(data).length)
  ) {
    throw Error('绘本素材目录有多余项目');
  }
  console.log(
    `故事、游戏和车库通过核对，${pageCount} 幅插画，${narrators.length} 位讲述人，${count} 段录音。`,
  );
}
