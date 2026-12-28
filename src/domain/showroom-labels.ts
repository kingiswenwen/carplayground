import type {Car} from './content';

// Short spoken-language descriptions for children. The vehicle record, model
// identifier, credit and original pronunciation stay available in the details.
const labels: Record<string,string> = {
  CAR01:'混动超跑', CAR03:'911 赛道版', CAR05:'奇龙特别版', CAR07:'杰斯科', CAR09:'科尔维特',
  CAR10:'双门跑车', CAR14:'双门跑车', CAR15:'86 跑车', CAR21:'718 跑车', CAR22:'混动跑车',
  CAR23:'中置跑车', CAR24:'爱米拉', CAR26:'双门跑车', CAR32:'大尾翼跑车', CAR39:'百年纪念版',
  CAR43:'40 周年跑车', CAR48:'塞纳', CAR65:'双门超跑', CAR66:'双门轿跑', CAR85:'中置跑车',
  CAR89:'花冠双门版', CAR98:'四门运动车', CAR99:'初代超跑', CAR100:'800 敞篷车',
  CAR105:'4 系轻量跑车', CAR108:'6 系四门轿跑', CAR113:'300 鸥翼跑车', CAR118:'运动轿跑',
  CAR125:'野马', CAR135:'火鸟', CAR140:'288 跑车', CAR141:'罗马', CAR143:'混动超跑',
  CAR144:'570 敞篷车', CAR152:'蓝瑟进化六代', CAR158:'幻影', CAR163:'高尔夫八代',
  CAR171:'3 型电动车', CAR173:'云雀敞篷车', CAR177:'混动轿车', CAR178:'烈马', CAR181:'500 运动版',
  CAR201:'行政轿车', CAR203:'高性能越野车', CAR205:'电动皮卡', CAR212:'大方盒越野车',
  CAR217:'雅力士运动版', CAR219:'60 旅行车', CAR221:'行政轿车', CAR233:'双排皮卡',
  CAR234:'旅行车', CAR237:'5 系轿车', CAR238:'紧凑越野车', CAR239:'单排皮卡',
  CAR247:'博悦', CAR254:'170 敞篷车', CAR255:'豪华轿车', CAR256:'敞篷跑车',
  CAR269:'迷你掀背车', CAR274:'克里欧', CAR340:'经典双门车',
};
export function childCarName(car: Pick<Car,'id'|'zhBrand'|'model'>) {
  const brand = car.zhBrand.startsWith('梅赛德斯') ? '奔驰' : car.zhBrand;
  return brand + ' ' + (labels[car.id] ?? car.model);
}
