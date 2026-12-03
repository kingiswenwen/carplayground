import {boards, car, choice, control, crate, needs, partner, road, stop, type Mission, type MissionId} from './mission-spec';
import type {Family, RoadCheck, Scenario} from './rules';
import {inkControl} from './representative';

const send = (id: MissionId, name: string, family: Family, base: Omit<Scenario, 'id'>, variant: Omit<Partial<Scenario>, 'id'>): Mission => ({
  id, activityId: id === 'D02' ? 'M03' : id === 'D01' || id === 'D03' ? 'M01' : id, name, family,
  scenarios: boards({...base, id: 'base'}, variant),
});
const entrance = stop('entry', 15, 48, '出发点', 'flag');
const target = stop('finish', 85, 48, '目的地', 'home');
const point = stop('junction', 49, 48, '岔路口', 'road');
const alternate = stop('detour', 49, 78, '绕行处', 'road');
const service = stop('service', 49, 20, '工作台', 'tool');
const only = (id: string, message: string): RoadCheck => ({kind: 'vehicle', id, message});
const onboard = (id: string, message = '这件东西还在取货处，先把它装上。'): RoadCheck => ({kind: 'cargo', id, message});
const switcher = (id: string, title: string, off: string, on: string, symbol: string, where?: string) =>
  control(id, title, 'off', [choice('off', off, 'minus'), choice('on', on, symbol)], where);
const locked = (name: string, message: string) => needs(name, 'on', message);

const redBay = stop('red', 84, 17, '红色圆门', 'red');
const blueBay = stop('blue', 85, 48, '蓝色车门', 'blue');
const whiteBay = stop('white', 84, 78, '白色方门', 'white');
const parkingRoads = [
  road('entry', 'junction'),
  road('junction', 'red', {checks: [only('car', '红色圆门等的是拿红旗的车。')]}),
  road('junction', 'blue', {checks: [only('blueCar', '蓝色车门等的是拿蓝旗的车。')]}),
  road('junction', 'white', {checks: [only('whiteCar', '白色方门等的是拿白旗的车。')]}),
];
const shade = control('lamp', '打开车灯', 'off', [choice('off', '熄灯', 'lamp'), choice('on', '亮灯', 'light')]);
const door = control('door', '车门', 'closed', [choice('closed', '关上车门', 'car'), choice('open', '打开车门', 'friend')]);
const guest = {...crate('guest', '朋友', 'entry', 'finish', 'friend'), passenger: true, handling: {control: 'door', equals: 'open'}};

const bayA = stop('a', 85, 20, '长车位', 'parking', 2);
const bayB = stop('b', 85, 49, '短车位', 'parking', 1);
const bayC = stop('c', 85, 79, '备用位', 'parking', 1);
const entry2 = stop('queue', 15, 20, '另一侧入口', 'flag');
const entry3 = stop('queue2', 15, 78, '排队区', 'flag');
const marked = switcher('mark', '备用车位怎么划', '让出转弯区', '划出备用位', 'parking');
const team = [
  {...car('entry', 'short', '红旗车'), marker: 'red'},
  {...partner('blueCar', 'queue', '蓝旗车', 'short'), marker: 'blue'},
  {...partner('whiteCar', 'queue2', '白旗车', 'short'), marker: 'white'},
] as const;
const checkpoint = stop('junction', 49, 48, '巡游观察窗', 'flag');
const flagOne = stop('a', 82, 22, '巡游出口', 'parking');
const flagTwo = stop('b', 83, 77, '回环路', 'road');

const commonTrip = [entrance, point, target];
const straight = [road('entry', 'junction'), road('junction', 'finish')];
const roadPart = (id: string, title: string) => control(id, title, 'off',
  [choice('off', '缺口朝上', 'road'), choice('on', '两端接通', 'road')]);
