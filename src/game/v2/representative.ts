import {boards, car, choice, control, crate, needs, partner, road, stop, type Mission} from './mission-spec';
import type {Scenario} from './rules';

const start = stop('start', 15, 50, '出发点', 'flag');
const end = stop('end', 85, 50, '目的地', 'home');
const shortGate = stop('gate', 50, 50, '窄门', 'garage');
const wideGate = stop('wide', 50, 79, '宽门', 'garage');
const deliveryRoads = [
  road('start', 'gate', {width: 1, title: '窄门近路'}), road('gate', 'end', {width: 1}),
  road('start', 'wide', {title: '宽门绕行'}), road('wide', 'end'),
];
const loadPoint = stop('start', 15, 50, '取货处', 'box');
const deliverPoint = stop('end', 85, 50, '公园', 'tree');
const waiting = stop('wait', 15, 79, '候车处', 'parking');
const delivery: Scenario = {
  id: 'base', prompt: '两件包裹要送去公园。挑辆车，看看走哪条路。', success: '两件包裹都送到公园了！',
  stops: [loadPoint, shortGate, wideGate, deliverPoint, waiting],
  roads: [...deliveryRoads, road('wait', 'start')],
  vehicles: [car('start'), partner('wagon', 'wait', '旅行车')],
  cargo: [crate('apple', '果篮', 'start', 'end', 'box'), crate('blanket', '野餐包', 'start', 'end', 'bag')],
  goal: {kind: 'cargo', ids: ['apple', 'blanket']},
};

const laneCenter = stop('center', 50, 50, '会车路口', 'road');
const leftBay = stop('leftBay', 15, 20, '左侧车位', 'parking', 2);
const rightBay = stop('rightBay', 85, 20, '右侧车位', 'parking', 2);
const pullout = stop('pullout', 50, 81, '避让位', 'parking', 2);
const dispatch: Scenario = {
  id: 'base', prompt: '两辆车要去相反方向。先找一处地方让行。', success: '两辆车都通过了窄路！',
  stops: [start, laneCenter, end, leftBay, rightBay, pullout],
  roads: [road('start', 'center'), road('center', 'end'), road('start', 'leftBay'),
    road('end', 'rightBay'), road('center', 'pullout')],
  vehicles: [car('start'), partner('long', 'end', '长车')],
  goal: {kind: 'park', cars: {car: 'rightBay', long: 'leftBay'}},
};

const river = stop('river', 50, 50, '桥头', 'bridge');
const bridge: Scenario = {
  id: 'base', prompt: '让运货车过河。桥板要够长，还得托住车上的货。', success: '运货车过桥，积木安全送到了！',
  stops: [stop('start', 15, 50, '取货处', 'box'), river, stop('end', 85, 50, '对岸工地', 'tool')],
  roads: [road('start', 'river'), road('river', 'end', {title: '河上的桥', checks: [
    {kind: 'span', min: 4, message: '桥板没搭到对岸。试试更长的板。'},
    {kind: 'load', capacity: 0, message: '桥板被货压弯了。可以加支点、换梁或分两趟运。'},
  ]})],
  vehicles: [car('start', 'touring', '运货车')],
  cargo: [crate('block1', '积木一', 'start', 'end'), crate('block2', '积木二', 'start', 'end'), crate('block3', '积木三', 'start', 'end')],
  controls: [
    control('span', '搭多长的板', 'short', [choice('short', '三格桥板', 'plank', 3), choice('long', '四格桥板', 'plank', 4), choice('extra', '五格桥板', 'plank', 5)]),
    control('strength', '选桥梁', 'light', [choice('light', '轻梁', 'plank', 2), choice('strong', '强梁', 'bridge', 3)]),
    control('support', '桥下支点', 'none', [choice('none', '无中撑', 'minus', 0), choice('prop', '加中撑', 'plus', 1)]),
  ],
  goal: {kind: 'cargo', ids: ['block1', 'block2', 'block3']},
};

export const surfaceControl = control('surface', '路面', 'smooth', [
  choice('smooth', '光滑路面', 'road', 1),
  choice('rough', '粗糙路面', 'road', 2),
]);
const pushControl = control('push', '推力', 'medium', [
  choice('weak', '轻轻推', 'hand', 4), choice('medium', '推一下', 'hand', 8), choice('strong', '用力推', 'hand', 12),
]);
const science: Scenario = {
  id: 'base', prompt: '同一辆小车分别开上两种路面，看看停在哪里。', success: '两个停点都留下了。还可以再试一次。',
  stops: [stop('start', 15, 50, '同一起点', 'flag'), stop('end', 85, 50, '停点尺', 'flag')],
  roads: [], vehicles: [car('start')], controls: [surfaceControl, pushControl],
  experiment: {surface: 'surface', push: 'push'},
  goal: {kind: 'compare', count: 2, vary: 'surface'},
};

