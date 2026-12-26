import profiles from '../../content/vehicle-profiles.json';
import type {Car} from './content';

// Brand origins, not the country where a particular vehicle was manufactured.
const origins: Record<string, string> = {
  Lamborghini:'意大利', Ferrari:'意大利', Pagani:'意大利', Maserati:'意大利',
  'Alfa Romeo':'意大利', Fiat:'意大利',
  Porsche:'德国', BMW:'德国', 'Mercedes-AMG':'德国', 'Mercedes-Benz':'德国', Audi:'德国', Volkswagen:'德国',
  McLaren:'英国', 'Aston Martin':'英国', Lotus:'英国', Jaguar:'英国', 'Rolls-Royce':'英国', 'Land Rover':'英国', MINI:'英国',
  Lexus:'日本', Toyota:'日本', Nissan:'日本', Mazda:'日本', Honda:'日本', Subaru:'日本', Mitsubishi:'日本', Datsun:'日本', Suzuki:'日本',
  Chevrolet:'美国', Dodge:'美国', Ford:'美国', Pontiac:'美国', Tesla:'美国', Cadillac:'美国', Buick:'美国', Hummer:'美国', Jeep:'美国',
  Bugatti:'法国', Alpine:'法国', Peugeot:'法国', Renault:'法国',
  Chrysler:'美国', Dacia:'罗马尼亚',
  Koenigsegg:'瑞典', Volvo:'瑞典', Hyundai:'韩国', Kia:'韩国',
  Citroën:'法国', Lada:'俄罗斯', Lincoln:'美国', DeLorean:'美国', smart:'德国', MG:'英国',
  BYD:'中国', Wuling:'中国', Baojun:'中国', Xiaomi:'中国', 'Li Auto':'中国', Yangwang:'中国',
  Tank:'中国', ORA:'中国', Hongqi:'中国', NIO:'中国', XPENG:'中国', ZEEKR:'中国', Chery:'中国', JAC:'中国',
};
export const brandOrigin = (brand: string) => origins[brand];
// Display a mix of silhouettes first, without changing existing links or the default car.
const firstGroup = ['CAR282','CAR280','CAR283','CAR291','CAR279','CAR284','CAR322','CAR293'];
export const arrivals = [
  ...firstGroup,
  ...profiles.map(row => row.id).filter(id => Number(id.slice(3)) >= 279 && !firstGroup.includes(id)),
];
const familiarNames: Record<string,string> = {
  'wuling/hongguang-mini-ev': '宏光迷你 五菱宏光 mini ev miniev',
  'baojun/yep': '悦也',
  'byd/seal': '海豹',
  'byd/dolphin': '海豚',
  'byd/seagull': '海鸥',
  'xiaomi/su7': '小米SU7 苏七',
  'li-auto/mega': '理想MEGA',
  'yangwang/u8': '仰望U8',
  'tank/300': '坦克300',
  'zeekr/001': '极氪001',
  'xpeng/p7': '小鹏P7',
  'nio/et5': 'ET5T Touring',
  'volkswagen/id-buzz': 'ID.Buzz',
  'tesla/cybertruck': '赛博越野旅行车 赛博皮卡',
  'jeep/wrangler': 'Wrangler',
  'chery/tiggo-8': '瑞虎8 Tiggo8',
  'citroen/xsara-picasso': '毕加索 Xsara Picasso',
  'jac/j3': '江淮J3',
  'land-rover/defender': '路虎卫士',
  'rolls-royce/spectre': '劳斯莱斯闪灵',
  'toyota/land-cruiser': '陆地巡洋舰 陆巡',
  'honda/hr-v': 'HRV',
  'ford/f-150': 'F150',
  'volkswagen/tiguan': '途观',
  'toyota/yaris': '雅力士',
  'fiat/ducato': '杜卡托',
  'honda/city': '锋范',
  'dodge/ram-3500': '公羊 Ram 重载',
  'nissan/frontier': '纳瓦拉 Navara',
  'toyota/fortuner': '穿越者 SW4',
  'chevrolet/silverado': '索罗德',
  'mercedes-benz/g-class': '奔驰大G G63',
};
const bodyStyles = new Map(profiles.map(profile => [profile.id, profile.bodyStyle]));
const compact = (value: string) => value.replace(/[ .·-]/g, '');
const normalize = (value: string) => value.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const searchText = (car: Car) => normalize(
  `${car.name} ${car.brand} ${car.catalogKey.split('/')[1]} ${familiarNames[car.catalogKey] ?? ''} ${bodyStyles.get(car.id) ?? ''}`
);
export function filterCatalogue(cars: Car[], {brand='all',origin='all',query=''}: {brand?:string;origin?:string;query?:string}) {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  const exact = compact(terms.join(''));
  const direct: Car[] = [], partial: Car[] = [];
  for (const car of cars) {
    if (brand !== 'all' && car.brand !== brand) continue;
    if (origin !== 'all' && brandOrigin(car.brand) !== origin) continue;
    if (!terms.length) {
      partial.push(car);
      continue;
    }
    // An exact model or full name belongs on page one, even for short names
    // such as Mazda 3. Keep the catalogue order for equally relevant hits.
    if (exact && [car.model, car.name].some(value => compact(normalize(value)) === exact)) {
      direct.push(car);
      continue;
    }
    const text = searchText(car);
    const joined = compact(text);
    if (terms.every(term => text.includes(term) || (compact(term) && joined.includes(compact(term))))) {
      partial.push(car);
    }
  }
  return direct.concat(partial);
}
