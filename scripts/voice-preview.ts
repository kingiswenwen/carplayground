// Build an offline listening sheet from the same clips shipped to the player.
// Run from the project root with: npx tsx scripts/voice-preview.ts output.html
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {lines} from '../src/domain/discovery';
import {narrators, nameOf} from '../src/domain/narrators';
import {vehicleTypeLine} from '../src/domain/voice-lines';
import {replayPages} from '../src/domain/expeditions';
import profiles from '../content/vehicle-profiles.json';
import models from '../content/vehicle-models.json';
import catalogue from '../content/r3.json';
import labels from '../content/vehicle-talk.json';
import index from '../content/story-media.json';

const path = process.argv[2];
if (!path?.endsWith('.html')) throw Error('请指定试听页的 .html 输出路径');
const speech: Record<string, string> = {...lines, ...labels};
const audio: Record<string, string> = index.audio;
const cue = (key: string, when: string, art?: string) => ({key, when, art});
const relay = replayPages([
  {stop: 'photo', fact: 'repeatPattern'},
  {stop: 'cover', fact: 'paperFirst'},
  {stop: 'rescue', fact: 'firstTug'},
]);
const scenes = [
  {
    title: '小兔去剧场',
    art: 'ST07-3',
    subtitle: '用车灯照亮小路',
    steps: [
      cue('pickBunny', '找乘客', 'ST07-1'),
      cue('lightFirst', '小兔上车'),
      cue('nightRide', '天黑了'),
      cue('rideNow', '打开车灯'),
      cue('rideStop', '抵达剧场'),
      cue('did-ride', '小兔下车'),
    ],
  },
  {
    title: '两块花圃',
    art: 'ST09-3',
    subtitle: '看看种子和水在不在同一块地里',
    steps: [
      cue('seedTrip', '挑选背包', 'ST09-1'),
      cue('whereSeed', '拿错了'),
      cue('seedGo', '装好种子'),
      cue('seedStop', '到达花圃'),
      cue('plant', '准备播种'),
      cue('dry', '先种第一块地'),
      cue('differentBeds', '水浇到另一块地'),
      cue('bloom', '种子喝到水'),
      cue('sideBySide', '两边都开花'),
    ],
  },
  {
    title: '等小鸭过街',
    art: 'ST09-2',
    subtitle: '把停、走和小鸭的数量联系起来',
    steps: [
      cue('wordStop', '红灯亮了', 'ST09-0'),
      cue('duckOne', '第一只走完'),
      cue('duckTwo', '第二只走完'),
      cue('wordGo', '小鸭全都走完'),
      cue('did-crossing', '小车通过'),
    ],
  },
  {
    title: '搭好木桥',
    art: 'ST01-3',
    subtitle: '数一数，桥上还差几块板',
    steps: [
      cue('bridge', '观察缺口', 'bridge-0'),
      cue('one', '先放树叶', 'bridge-1'),
      cue('two', '再放太阳', 'bridge-2'),
      cue('three', '最后放星星', 'bridge-3'),
      cue('did-friend', '顺利过桥', 'bridge-4'),
      cue('sunCenter', '回想中间那块', 'bridge-3'),
      cue('ST01-3', '回到绘本'),
    ],
  },
  {
    title: '故事接龙',
    art: 'ST06-0',
    subtitle: '海报、雨中的画纸和陷在泥里的小车',
    steps: relay.map(({key, page}, i) =>
      cue(
        key,
        [
          '试车日',
          '画下花边',
          '挂上海报',
          '下雨了',
          '给彩纸撑伞',
          '纸送到了',
          '发现泥坑',
          '先试着拉',
          '伙伴脱困',
          '太阳落山',
        ][i],
        i === 0 ? 'ST06-0' : ['ST06-3', 'ST04-2', 'ST04-3'][page],
      ),
    ),
  },
  {
    title: '认汽车',
    art: 'car282',
    subtitle: '听一听不同的车名和车身类型',
    steps: ['CAR282', 'CAR165', 'CAR03', 'CAR288', 'CAR281', 'CAR222'].flatMap((id) => {
      const car = catalogue.cars.find((c) => c.id === id)!;
      const profile = profiles.find((p) => p.id === id)!;
      return [
        cue(car.audio, car.name, id.toLowerCase()),
        cue(vehicleTypeLine(profile.bodyStyle), '车身类型', id.toLowerCase()),
      ];
    }),
  },
];
const embedded: Record<string, {text: string; clips: string[]}> = {};
const art: Record<string, string> = {};
for (const scene of scenes) {
  for (const step of scene.steps) {
    const {key} = step;
    const frame = step.art ?? scene.art;
    if (!art[frame]) {
      const file = frame.startsWith('car')
        ? 'public/media/rendered-cars/' + frame + '-front-left.webp'
        : frame.startsWith('bridge-')
          ? 'docs/voice/' + frame + '.png'
          : 'src/assets/pages/' + frame + '.webp';
      const mime = file.endsWith('.png') ? 'image/png' : 'image/webp';
      art[frame] = 'data:' + mime + ';base64,' + (await readFile(file)).toString('base64');
    }
    if (!speech[key]) throw Error('没有找到台词 ' + key);
    if (embedded[key]) continue;
    const clips = await Promise.all(
      narrators.map(async (n) => {
        const file = key + '-' + n + '.mp3';
        const bytes = await readFile('src/assets/talk/' + file);
        if (createHash('sha256').update(bytes).digest('hex') !== audio[file])
          throw Error('声音文件校验失败 ' + file);
        return bytes.toString('base64');
      }),
    );
    embedded[key] = {text: speech[key], clips};
  }
}
const credits = models
  .filter(({id}) => Object.hasOwn(art, id.toLowerCase()))
  .map(({source: {title, author, url, authorUrl, license, licenseUrl}}) => ({
    title,
    author,
    url,
    authorUrl,
    license,
    licenseUrl,
  }));
const model = {scenes, art, credits, voices: narrators.map((n) => nameOf[n]), lines: embedded};
const template = await readFile(new URL('./voice-preview.html', import.meta.url), 'utf8');
await writeFile(
  path,
  template.replace('/*VOICE_DATA*/null', () => JSON.stringify(model).replaceAll('<', '\\u003c')),
);
console.log(
  '试听页已写入',
  path,
  scenes.length,
  '组',
  Object.keys(embedded).length * narrators.length,
  '条录音',
);
