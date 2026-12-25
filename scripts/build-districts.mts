import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import sharp from 'sharp';
import {townIds} from '../src/domain/town.ts';

const out = resolve(process.env.TOWN_OUTPUT || '.release-artifacts/districts');
await mkdir(out, {recursive: true});
execFileSync(
  process.env.BLENDER || '/Applications/Blender.app/Contents/MacOS/Blender',
  [
    '--background',
    '--factory-startup',
    '--python-exit-code',
    '1',
    '--python',
    'tools/blender/districts.py',
    '--',
    out,
  ],
  {stdio: 'inherit'},
);
const assets: {
  id: string;
  kind: string;
  path: string;
  sha256: string;
  status: string;
  width: number;
  height: number;
  source: string;
}[] = [];
const register = process.argv.includes('--register');
for (const name of [...townIds, 'creek']) {
  const {data, info} = await sharp(out + '/' + name + '.png')
    .webp({quality: 89, alphaQuality: 95})
    .toBuffer({resolveWithObject: true});
  const {width, height} = info;
  if (width !== 864 || height !== 576 || info.channels !== 4 || data.length > 120 * 1024)
    throw Error('Invalid sign ' + name);
  const path = 'media/town/diorama-' + name + '.webp';
  const source = 'CarPlayground · 原创微缩地点模型，本地 Blender 渲染。见 tools/blender/districts.py。';
  assets.push({
    id: 'diorama-' + name,
    kind: 'image',
    path,
    sha256: createHash('sha256').update(data).digest('hex'),
    status: 'approved',
    width,
    height,
    source,
  });
  await writeFile(out + '/' + name + '.webp', data);
  if (register) await writeFile('public/' + path, data);
}
if (register) {
  const manifest = JSON.parse(await readFile('content/r3.json', 'utf8'));
  manifest.assets = manifest.assets
    .filter((row: {id: string}) => !assets.some((a) => a.id === row.id))
    .concat(assets);
  await writeFile('content/r3.json', JSON.stringify(manifest, null, 2) + '\n');
}
