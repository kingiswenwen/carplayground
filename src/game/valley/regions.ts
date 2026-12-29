import type {ToyId} from '../playroom/shelf';
import {href, loadValue, saveValue} from './trip';

export const regions = [
  {
    id: 'bay', name: '发现湾', age: '3–4 岁', skill: '看图配对',
    stops: ['creek', 'H03', 'E01', 'M01', 'M02', 'T01', 'E02', 'C03', 'A02', 'E03'],
  },
  {
    id: 'port', name: '巧手港', age: '5–6 岁', skill: '排顺序，找规律',
    stops: ['M03', 'L03', 'M04', 'T04', 'C02', 'H01', 'L01', 'L02', 'A01', 'C01'],
  },
  {
    id: 'isle', name: '探索岛', age: '7 岁以上', skill: '做实验，想办法',
    stops: ['H02', 'T02', 'T03', 'S03', 'S01', 'P01', 'S02', 'D01', 'D02', 'D03'],
  },
] as const satisfies readonly {id: string; name: string; age: string; skill: string; stops: readonly ToyId[]}[];
export type Region = typeof regions[number];

export function regionFor(id: ToyId): Region {
  return regions.find(area => (area.stops as readonly ToyId[]).includes(id))!;
}
export function mapRegion(query: URLSearchParams) {
  const selected = query.get('region') ?? loadValue<unknown>('region', null);
  return regions.find(area => area.id === selected) ?? regions[0];
}
export function regionHref(area: Region, model: string) {
  return href('atlas', model) + '&region=' + area.id;
}
export function nextStop(id: ToyId): ToyId | undefined {
  const stops: readonly ToyId[] = regionFor(id).stops;
  return stops[stops.indexOf(id) + 1];
}
export type Stamp = 'flag' | 'challenge' | 'think';
export function earned(id: ToyId, model: string, stamp: Stamp = 'flag') {
  if (loadValue<unknown>(stamp + '/' + id, false) === true) return true;
  // Earlier builds only saved the last round with its car.
  return stamp === 'flag' && loadValue<{solved?: boolean}>('places/' + id + '/town/' + model, {})?.solved === true;
}
export function award(id: ToyId, stamp: Stamp) {
  return saveValue(stamp + '/' + id, true);
}
export function totals(area: Region, model: string) {
  const count = (kind: Stamp) => area.stops.filter(id => earned(id, model, kind)).length;
  return {flag: count('flag'), challenge: count('challenge'), think: count('think')};
}

export const captions: Record<ToyId, string> = {
  creek: '开合桥', H03: '洗车', E01: '彩旗车库', M01: '图案停车', M02: '画车位',
  T01: '装轮胎', E02: '接小兔', C03: '选旅伴', A02: '轮印画', E03: '鸭鸭过街',
  M03: '长车入库', L03: '点夜灯', M04: '彩车游行', T04: '装大轮', C02: '送蛋糕',
  H01: '野餐快递', L01: '森林春游', L02: '泥坑救援', A01: '小车海报', C01: '花园车展',
  H02: '修木桥', T02: '运积木', T03: '转路块', S03: '雨天送信', S01: '弹簧跳坡',
  P01: '沙地实验', S02: '探照灯', D01: '小鸭指挥', D02: '巴士进站', D03: '拖车队',
};
export const challenges: Record<ToyId, string> = {
  creek: '先放船再过桥', H03: '先淋湿再起泡', E01: '按图入库', M01: '车库排队', M02: '按序画车位',
  T01: '前后轮接力', E02: '小兔带行李', C03: '两位旅伴', A02: '轮印穿双圈', E03: '停车护送小鸭',
  M03: '长短车排队', L03: '按顺序点灯', M04: '彩车停一停', T04: '大轮接力', C02: '双份点心',
  H01: '野餐装卸顺序', L01: '春游装卸顺序', L02: '绷紧绳再查钩', A01: '交替盖印章', C01: '花园找规律',
  H02: '接小熊往返', T02: '看图案铺桥', T03: '联动路块', S03: '先撑伞再装车', S01: '跳进两旗之间',
  P01: '换路面瞄准', S02: '记住第一位', D01: '逐只护送', D02: '巴士排队进站', D03: '查钩再松绳',
};
