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
  Koenigsegg:'瑞典', Volvo:'瑞典', Hyundai:'韩国', Kia:'韩国', BYD:'中国',
};
export const brandOrigin = (brand: string) => origins[brand];
// Display a mix of silhouettes first, without changing existing links or the default car.
export const arrivals = [
  'CAR225', 'CAR256', 'CAR278', 'CAR270', 'CAR245', 'CAR254', 'CAR269', 'CAR234',
  'CAR228', 'CAR231', 'CAR232', 'CAR233', 'CAR235', 'CAR236', 'CAR237', 'CAR238',
  'CAR239', 'CAR240', 'CAR241', 'CAR242', 'CAR230', 'CAR244', 'CAR246', 'CAR247',
  'CAR248', 'CAR250', 'CAR251', 'CAR253', 'CAR255', 'CAR257', 'CAR267', 'CAR261',
  'CAR264', 'CAR265', 'CAR266', 'CAR272', 'CAR273', 'CAR274', 'CAR275', 'CAR277',
];
const familiarNames: Record<string,string> = {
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
const normalize = (value: string) => value.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const searchText = (car: Car) => normalize(
  `${car.name} ${car.brand} ${car.catalogKey.split('/')[1]} ${familiarNames[car.catalogKey] ?? ''} ${bodyStyles.get(car.id) ?? ''}`
);
export function filterCatalogue(cars: Car[], {brand='all',origin='all',query=''}: {brand?:string;origin?:string;query?:string}) {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  return cars.filter(car => {
    if (brand !== 'all' && car.brand !== brand) return false;
    if (origin !== 'all' && brandOrigin(car.brand) !== origin) return false;
    if (!terms.length) return true;
    const text = searchText(car);
    return terms.every(term => text.includes(term));
  });
}
