import {mkdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {matCamera, matGround, matFrame} from '../src/game/playroom/mat-projection.ts';
import {matRoadPoints} from '../src/game/playroom/mat-road.ts';
import {matStops, startMat} from '../src/game/playroom/drive-mat.ts';

const dir = resolve(process.env.TOWN_OUTPUT || '.release-artifacts/miniature');
await mkdir(dir, {recursive: true});
await writeFile(
  dir + '/layout.json',
  JSON.stringify({
    camera: matCamera,
    frame: matFrame,
    road: matRoadPoints.map(matGround),
    start: matGround(startMat().p),
    ...Object.fromEntries(Object.entries(matStops).map(([name, p]) => [name, matGround(p)])),
  }),
);
const args = process.argv.slice(2);
execFileSync(
  process.env.BLENDER || '/Applications/Blender.app/Contents/MacOS/Blender',
  [
    '--background',
    '--factory-startup',
    '--python-exit-code',
    '1',
    '--python',
    'tools/blender/town.py',
    '--',
    dir,
    ...args,
  ],
  {stdio: 'inherit'},
);

if (!args.includes('--blockout')) {
  const {packTown} = await import('./pack-town.mts');
  await packTown(dir, args.includes('--register'));
}
