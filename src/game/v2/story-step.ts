import type {StepLine} from '../../domain/voice-lines';
import type {Command, Path, Scenario, Snapshot} from './rules';

export type StepChoice = {
  label: string;
  symbol: string;
  command: Command;
  emphasized?: boolean;
  destination?: string;
  value?: number;
  shape?: 'length' | 'tread' | 'body' | 'road';
};
export type StoryStep = {
  line: StepLine;
  title: string;
  choices: StepChoice[];
  target?: string;
  vehicle?: string;
};

export function describeStoryStep(
  scenario: Scenario, snapshot: Snapshot, command: Command | null | undefined,
  routes: Path[], routeTitle: (path: Path) => string, vehicle: string,
): StoryStep | undefined {
  const getStop = (id: string) => scenario.stops.find(item => item.id === id)!;
  if (routes.length) return {
    line: 'route', title: '选一条路',
    choices: routes.map(path => ({
      label: routeTitle(path), symbol: getStop(path.stops[1]).symbol,
      emphasized: command?.kind === 'drive' && command.path.roads.join('/') === path.roads.join('/'),
      command: {kind:'drive', vehicle, path},
    })),
  };
  if (!command) return;
  const driver = command.vehicle;
  switch (command.kind) {
    case 'load':
    case 'unload': {
      const item = scenario.cargo!.find(cargo => cargo.id === command.cargo)!;
      const label = item.passenger ? `请${item.title}${command.kind === 'load' ? '上车' : '下车'}`
        : `${command.kind === 'load' ? '装上' : '卸下'}${item.title}`;
      return {line: command.kind, title: command.kind === 'load' ? '装上车' : '放下来',
        target: snapshot.cars[driver], vehicle: driver, choices: [{label, symbol: item.symbol, command}]};
    }
    case 'choose': {
      const control = scenario.controls!.find(item => item.id === command.control)!;
      const shape = control.id === 'span' ? 'length' : control.id === 'wheels' ? 'tread' : control.id === 'body' ? 'body'
        : ['upper', 'lower'].includes(control.id) ? 'road' : undefined;
      const camera = control.id === 'camera';
      return {
        line: camera ? 'test' : 'choose', title: camera ? '拍一张照片' : control.title,
        target: control.stop, vehicle: driver,
        choices: control.options.filter(option => !camera || option.id === command.choice).map(option => ({
          label: option.title, symbol: option.symbol,
          command: {...command, choice: option.id},
          emphasized: option.id === command.choice,
          value: shape === 'tread' ? (option.axle ? 3 : option.value)
            : shape === 'road' ? Number(option.id === 'on') : option.value,
          shape,
        })),
      };
    }
    case 'drive': {
      const target = getStop(command.path.stops.at(-1)!);
      const lastStroke = scenario.freeDraw && [...snapshot.runs].reverse().find(run => run.vehicle === driver)?.points?.at(-1);
      const stop = lastStroke && Math.hypot(lastStroke.x - target.x / 100, lastStroke.y - target.y / 100) < .012
        ? scenario.stops.find(item => Math.hypot(lastStroke.x - item.x / 100, lastStroke.y - item.y / 100) > .08) ?? target
        : target;
      return scenario.testTrack
        ? {line: 'test', title: '开一趟试试', vehicle: driver, choices: [{label: '试跑', symbol: 'play', command}]}
        : {line: 'drive', title: scenario.freeDraw ? '让轮子画一笔' : '小车开到这里',
          target: stop.id, vehicle: driver, choices: [{label: stop.title, symbol: stop.symbol, command, destination: stop.id}]};
    }
    case 'test':
      return {line: 'test', title: scenario.experiment?.lamp ? '看看影子' : '试一次', vehicle: driver,
        choices: [{label: scenario.experiment?.lamp ? '打开车灯试一试' : '放开小车', symbol: scenario.experiment?.lamp ? 'lamp' : 'play', command}]};
    case 'tow':
      return {line: 'tow', title: '让伙伴来帮忙', target: snapshot.cars[driver], vehicle: driver,
        choices: [{label: '帮爱车脱困', symbol: 'tool', command}]};
    case 'stroke':
      return;
  }
}