const wheels = control('wheels', '轮子', 'small', [
  choice('small', '矮轮', 'wheel', 1),
  {...choice('big', '宽高轮', 'wheel', 2), axle: 1},
  choice('tall', '窄高轮', 'wheel', 2),
]);
const body = control('body', '底盘', 'wide', [choice('compact', '短底盘', 'car', 0), choice('wide', '宽底盘', 'car', 1)]);
const testStops = [
  stop('entry', 14, 54, '装配位', 'tool'),
  stop('junction', 50, 54, '门后平台', 'road'),
  stop('finish', 85, 54, '试车终点', 'flag'),
];
const fix = switcher('wheelCheck', '检查车轮', '轮子松着', '装牢车轮', 'wheel', 'entry');
const lightFix = switcher('lampCheck', '检查灯', '灯没接好', '接好车灯', 'lamp', 'entry');

export const townMissions: readonly Mission[] = [
  send('E01', '开车进展厅', 'dispatch', {
    prompt: '三辆车的旗子颜色不同。开到对应的展门。', success: '红、蓝、白三辆车都找到展门了。',
    stops: [entrance, entry2, entry3, point, redBay, blueBay, whiteBay],
    roads: [...parkingRoads, road('queue', 'entry'), road('queue2', 'entry')],
    vehicles: team, goal: {kind: 'park', cars: {car: 'red', blueCar: 'blue', whiteCar: 'white'}},
  }, {
    prompt: '红门换了入口。车队从环道进场，先让一辆车过去。',
    stops: [entrance, entry2, entry3, point, redBay, blueBay, whiteBay, alternate],
    roads: [parkingRoads[0], ...parkingRoads.slice(2), road('entry', 'queue', {oneWay: true}), road('queue', 'junction'),
      road('queue2', 'detour'), road('detour', 'red', {checks: [only('car', '红色圆门等的是拿红旗的车。')]}), road('junction', 'detour')],
  }),
  send('E02', '傍晚接朋友', 'delivery', {
    prompt: '朋友要搭车回家。开门请他上车，关门再开过暗路。', success: '车门、车灯和车轮都帮上忙了。',
    stops: [stop('entry', 16, 48, '接朋友', 'friend'), stop('junction', 48, 48, '暗路', 'lamp'), target],
    roads: [road('entry', 'junction', {checks: [needs('door', 'closed', '车门还开着。先把门关好。'), locked('lamp', '暗路看不清，打开车灯。')]}), straight[1]],
    vehicles: [car('entry')], cargo: [guest], controls: [door, shade], goal: {kind: 'cargo', ids: ['guest']},
  }, {
    prompt: '原来的停靠位被栏杆堵了。走巷子到朋友家的另一边。',
    stops: [entrance, stop('junction', 48, 48, '暗路', 'lamp'), target, alternate],
    roads: [road('entry', 'junction', {checks: [needs('door', 'closed', '先关车门。'), locked('lamp', '先打开车灯。')]}),
      road('junction', 'finish', {closed: '停车口封闭了，走另一边。'}), road('junction', 'detour'), road('detour', 'finish')],
  }),
  send('E03', '帮两辆车过路口', 'dispatch', {
    prompt: '先让行人走，再让两侧小车通过路口。', success: '行人和两辆小车都平安到了对面。',
    stops: [entrance, entry2, stop('junction', 49, 48, '斑马线', 'signal'), bayA, bayB],
    roads: [road('entry', 'junction', {checks: [locked('green', '红灯，小车停在线前。')]}),
      road('queue', 'junction', {checks: [locked('green', '红灯，小车停在线前。')]}), road('junction', 'a'), road('junction', 'b')],
    vehicles: [car('entry'), partner('blueCar', 'queue', '伙伴车', 'short')], controls: [
      switcher('walk', '行人', '还在过街', '行人已走过', 'friend'),
      control('green', '路口信号', 'off', [choice('off', '红灯，等一等', 'stop'), {...choice('on', '绿灯，出发', 'signal'), after: {control: 'walk', equals: 'on'}}]),
    ],
    goal: {kind: 'park', cars: {car: 'a', blueCar: 'b'}},
  }, {
    prompt: '右边有车要转弯，长车只能从左边的宽出口走。',
    vehicles: [car('entry', 'touring', '左侧长车'), partner('blueCar', 'queue', '右侧短车', 'short')],
    roads: [road('entry', 'junction', {checks: [locked('green', '先让行再通过。')]}),
      road('queue', 'junction', {checks: [locked('green', '先让行再通过。')]}), road('junction', 'a'), road('junction', 'b', {width: 1})],
  }),
  send('C01', '布置我的试驾展', 'creation', {
    prompt: '把展台移出转角，再开爱车绕到展台旁。也可以自己添轮印。',
    success: '试车路线布置好了，可以带家人看。',
    stops: [...commonTrip, alternate], vehicles: [car('entry')], controls: [
      switcher('platform', '展台摆放', '放到转角', '挪到边上', 'landmark'), inkControl,
    ],
    roads: [straight[0], road('junction', 'finish', {checks: [locked('platform', '展台挡住转弯了，可以挪到路边。')]}),
      road('entry', 'detour'), road('detour', 'finish', {width: 1})],
    goal: {kind: 'park', cars: {car: 'finish'}, conditions: [{control: 'platform', equals: 'on'}]},
  }, {
    prompt: '换一辆长车。先找到可以掉头的展台位置。',
    vehicles: [car('entry', 'touring', '我的长车')],
  }),
  send('M02', '给广场画车位', 'dispatch', {
    prompt: '画出能停三辆车的车位，同时留出转弯口。', success: '三辆车停在各自的车位，入口还通着。',
    stops: [entrance, entry2, entry3, point, bayA, bayB, bayC],
    vehicles: [car('entry'), partner('blueCar', 'queue', '第二辆短车', 'short'), partner('whiteCar', 'queue2', '第三辆短车', 'short')],
    controls: [marked],
    roads: [road('entry', 'junction'), road('queue', 'junction'), road('queue2', 'junction'),
      road('junction', 'a'), road('junction', 'b'), road('junction', 'c', {checks: [locked('mark', '备用位还没画出来。')]}),],
    goal: {kind: 'park', cars: {car: 'b', blueCar: 'a', whiteCar: 'c'}},
  }, {
    prompt: '长车来了。试试把最长的位置留给它，再停另两辆车。',
    vehicles: [car('entry'), partner('blueCar', 'queue', '长车'), partner('whiteCar', 'queue2', '第三辆短车', 'short')],
  }),
  send('M03', '给末班长车留出路', 'dispatch', {
    prompt: '长车在等。给它留位，之后还要开到出口。', success: '长车停靠后从出口出去了，小车也停好了。',
    stops: [entrance, entry2, point, bayA, bayB, stop('finish', 84, 78, '出口', 'flag')],
    vehicles: [car('entry'), partner('long', 'queue', '长车')],
    roads: [road('entry', 'junction'), road('queue', 'junction'), road('junction', 'a'), road('junction', 'b'),
      road('a', 'finish', {oneWay: true}), road('b', 'finish', {width: 1})],
    goal: {kind: 'park', cars: {car: 'b', long: 'finish'}, visited: [{vehicle: 'long', stop: 'a'}]},
  }, {
    prompt: '出口朝另一边开。长车到站后要绕过小车的停车区。',
    stops: [entrance, entry2, point, bayA, bayB, stop('finish', 14, 77, '出口', 'flag'), alternate],
    roads: [road('entry', 'junction'), road('queue', 'junction'), road('junction', 'a'), road('junction', 'b'),
      road('a', 'detour'), road('detour', 'finish')],
  }),
  send('M04', '排一列巡游车队', 'dispatch', {
    prompt: '让红旗、蓝旗、红旗依次经过观察窗。车过了之后可从环道回来。',
    success: '观察窗收到了红旗、蓝旗、红旗的巡游顺序。',
    stops: [entrance, entry2, checkpoint, flagOne, flagTwo],
    vehicles: [team[0], team[1]], roads: [road('entry', 'junction'), road('queue', 'junction'),
      road('junction', 'a'), road('a', 'b'), road('b', 'entry')],
    goal: {kind: 'sequence', checkpoint: 'junction', order: ['car', 'blueCar', 'car']},
  }, {
    prompt: '换一段两蓝一红的巡游。两次蓝旗都要实际开过观察窗。',
    goal: {kind: 'sequence', checkpoint: 'junction', order: ['blueCar', 'blueCar', 'car']},
    success: '两辆蓝旗记录和一辆红旗记录都出现了。',
  }),
  send('L03', '给明早出门的车归位', 'dispatch', {
    prompt: '红旗车停进红棚，蓝旗车停进蓝棚。再让明早出门的红旗车开到门口。',
    success: '车都分好了，要先走的车也通过了出口。',
    stops: [entrance, entry2, point, redBay, blueBay, stop('finish', 84, 77, '明早出门口', 'flag')],
    vehicles: [team[0], team[1]], roads: [parkingRoads[0], parkingRoads[1], parkingRoads[2], road('queue', 'junction'), road('red', 'finish'), road('blue', 'finish')],
    goal: {kind: 'park', cars: {car: 'finish', blueCar: 'blue'}, visited: [{vehicle: 'car', stop: 'red'}]},
  }, {
    prompt: '这次蓝旗车先出门。先给它留出能转出去的位置。',
    goal: {kind: 'park', cars: {car: 'red', blueCar: 'finish'}, visited: [{vehicle: 'blueCar', stop: 'blue'}]},
  }),
  send('T01', '小车哪里不对劲', 'construction', {
    prompt: '先试一段路。听听和看看哪里需要检查，然后回头修一处。',
    success: '修过的小车开完了试车路。',
    stops: commonTrip, vehicles: [car('entry')], controls: [fix],
    roads: [road('entry', 'junction', {checks: [locked('wheelCheck', '小车轮子不转，回到工作位检查轮子。')]}), straight[1]],
    goal: {kind: 'park', cars: {car: 'finish'}},
  }, {
    prompt: '小车在暗道前停住了。检查后再开过同一段路。',
    stops: [entrance, stop('junction', 49, 48, '暗道', 'lamp'), target], controls: [lightFix],
    roads: [road('entry', 'junction', {checks: [locked('lampCheck', '灯没亮，试试检查车灯。')]}), straight[1]],
  }),
  send('T03', '铺一条车能开过去的路', 'construction', {
    prompt: '转好路块，分别试跑上路和下路。', success: '爱车走完了你接好的道路。',
    stops: [...commonTrip, alternate], vehicles: [car('entry')],
    controls: [roadPart('upper', '上路缺口'), roadPart('lower', '下路缺口')],
    roads: [straight[0], road('junction', 'finish', {checks: [locked('upper', '这块路的开口没对上。')], title: '上路'}),
      road('entry', 'detour'), road('detour', 'finish', {checks: [locked('lower', '下面的路块还没接上。')], title: '下路'})],
    goal: {kind: 'park', cars: {car: 'finish'}},
  }, {
    prompt: '下路变窄了。载货车试跑时要改用宽路。',
    vehicles: [car('entry', 'touring', '宽货车')],
    roads: [straight[0], road('junction', 'finish', {checks: [locked('upper', '上面的路块还没接上。')], title: '宽路'}),
      road('entry', 'detour', {width: 1}), road('detour', 'finish', {checks: [locked('lower', '下面的路块还没接上。')], title: '窄路'})],
  }),
  send('T04', '造辆能过试车场的车', 'construction', {
    prompt: '车要穿过窄门，再越过一个小凸起。试试底盘和轮子。',
    success: '你的车穿过窄门，也爬上了台阶。',
    stops: testStops, vehicles: [car('entry')], controls: [body, wheels], testTrack: 'ramp',
    roads: [road('entry', 'junction', {width: 1}),
      road('junction', 'finish', {checks: [{kind: 'wheel', min: 2, message: '前轮碰到台阶，车底还没抬起来。'}]})],
    goal: {kind: 'park', cars: {car: 'finish'}},
  }, {
    prompt: '这次要转进小弯，还要从横杆下钻过去。',
    success: '你的车转过小弯，也从横杆下钻过去了。',
    testTrack: 'low-bar',
    stops: [testStops[0], {...testStops[1], title: '弯后平台'}, testStops[2]],
    controls: [body, {...wheels, initial: 'tall'}],
    roads: [road('entry', 'junction', {checks: [{kind: 'length', max: 1, message: '车尾碰到弯道内侧了。'}]}),
      road('junction', 'finish', {checks: [{kind: 'clearance', max: 1, message: '车顶碰到横杆了。'}]})],
  }),
  send('H02', '叫伙伴车一起修路', 'delivery', {
    prompt: '送去一块维修板，把停着的爱车接回家。', success: '维修板运到了，爱车可以开回家了。',
    stops: [entrance, entry2, point, service, target], vehicles: [car('entry'), partner('helper', 'queue', '修路伙伴车', 'helper')],
    cargo: [crate('board', '维修板', 'queue', 'finish', 'plank')],
    roads: [road('entry', 'junction'), road('queue', 'service'), road('service', 'junction'),
      road('junction', 'finish', {checks: [only('helper', '这段路只让维修车进去。'), onboard('board')]})],
    goal: {kind: 'cargo', ids: ['board']},
  }, {
    prompt: '维修车的近路封了。从外侧绕过去再交付维修板。',
    stops: [...commonTrip, entry2, service, alternate],
    roads: [road('queue', 'service', {closed: '这里堆了材料，请绕行。'}), road('queue', 'detour'),
      road('detour', 'junction'), road('junction', 'finish', {checks: [only('helper', '这里需要维修车。'), onboard('board')]})],
  }),
  send('H03', '开车做一次养护', 'service', {
    prompt: '两辆车的泥点不一样。把它们开到工位，处理后试试能不能走。',
    success: '两辆车都养护好了。',
    stops: [entrance, entry2, stop('junction', 48, 48, '洗车台', 'shower'), bayA, bayB],
    vehicles: [car('entry', 'touring', '泥地回来的车'), partner('friend', 'queue', '车灯脏的车', 'short')],
    controls: [
      {...switcher('rinse', '清理车轮', '轮胎还有泥', '冲洗车轮', 'shower', 'junction'), vehicle: 'car'},
      {...switcher('glass', '擦亮车灯', '灯上有泥点', '擦亮车灯', 'sponge', 'junction'), vehicle: 'friend'},
    ],
    roads: [road('entry', 'junction'), road('queue', 'junction'),
      road('junction', 'a', {checks: [only('car', '这个出口留给刚洗完轮胎的车。'), locked('rinse', '轮胎还有泥，停在台边冲一冲。')]}),
      road('junction', 'b', {checks: [only('friend', '这个暗道是给试车灯的车。'), locked('glass', '灯光照不清暗道，擦一擦车灯。')]})],
    goal: {kind: 'park', cars: {car: 'a', friend: 'b'}},
  }, {
    prompt: '试车出口换到另一边。洗好后要转过工位外的弯道。',
    stops: [entrance, entry2, stop('junction', 48, 48, '洗车台', 'shower'), alternate, bayA, bayB],
    roads: [road('entry', 'junction'), road('queue', 'junction'), road('junction', 'detour'),
      road('detour', 'a', {checks: [only('car', '这个出口留给洗轮胎的车。'), locked('rinse', '先冲洗车轮。')]}),
      road('junction', 'b', {checks: [only('friend', '这里要试车灯。'), locked('glass', '车灯还没擦亮。')]})],
  }),
  send('S01', '给同一辆小车换底座', 'science', {
    prompt: '同样推力，先试车轮底座，再试平滑底座。看小车停在哪里。',
    success: '两种底座的停点都留下了。',
    stops: [entrance, target], roads: [], vehicles: [car('entry')], controls: [
      control('surface', '斜面', 'wood', [choice('wood', '木面', 'road', 2)]),
      control('push', '推力', 'same', [choice('same', '用同样的力', 'hand', 6)]),
      control('base', '底座', 'wheel', [choice('wheel', '车轮底座', 'wheel', 3), choice('flat', '平滑底座', 'plank', 1)]),
    ],
    experiment: {surface: 'surface', push: 'push', condition: 'base'}, goal: {kind: 'compare', count: 2, vary: 'condition'},
  }, {
    prompt: '换成粗糙的斜面。仍用同样的力再试两个底座。',
    controls: [
      control('surface', '斜面', 'rough', [choice('rough', '粗糙斜面', 'road', 3)]),
      control('push', '推力', 'same', [choice('same', '用同样的力', 'hand', 6)]),
      control('base', '底座', 'flat', [choice('wheel', '车轮底座', 'wheel', 3), choice('flat', '平滑底座', 'plank', 1)]),
    ],
  }),
  send('S02', '用车灯照出这条路', 'science', {
    prompt: '灯照着同一只路牌。试着换个停车距离，看看影子到了哪里。',
    success: '你留下了两条可以比较的影子。',
    stops: [entrance, target], roads: [], vehicles: [car('entry')], controls: [
      control('angle', '灯束方向', 'ahead', [choice('ahead', '朝正前方照', 'lamp', 2)]),
      control('distance', '小车停在哪里', 'close', [choice('close', '靠近路牌', 'car', 8), choice('far', '离路牌远一点', 'road', 4)]),
    ],
    experiment: {surface: 'angle', push: 'distance', lamp: true}, goal: {kind: 'compare', count: 2, vary: 'push'},
  }, {
    prompt: '固定车的距离，只换两个照射方向。影子会变吗？',
    controls: [
      control('angle', '灯束方向', 'ahead', [choice('ahead', '朝正前方照', 'lamp', 2), choice('side', '侧一点照', 'arrow', 4)]),
      control('distance', '小车停在哪里', 'close', [choice('close', '靠近路牌', 'car', 12)]),
    ],
    goal: {kind: 'compare', count: 2, vary: 'surface'},
  }),
  send('S03', '把干燥的礼物送到', 'delivery', {
    prompt: '礼物怕雨，可以把盖子合上，也可以走遮雨路。',
    success: '打开箱子看看，礼物还是干的。',
    stops: [entrance, stop('junction', 49, 48, '雨道', 'rain'), alternate, target],
    vehicles: [car('entry')],
    controls: [control('cover', '货箱盖', 'open', [choice('open', '敞开货箱', 'box'), choice('closed', '盖紧货箱', 'shield')])],
    cargo: [crate('gift', '礼物', 'entry', 'finish', 'box')],
    roads: [road('entry', 'junction', {wet: true, title: '淋雨近路'}), road('junction', 'finish', {wet: true}),
      road('entry', 'detour', {title: '棚下绕路'}), road('detour', 'finish')],
    goal: {kind: 'cargo', ids: ['gift'], dry: true},
  }, {
    prompt: '遮雨路在修，看看怎样才能不让礼物淋湿。',
    roads: [road('entry', 'junction', {wet: true}), road('junction', 'finish', {wet: true}),
      road('entry', 'detour', {closed: '遮雨棚在修，试试盖上货箱再走。'}), road('detour', 'finish')],
  }),
  send('L01', '装好一家人的出游车', 'delivery', {
    prompt: '接上乘客，装好水、扣安全带，再去公园。',
    success: '乘客、水和爱车都到公园了。',
    stops: commonTrip, vehicles: [car('entry', 'touring', '旅行车')],
    cargo: [guest, crate('water', '水', 'entry', 'finish', 'water')],
    controls: [door, switcher('belt', '安全带', '没扣好', '扣好安全带', 'seat')],
    roads: [road('entry', 'junction', {checks: [needs('door', 'closed', '先把车门关上。'),
      locked('belt', '小车等着安全带扣好。'), onboard('guest', '朋友还没上车。'), onboard('water', '带上水再出发。')]}), straight[1]],
    goal: {kind: 'cargo', ids: ['guest', 'water']},
  }, {
    prompt: '多了一位旅行乘客，两个人都要坐稳再出发。',
    cargo: [guest, {...guest, id: 'guest2', title: '第二位朋友'}, crate('water', '水', 'entry', 'finish', 'water')],
    roads: [road('entry', 'junction', {checks: [needs('door', 'closed', '先关车门。'),
      locked('belt', '先扣好安全带。'), onboard('guest', '第一位朋友还没有上车。'),
      onboard('guest2', '第二位朋友还没有上车。'), onboard('water')]}), straight[1]],
    goal: {kind: 'cargo', ids: ['guest', 'guest2', 'water']},
  }),
  send('C02', '导演一段送货短片', 'delivery', {
    prompt: '按装货、出发、到站、卸货的先后演一遍。',
    success: '送货短片的动作都演完了。',
    stops: commonTrip, vehicles: [car('entry')],
    cargo: [crate('bag', '背包', 'entry', 'finish', 'bag')],
    roads: [road('entry', 'junction', {checks: [onboard('bag', '车要先装背包，再出发。')]}), straight[1]],
    goal: {kind: 'cargo', ids: ['bag']},
  }, {
    prompt: '这次有两个停靠点，背包要先交给工作台，再把水带去公园。',
    stops: [...commonTrip, service],
    vehicles: [car('entry', 'touring', '送货车')],
    cargo: [crate('bag', '背包', 'entry', 'service', 'bag'), crate('water', '水', 'service', 'finish', 'water')],
    roads: [road('entry', 'service', {checks: [onboard('bag')]}), road('service', 'junction'),
      road('junction', 'finish', {checks: [onboard('water', '把换到的水装上，再拍下一幕。')]})],
    goal: {kind: 'cargo', ids: ['bag', 'water']},
  }),
  send('C03', '让爱车续演下一幕', 'creation', {
    prompt: '装上故事的道具，开去公园或工坊。道具会留在开到下一幕的车上。',
    success: '你演出了自己的下一幕。',
    stops: [entrance, stop('finish', 85, 29, '公园场景', 'tree'), stop('detour', 83, 77, '工坊场景', 'tool'), point],
    roads: [road('entry', 'junction', {checks: [onboard('prop', '先把道具装进车里。')]}),
      road('junction', 'finish', {title: '去公园'}), road('junction', 'detour', {title: '去工坊'})],
    vehicles: [car('entry')], cargo: [crate('prop', '故事道具', 'entry', undefined, 'book')],
    controls: [inkControl], goal: {kind: 'create', minRuns: 1},
  }, {
    prompt: '加入一辆伙伴车。看看哪辆车会先带道具到另一幕。',
    stops: [entrance, entry2, stop('finish', 85, 29, '公园场景', 'tree'),
      stop('detour', 83, 77, '工坊场景', 'tool'), point],
    roads: [road('queue', 'entry'), road('entry', 'junction', {checks: [onboard('prop', '先把道具交给要发车的车。')]}),
      road('junction', 'finish', {title: '去公园'}), road('junction', 'detour', {title: '去工坊'})],
    vehicles: [car('entry'), partner('friend', 'queue', '故事伙伴车', 'short')],
    goal: {kind: 'create', minRuns: 2},
  }),
  send('A01', '给试驾的小车拍海报', 'creation', {
    prompt: '从你选的方向开上拍摄位，再按相机拍海报。',
    success: '海报的车辆和拍摄路线都留下来了。',
    stops: [entrance, point, stop('finish', 84, 46, '拍摄位', 'camera'), alternate],
    roads: [road('entry', 'junction'), road('junction', 'finish', {title: '从展门进场'}),
      road('entry', 'detour'), road('detour', 'finish', {title: '从树荫进场'})],
    vehicles: [car('entry')], controls: [inkControl, switcher('camera', '相机', '再等等', '拍下这辆车', 'camera', 'finish')],
    goal: {kind: 'create', minRuns: 1, conditions: [{control: 'camera', equals: 'on'}]},
  }, {
    prompt: '拍摄台挪到树荫里，试着从另一个方向停进去。',
    stops: [entrance, point, stop('finish', 84, 77, '树荫拍摄位', 'camera'), stop('detour', 54, 77, '车身侧面', 'car')],
    roads: [road('entry', 'junction'), road('junction', 'finish', {closed: '光线照不到，试试从树荫进场。'}),
      road('entry', 'detour'), road('detour', 'finish', {title: '从树荫进场'})],
  }),
  send('D01', '给第一辆车留一条回来的路', 'dispatch', {
    prompt: '开进院子，再找到一条车能开回来的路。看一下箭头。',
    success: '车进了院子，也顺利回到了出发点。',
    stops: [...commonTrip, alternate], vehicles: [car('entry')],
    roads: [road('entry', 'junction', {oneWay: true, title: '单向进场路'}), road('junction', 'finish', {oneWay: true}),
      road('finish', 'detour', {oneWay: true, title: '返程通道'}), road('detour', 'entry', {oneWay: true})],
    goal: {kind: 'park', cars: {car: 'entry'}, visited: [{vehicle: 'car', stop: 'finish'}]},
  }, {
    prompt: '回车道变向了，先走另一侧，再找方向开回去。',
    roads: [road('entry', 'detour', {oneWay: true, title: '单向进场路'}), road('detour', 'finish', {oneWay: true}),
      road('finish', 'junction', {oneWay: true, title: '返程通道'}), road('junction', 'entry', {oneWay: true})],
  }),
  send('D02', '给长车留一处卸货位', 'dispatch', {
    prompt: '把长车的箱子送到卸货位，再从出口开走。别挡住转弯区。',
    success: '长车卸了货，出口也还通着。',
    stops: [entrance, entry2, point, stop('a', 85, 22, '长车卸货位', 'box', 2), bayB, stop('finish', 49, 78, '出口', 'flag')],
    roads: [road('entry', 'junction'), road('queue', 'junction'), road('junction', 'a'), road('a', 'finish'),
      road('junction', 'b', {width: 1})],
    vehicles: [car('entry'), partner('long', 'queue', '送货长车')],
    cargo: [crate('crate', '货箱', 'queue', 'a')],
    goal: {kind: 'all', goals: [{kind: 'cargo', ids: ['crate']}, {kind: 'park', cars: {car: 'b', long: 'finish'}}]},
  }, {
    prompt: '箱子要从另一边卸，长车转进停靠带之后再去出口。',
    stops: [entrance, entry2, point, stop('a', 85, 78, '后门卸货位', 'box', 2), bayB,
      stop('finish', 48, 23, '出站口', 'flag')],
    roads: [road('entry', 'junction'), road('queue', 'junction'), road('junction', 'a'), road('a', 'finish'),
      road('junction', 'b', {width: 1})],
  }),
  send('D03', '施工时两拨车都要到站', 'dispatch', {
    prompt: '中间封路。让两辆车分别从能走的路到站，再返回起点。',
    success: '车辆绕过施工，完成了来回两趟。',
    stops: [entrance, entry2, point, alternate, service, bayA, bayC],
    vehicles: [car('entry'), partner('long', 'queue', '长车')],
    roads: [road('entry', 'junction', {closed: '这里在施工，走侧路。'}), road('junction', 'a'),
      road('entry', 'detour'), road('detour', 'c'), road('queue', 'service'), road('service', 'a'),
      road('detour', 'service')],
    goal: {kind: 'park', cars: {car: 'entry', long: 'queue'}, visited: [{vehicle: 'car', stop: 'c'}, {vehicle: 'long', stop: 'a'}]},
  }, {
    prompt: '上面也要修路了。注意什么时候让一辆车先离开会车点。',
    roads: [road('entry', 'junction', {closed: '中间在修路。'}), road('junction', 'a'),
      road('entry', 'detour'), road('detour', 'c'), road('queue', 'service'),
      road('service', 'a', {closed: '上路临时关闭，绕施工区走。'}), road('detour', 'service'), road('detour', 'junction')],
  }),
];
