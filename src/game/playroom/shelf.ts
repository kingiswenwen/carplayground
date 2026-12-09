import type {ActivityId} from '../../domain/content-ids';

export type Station =
  | 'wash'
  | 'bridge'
  | 'garage'
  | 'picnic'
  | 'ramp'
  | 'light'
  | 'studio'
  | 'tow'
  | 'wheels'
  | 'crossing';
export type ToyId = ActivityId | 'D01' | 'D02' | 'D03' | 'creek';
export type Ticket = {station: Station; title: string; invitation: string};
const ticket = (station: Station, title: string, invitation: string): Ticket => ({
  station,
  title,
  invitation,
});
// Bookmarks and family records retain their identifiers; the play surface is new.
export const tickets = {
  creek: ticket('bridge', '溪谷彩虹桥', '挑块木板搭桥，开车去接小熊。'),
  H03: ticket('wash', '泡泡洗车房', '拿海绵揉一揉，再用花洒冲泡泡。'),
  L02: ticket('tow', '泥坑救援队', '把拖钩送给陷在泥里的小车。'),
  T02: ticket('bridge', '积木运过河', '搭好木桥，把生日积木送到对岸。'),
  T03: ticket('bridge', '风筝弯弯路', '转一转路块，让小车开到风筝下。'),
  H02: ticket('bridge', '伙伴修路车', '把维修车带来的木板铺进小路。'),
  E01: ticket('garage', '彩旗小车库', '帮小车找到挂着同样旗子的家。'),
  M01: ticket('garage', '小车换个家', '两位朋友想去对面的车棚做客。'),
  M02: ticket('garage', '画出停车位', '在地上印出车位，小车就开进来。'),
  M03: ticket('garage', '长车住大房', '给长长的小巴找一个宽车库。'),
  L03: ticket('garage', '晚安停车场', '送小车回家，点亮它的小夜灯。'),
  E02: ticket('picnic', '兔兔搭便车', '小兔要回家，让它坐进小车。'),
  C02: ticket('picnic', '蛋糕送到啦', '把蛋糕装好，再把它送给朋友。'),
  C03: ticket('picnic', '玩具去旅行', '给小车挑一位玩具旅伴。'),
  H01: ticket('picnic', '野餐快递车', '装上水果和野餐包，去找小熊。'),
  L01: ticket('picnic', '森林春游车', '让小伙伴带上水一起去春游。'),
  S03: ticket('picnic', '雨点邮递员', '让彩纸坐上车，撑起伞再出发。'),
  S01: ticket('ramp', '弹簧小山坡', '往前推，或往后拉，松手看看小车跳多远。'),
  P01: ticket('ramp', '沙地弹弹车', '换一块路面，再让小车滑一次。'),
  S02: ticket('light', '萤火灯巡游', '把光照向暗处，找出藏着的朋友。'),
  C01: ticket('studio', '花园车展', '把花和星星印在爱车四周。'),
  A01: ticket('studio', '咔嚓小车照', '摆好星星和花，拍下小车的海报。'),
  A02: ticket('studio', '彩色轮印画', '用手推着小车，在纸上画出轮印。'),
  T01: ticket('wheels', '叮当轮胎铺', '把软软的轮胎装回车上。'),
  T04: ticket('wheels', '大轮小怪车', '给爱车装上大轮子，去爬小台阶。'),
  E03: ticket('crossing', '鸭鸭过马路', '让鸭宝宝先过，再点亮小车的绿灯。'),
  M04: ticket('crossing', '彩旗游行日', '放行彩车，看旗子一辆接一辆经过。'),
  D01: ticket('crossing', '小鸭指挥站', '让等候的小鸭和小车轮流出发。'),
  D02: ticket('garage', '巴士进站啦', '把两辆巴士送进图案一样的车站。'),
  D03: ticket('tow', '小镇拖拖车', '放下绳钩，把伙伴一起拖回车站。'),
} satisfies Record<ToyId, Ticket>;
export const featured: ToyId[] = ['H03', 'S01', 'A02', 'L02', 'S02', 'E03'];
export const stationInfo: Record<
  Station,
  {ink: string; paper: string; sky: string; label: string; symbol: string}
> = {
  wash: {ink: '#146f7e', paper: '#d6f0ea', sky: '#a4dde0', label: '泡泡湾', symbol: 'bubbles'},
  bridge: {ink: '#206b62', paper: '#dbedce', sky: '#b5dfdf', label: '风铃溪谷', symbol: 'bridge'},
  garage: {ink: '#915238', paper: '#ffe5b9', sky: '#ffdda1', label: '车库街', symbol: 'garage'},
  picnic: {ink: '#627536', paper: '#e8efbf', sky: '#c8e4bf', label: '野餐林', symbol: 'bag'},
  ramp: {ink: '#92551b', paper: '#ffe8b4', sky: '#ffd199', label: '弹弹山', symbol: 'flag'},
  light: {ink: '#5d507f', paper: '#e6def4', sky: '#3d496d', label: '星光谷', symbol: 'moon'},
  studio: {ink: '#a14e5c', paper: '#ffe0d4', sky: '#f4c8b4', label: '轮印画室', symbol: 'palette'},
  tow: {ink: '#406a7c', paper: '#d4e9f5', sky: '#b9dded', label: '蓝莓车站', symbol: 'tool'},
  wheels: {ink: '#756144', paper: '#f7e4b7', sky: '#ebcd94', label: '木轮工坊', symbol: 'wheel'},
  crossing: {ink: '#5b7245', paper: '#e3ecc9', sky: '#c0dfcf', label: '鸭鸭街口', symbol: 'signal'},
};
export const activityFor = (id: ToyId): ActivityId =>
  id === 'creek' ? 'T02' : id === 'D02' ? 'M03' : id === 'D01' || id === 'D03' ? 'M01' : id;
export const toyHref = (id: ToyId, car: string) =>
  id === 'creek' ? `#/explore/creek?car=${car}` : `#/play/${id}?car=${car}`;
export const stationNumber = (station: Station) =>
  String(Object.keys(stationInfo).indexOf(station) + 1).padStart(2, '0');
export function isToy(id: string): id is ToyId {
  return Object.hasOwn(tickets, id);
}
export const paintColors = ['#e66650', '#2a8993', '#d9a52a'] as const;
export const paintShapes = ['star', 'leaf', 'sun'] as const;
export type Point = {x: number; y: number};
export const limit = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const snap = (a: Point, b: Point, gentle: boolean) => distance(a, b) < (gentle ? 98 : 72);
export const jumpDistance = (pull: number, sand: boolean) =>
  Math.round((160 + limit(pull, 0, 125) * 1.74) * (sand ? 0.76 : 1));
export function nearestSlot(point: Point, slots: Point[], occupied: number[], gentle: boolean) {
  return slots
    .map((p, i) => ({i, d: distance(p, point), accepted: snap(p, point, gentle)}))
    .filter((s) => s.accepted && !occupied.includes(s.i))
    .sort((a, b) => a.d - b.d)[0]?.i;
}
export function sampleTrip<T>(points: readonly T[], max: number): T[] {
  return points.length <= max
    ? [...points]
    : Array.from({length: max}, (_, i) => points[Math.round((i * (points.length - 1)) / (max - 1))]);
}
