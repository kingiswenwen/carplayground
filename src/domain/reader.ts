import type {StoryBook, StoryChoice} from './story-books';
import type {Stop} from './expeditions';

// Each published branch has an illustration, a spoken invitation and a closing line.
const chapters: Record<Stop, [string, string]> = {
  ribbon: ['飘带指到柳树下', '找回红风筝'],
  friend: ['小绿车送来桥板', '一起放风筝'],
  bridge: ['补好生日桥', '小熊拆礼物'],
  bank: ['沿河去送野餐包', '河边的生日会'],
  beam: ['打灯找朋友', '跟着光回家'],
  chalk: ['画一条轮印路', '亮灯的小屋'],
  cover: ['给画纸撑把伞', '干爽的画纸'],
  rescue: ['拉出泥坑里的车', '朋友回到干地'],
  yield: ['挪车让出转角', '长车拐过来了'],
  spaces: ['画三个车位', '三辆车停好了'],
  track: ['装大轮子试车', '小怪车开过山坡'],
  photo: ['盖印章做海报', '海报挂起来了'],
  wash: ['给演员洗个澡', '小演员登台了'],
  ride: ['接小兔去剧场', '赶上开场了'],
  repair: ['给小车装轮胎', '小车又能跑了'],
  compare: ['在木坡上试跳', '一远一近两面旗'],
  crossing: ['把路让给小鸭', '小鸭闻到花香了'],
  backpack: ['推车到花圃', '种子开花了'],
  chimes: ['铺一座会唱歌的桥', '原来是桥的回声'],
  lantern: ['转动车灯找朋友', '找到了三个朋友'],
  winch: ['拖出泥坑里的小车', '小熊收起了信'],
  ink: ['用轮印写回信', '小熊收到回信了'],
  sheds: ['找合适的车棚', '小车睡着了'],
  guests: ['带玩具去野餐', '野餐垫上的新朋友'],
};
export function readerMission(book: StoryBook, selected?: StoryChoice) {
  return selected ?? book.choices.find(c => book.id === 'ST09' ? c.id === 'backpack' : c.activity === book.activity) ?? book.choices[0];
}
export function readerTitles(book: StoryBook, mission: StoryChoice) {
  const [task, ending] = chapters[mission.id as Stop];
  return [book.frames[0].title, book.frames[1].title, task, ending];
}
export function endingLines(book: StoryBook, mission: StoryChoice, fact?: string) {
  const did = 'did-' + mission.id;
  if (book.id === 'ST01') return [did];
  // Either route reaches the same flowerbed. Finishing the crossing never
  // awards credit for playing the seed activity.
  if (book.id === 'ST09') return mission.id === 'crossing'
    ? [did, 'did-backpack']
    : ['did-backpack'];
  if (fact === 'betweenAgain') return ['middleEnd'];
  const line = book.id + '-' + (2 + book.choices.indexOf(mission));
  return book.id === 'ST11' && fact ? [line] : [did];
}