const safety = stop('safe', 84, 48, '安全停车带', 'parking', 2);
const mud = stop('mud', 50, 49, '泥地', 'rain');
const hook = stop('hook', 51, 76, '接应位', 'tool');
const rescue: Scenario = {
  id: 'base', prompt: '爱车的轮子卡住了。试试在轮下铺垫，或叫伙伴车帮忙。', success: '爱车回到安全停车带了！',
  stops: [stop('yard', 16, 76, '救援车库', 'garage'), mud, hook, safety],
  roads: [road('yard', 'hook'), road('mud', 'safe', {checks: [needs('mat', 'under', '车轮还陷在泥里。把垫铺到轮子下面。')]})],
  vehicles: [car('mud'), partner('tow', 'yard', '伙伴救援车', 'helper')],
  controls: [control('mat', '防滑垫放哪里', 'away', [choice('away', '放在旁边', 'plank'), choice('under', '铺在车轮下', 'wheel')], 'mud')],
  rescue: {vehicle: 'car', helper: 'tow', from: 'hook', to: 'safe', grip: 'mud'},
  goal: {kind: 'rescue', vehicle: 'car', stop: 'safe'},
};

export const inkControl = control('ink', '轮印颜色', '#375a46', [
  choice('#375a46', '森林绿', 'leaf'), choice('#ad552f', '橘棕', 'sun'), choice('#375c9e', '海水蓝', 'blue'),
]);
const treadControl = control('tread', '轮胎图案', 'stripe', [
  choice('stripe', '条纹轮胎', 'wheel'), choice('circle', '圆点轮胎', 'wheel'),
]);
const creation: Scenario = {
  id: 'base', prompt: '给爱车换个轮胎样式，开过画纸。每一段都会留下轮印。', success: '轮印已经画出来了。可以保存，也可以继续画。',
  stops: [start, stop('north', 48, 21, '上方画纸', 'palette'), end, stop('south', 50, 80, '下方画纸', 'palette')],
  roads: [road('start', 'north'), road('north', 'end'), road('start', 'south'), road('south', 'end')],
  vehicles: [car('start')], controls: [inkControl, treadControl], goal: {kind: 'create', minRuns: 1}, freeDraw: true,
};

export const representativeMissions: readonly Mission[] = [
  {id: 'H01', activityId: 'H01', name: '把包裹送到公园', family: 'delivery', scenarios: boards(delivery, {
    prompt: '公园换了入口。旅行车要绕过施工路段，短车还有一条近路。',
    roads: [...deliveryRoads.slice(0, 3),
      road('wide', 'end', {closed: '宽门前在施工，看看另一侧的新入口。'}),
      road('wide', 'hill'), road('hill', 'end'), road('wait', 'start')],
    stops: [...delivery.stops, stop('hill', 79, 79, '新入口', 'tree')],
  })},
  {id: 'M01', activityId: 'M01', name: '两辆车都要回家', family: 'dispatch', scenarios: boards(dispatch, {
    prompt: '避让位变窄了。先安排短车进去，再让长车走。',
    stops: dispatch.stops.map(node => node.id === 'pullout' ? {...node, bay: 1} : node),
  })},
  {id: 'T02', activityId: 'T02', name: '让运货车过桥', family: 'construction', scenarios: boards(bridge, {
    prompt: '换一条更宽的河。试试需要几格长的板，三件货能一起过吗？',
    roads: [bridge.roads[0], {...bridge.roads[1], checks: [{kind: 'span', min: 5, message: '新河段更宽。试试五格长的板。'}, bridge.roads[1].checks![1]]}],
  })},
  {id: 'P01', activityId: 'P01', name: '看看小车停在哪里', family: 'science', scenarios: boards(science, {
    prompt: '这次固定路面，改推力做两次。看两次会不会停在同一个地方。',
    controls: [control('surface', '路面', 'rough', [choice('rough', '粗糙路面', 'road', 2)]), pushControl],
    goal: {kind: 'compare', count: 2, vary: 'push'},
  })},
  {id: 'L02', activityId: 'L02', name: '小镇救援出动', family: 'service', scenarios: boards(rescue, {
    prompt: '泥地变深，防滑垫太短了。看看救援车能从哪一侧接应。',
    roads: [road('yard', 'gate'), road('gate', 'hook'),
      road('mud', 'safe', {closed: '短垫够不到前轮。试试请伙伴车帮忙。'})],
    stops: [...rescue.stops, stop('gate', 18, 45, '救援绕道', 'road')],
  })},
  {id: 'A02', activityId: 'A02', name: '开车画一张轮印图', family: 'creation', scenarios: boards(creation, {
    prompt: '有第二辆车能加入。试试两种轮印接出一幅画。',
    stops: [...creation.stops, stop('friend', 15, 79, '伙伴出发点', 'flag')],
    vehicles: [car('start'), partner('friend', 'friend', '画画伙伴车', 'short')],
    roads: [...creation.roads, road('friend', 'south')],
    goal: {kind: 'create', minRuns: 2},
  })},
];
