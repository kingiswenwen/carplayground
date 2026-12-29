import type {ToyId} from '../playroom/shelf';

type Choice = [label: string, ...pictures: string[]];
export type Puzzle = {
  pictures: string[];
  question: string;
  answer: Choice;
  alternatives: [Choice] | [Choice, Choice];
  hint: string;
  reason: string;
};

// Each picture row is read from left to right. The spoken question also
// describes the information needed to solve the puzzle without seeing it.
export const puzzles: Record<ToyId, Puzzle> = {
  creek: {
    pictures: ['car'],
    question: '小车要过河，什么能连起两岸？',
    answer: ['小桥', 'bridge'],
    alternatives: [['车库', 'garage']],
    hint: '找一条能从河这边走到那边的路。',
    reason: '桥面连着两岸，小车就有路走啦。',
  },
  H03: {
    pictures: ['car', 'bubbles'],
    question: '小车满身泡泡，拿什么冲干净？',
    answer: ['花洒', 'shower'],
    alternatives: [['海绵', 'sponge']],
    hint: '海绵搓出泡泡，哪里能喷水呢？',
    reason: '花洒喷出水，把泡泡冲走啦。',
  },
  E01: {
    pictures: ['flag', 'star'],
    question: '旗子上有星星，找一颗一样的。',
    answer: ['星星', 'star'],
    alternatives: [['树叶', 'leaf']],
    hint: '找一找，谁有五个尖尖角？',
    reason: '两颗星星都有五个尖尖角。',
  },
  M01: {
    pictures: ['car', 'leaf'],
    question: '叶子小车要回家，找哪扇门？',
    answer: ['叶子门', 'leaf'],
    alternatives: [['星星门', 'star']],
    hint: '看看小车的图案，叶子上有细细的线。',
    reason: '小车和门上的叶子配成了一对。',
  },
  M02: {
    pictures: ['car', 'car', 'car'],
    question: '三辆车，一辆一格，要画几格？',
    answer: ['三格', 'parking', 'parking', 'parking'],
    alternatives: [['两格', 'parking', 'parking']],
    hint: '点着小车数一数，一、二……',
    reason: '三辆车，三个车位，刚刚好。',
  },
  T01: {
    pictures: ['car', 'tool'],
    question: '小车缺了一个轮子，装上哪个？',
    answer: ['轮胎', 'wheel'],
    alternatives: [['木板', 'plank']],
    hint: '找一个圆圆的、能滚起来的东西。',
    reason: '轮胎圆滚滚，装好就能转起来。',
  },
  E02: {
    pictures: ['car'],
    question: '接小兔上车，请它坐哪里？',
    answer: ['座椅', 'seat'],
    alternatives: [['纸箱', 'box']],
    hint: '找一找，哪里有软软的靠背？',
    reason: '座椅有坐垫，还有靠背。',
  },
  C03: {
    pictures: ['car', 'heart'],
    question: '想带长脖子的玩具出游，选谁呢？',
    answer: ['小恐龙', 'dinosaur'],
    alternatives: [['小熊', 'bear']],
    hint: '看看谁的脑袋离肚子更远。',
    reason: '这只恐龙的长脖子把头举得高高的。',
  },
  A02: {
    pictures: ['wheel', 'blue'],
    question: '想印蓝色的轮印，蘸哪种颜色？',
    answer: ['蓝色', 'blue'],
    alternatives: [['红色', 'red']],
    hint: '找一找，哪个色块和轮子旁的一样？',
    reason: '轮子蘸了蓝颜料，就留下蓝色的印子。',
  },
  E03: {
    pictures: ['signal', 'car'],
    question: '小鸭还在路中间，小车怎么办？',
    answer: ['停下等一等', 'stop'],
    alternatives: [['往前开', 'arrow']],
    hint: '小鸭还没走到对面，给它留条路吧。',
    reason: '等最后一只小鸭走过去，再让小车走。',
  },

  M03: {
    pictures: ['garage', 'garage-small'],
    question: '有大、小两个车库。长车只进得了大车库，小车停哪儿？',
    answer: ['小车库', 'garage-small'],
    alternatives: [['大车库', 'garage']],
    hint: '小车要是占了大车库，长车还能去哪儿？',
    reason: '小车进小库，长车就有大库可用。',
  },
  L03: {
    pictures: ['moon', 'star', 'leaf'],
    question: '星星车和叶子车都要回家。叶子车进库了，还差谁？',
    answer: ['星星车', 'star'],
    alternatives: [['叶子车', 'leaf']],
    hint: '叶子门的灯已经亮了。再看另一扇门。',
    reason: '叶子车已到家，再送星星车，两盏灯就全亮了。',
  },
  M04: {
    pictures: ['flag', 'flag', 'flag'],
    question: '三辆彩车排队，开走两辆，还剩几辆？',
    answer: ['一辆', 'car'],
    alternatives: [['两辆', 'car', 'car']],
    hint: '每辆车都有一面旗。用手遮住两面看看。',
    reason: '三辆开走两辆，队尾还剩一辆。',
  },
  T04: {
    pictures: ['wheel', 'tool', 'wheel'],
    question: '两只大轮子只装好一只，下一步做什么？',
    answer: ['装另一只', 'wheel'],
    alternatives: [['马上试跑', 'car']],
    hint: '看看车轴，还有一个位置空着呢。',
    reason: '装满两个空位，车子才能放下来试跑。',
  },
  C02: {
    pictures: ['box', 'help', 'home'],
    question: '先装蛋糕，最后卸蛋糕。中间还要做什么？',
    answer: ['开到朋友家', 'car'],
    alternatives: [['再装一遍', 'box']],
    hint: '蛋糕在车上，朋友还在家里等。',
    reason: '先装车，再送到朋友家，最后才卸下来。',
  },
  H01: {
    pictures: ['bag', 'ball'],
    question: '野餐只带苹果和背包。苹果已上车，最后一格装什么？',
    answer: ['背包', 'bag'],
    alternatives: [['彩球', 'ball']],
    hint: '念念清单，划掉已经装好的苹果。',
    reason: '苹果占一格，背包占一格，清单就齐了。',
  },
  L01: {
    pictures: ['sun', 'tree'],
    question: '小兔走累了，想喝水。出发时带什么最有用？',
    answer: ['装满水的水壶', 'water'],
    alternatives: [['遮阳帽', 'cap']],
    hint: '帽子能挡太阳，谁能装水呢？',
    reason: '先装好水，路上口渴就有水喝。',
  },
  L02: {
    pictures: ['tool', 'car'],
    question: '拖钩挂好了，绳子还松松的。怎么让小车动起来？',
    answer: ['慢慢拉紧', 'arrow'],
    alternatives: [['把钩子摘下', 'tool']],
    hint: '想想拔河时，绳子是弯的还是直的？',
    reason: '绳子先绷直，再拉，力气就传给小车了。',
  },
  A01: {
    pictures: ['flower', 'star', 'flower', 'star', 'help'],
    question: '花、星星、花、星星。照这样排，下一个是什么？',
    answer: ['花朵', 'flower'],
    alternatives: [['星星', 'star']],
    hint: '把花和星星看成一组，每组谁排在前面？',
    reason: '每组都是花在前，星在后。新一组从花开始。',
  },
  C01: {
    pictures: ['leaf', 'flower', 'leaf'],
    question: '一朵花配两片叶子。两朵花要配几片叶子？',
    answer: ['四片', 'leaf', 'leaf', 'leaf', 'leaf'],
    alternatives: [['三片', 'leaf', 'leaf', 'leaf']],
    hint: '先给第一朵花两片，再给第二朵两片。',
    reason: '两片加两片，合起来是四片。',
  },

  T02: {
    pictures: ['plank', 'star', 'plank'],
    question: '星星在中间，太阳在叶子左边。三块板怎么排？',
    answer: ['太阳、星、叶', 'sun', 'star', 'leaf'],
    alternatives: [['星、太阳、叶', 'star', 'sun', 'leaf'], ['叶、星、太阳', 'leaf', 'star', 'sun']],
    hint: '先把中间留给星星，左右两边再比一比。',
    reason: '左边是太阳，中间是星星，右边就是叶子。',
  },
  H02: {
    pictures: ['plank', 'plank', 'plank'],
    question: '桥有三格，铺了两块板，又拿走一块。还缺几块？',
    answer: ['两块', 'plank', 'plank'],
    alternatives: [['一块', 'plank'], ['三块', 'plank', 'plank', 'plank']],
    hint: '先算一算，拿走以后还铺着几块？',
    reason: '两块拿走一块，只剩一块。三格里还有两格空着。',
  },
  T03: {
    pictures: ['up'],
    question: '箭头朝上。每次顺时针转四分之一圈，转两次朝哪儿？',
    answer: ['朝下', 'down'],
    alternatives: [['朝右', 'arrow'], ['朝左', 'left']],
    hint: '像钟表指针一样，第一次从上转到右。',
    reason: '先向右，再向下。两次刚好转了半圈。',
  },
  S03: {
    pictures: ['rain', 'paper'],
    question: '车停在雨里。要让彩纸从装车起就不被雨淋，怎么做？',
    answer: ['撑伞、装纸、走', 'umbrella', 'paper', 'car'],
    alternatives: [['装纸、撑伞、走', 'paper', 'umbrella', 'car'], ['装纸、走、撑伞', 'paper', 'car', 'umbrella']],
    hint: '把纸放上车的那一刻，车上得有什么？',
    reason: '先撑伞，纸一上车就有遮挡。装好才能出发。',
  },
  S01: {
    pictures: ['car', 'flag', 'flag'],
    question: '弹簧拉得更远，车会停得更远吗？怎样试两次来比较？',
    answer: ['只改拉的距离', 'arrow'],
    alternatives: [['只换路面', 'road'], ['两样都改', 'arrow', 'road']],
    hint: '如果连路面也换了，你能分清是谁起作用吗？',
    reason: '同一辆车、同一路面，只改拉的距离，才能单独比较它的影响。',
  },
  P01: {
    pictures: ['car', 'flag'],
    question: '同样的拉法，小车在沙地停得更近。哪一段变短了？',
    answer: ['落地后滑行', 'road'],
    alternatives: [['拉弹簧', 'arrow'], ['空中飞行', 'cloud']],
    hint: '车轮在哪一刻才碰到沙地？',
    reason: '小镇里，两次飞得一样远。碰到沙地后，小车更快停下来。',
  },
  S02: {
    pictures: ['tree', 'tree', 'tree'],
    question: '三棵树各藏一位朋友。兔在最左，熊在鸭右边。鸭在哪儿？',
    answer: ['中间', 'tree'],
    alternatives: [['最左', 'left'], ['最右', 'arrow']],
    hint: '左边已经有兔子，剩下两棵树谁更靠右？',
    reason: '从左到右是兔、鸭、熊。先照中间就能找到小鸭。',
  },
  D01: {
    pictures: ['signal', 'car'],
    question: '三只小鸭先过街，每轮最多过两只。小车单独走，最早第几轮？',
    answer: ['第三轮'],
    alternatives: [['第二轮'], ['第四轮']],
    hint: '第一轮过两只，小鸭还要占几轮？',
    reason: '第一轮两只，第二轮最后一只，第三轮才轮到车。',
  },
  D02: {
    pictures: ['garage', 'garage-small'],
    question: '一长一短两个车位，每轮清空。三辆长车和一辆短车，最少停几轮？',
    answer: ['三轮'],
    alternatives: [['两轮'], ['四轮']],
    hint: '长车只能进长车位。每轮能停几辆长车？',
    reason: '每轮只能停一辆长车。短车同时停进短车位，三轮就够。',
  },
  D03: {
    pictures: ['home', 'bridge', 'car', 'car'],
    question: '两辆车困在桥对面。拖车从家出发，一次拖一辆回家，至少过桥几次？',
    answer: ['四次'],
    alternatives: [['两次'], ['三次']],
    hint: '去接车也要过桥。接第一辆要过几次？',
    reason: '空车去、拖车回，一趟过桥两次。跑两趟就是四次。',
  },
};

// Rotate whole choices only once per visit. Retrying or re-reading a clue
// must never move the answers under a child's finger.
export function choicesFor(puzzle: Puzzle, first: number) {
  const choices = [puzzle.answer, ...puzzle.alternatives];
  return [...choices.slice(first), ...choices.slice(0, first)];
}
