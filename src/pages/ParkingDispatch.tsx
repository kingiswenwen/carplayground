import {useEffect, useLayoutEffect, useRef, useState, type CSSProperties} from 'react';
import {CarThumbnail} from '../components/CarImage';
import {PlaySymbol} from '../components/PlaySymbol';
import {ArrowLeft, ArrowRight, RotateCcw} from '../components/TownIcons';
import {getCar} from '../domain/content';
import {
  carName, dispatchCars, dispatchMissions, dispatchPaths, dispatchStops, isDispatchComplete, isParked,
  newDispatchSession, recordDispatchMove, restoreDispatch, roadBetween, routeName, saveDispatch, tryDispatch,
  undoDispatchMove, type DispatchCar, type DispatchPath, type Obstacle, type Stop,
} from '../domain/dispatch';
import '../styles/dispatch.css';

const obstacleMessages = {
  closed: '前面在修路，换条路试试。',
  occupied: '前面有辆车。可以挪车，或撤回一步。',
  'too-short': '这个车位太短了，找个长一点的位置。',
};
const coordinates = (stop: Stop) => ({
  '--point-x': `${dispatchStops[stop].x}%`,
  '--point-y': `${dispatchStops[stop].y}%`,
}) as CSSProperties;
const atStop = (stop: Stop, angle: number) =>
  `translate(${dispatchStops[stop].x}%, ${dispatchStops[stop].y}%) rotate(${angle}deg)`;

function driveFrames(stops: Stop[], startAngle: number) {
  let angle = startAngle;
  const frames: Keyframe[] = [{transform: atStop(stops[0], angle), offset: 0}];
  const legs = stops.length - 1;
  for (let index = 0; index < legs; index++) {
    const from = dispatchStops[stops[index]], to = dispatchStops[stops[index + 1]];
    const heading = Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI;
    const turn = heading + Math.round((angle - heading) / 360) * 360;
    if (angle !== turn) {
      frames.push({transform: atStop(stops[index], turn), offset: (index + .16) / legs});
    }
    angle = turn;
    frames.push({transform: atStop(stops[index + 1], angle), offset: (index + 1) / legs});
  }
  return {frames, angle};
}

export function ParkingDispatch({carId}: {carId: string}) {
  const [session, setSession] = useState(restoreDispatch);
  const [selected, setSelected] = useState<DispatchCar | null>(null);
  const [target, setTarget] = useState<Stop | null>(null);
  const [preview, setPreview] = useState<DispatchPath>();
  const [blocked, setBlocked] = useState<Obstacle & {moved: boolean}>();
  const [headings, setHeadings] = useState<Partial<Record<DispatchCar, number>>>({});
  const [moving, setMoving] = useState<DispatchCar | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const carLayers = useRef<Partial<Record<DispatchCar, HTMLDivElement | null>>>({});
  const running = useRef<Animation | null>(null);
  const finishedAnimation = useRef<Animation | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const mission = dispatchMissions[session.mission];
  const {positions} = session;
  const complete = isDispatchComplete(mission, positions);
  const waiting = dispatchCars.filter(car => positions[car] && !isParked(mission, positions[car]));
  const options = selected && target ? dispatchPaths(mission, positions[selected]!, target) : [];
  const stops = new Set(mission.roads.flatMap(({from, to}) => [from, to]));

  useEffect(() => () => {
    running.current?.cancel();
    finishedAnimation.current?.cancel();
  }, []);
  useLayoutEffect(() => {
    // Release the filled transform only after the matching board state has rendered.
    finishedAnimation.current?.cancel();
    finishedAnimation.current = null;
  });

  function update(next: typeof session) {
    saveDispatch(next);
    setSession(next);
  }

  function clearRoute() {
    setTarget(null);
    setPreview(undefined);
  }

  function focusCar(car: DispatchCar) {
    carLayers.current[car]?.querySelector('button')?.focus({preventScroll: true});
  }

  function drive(car: DispatchCar, path: DispatchPath, focusAfter = false) {
    if (running.current || complete) return;
    const result = tryDispatch(mission, positions, car, path);
    const destination = result.visited[result.visited.length - 1];
    const {frames, angle} = driveFrames(result.visited, headings[car] ?? 0);
    setBlocked(undefined);
    setAnnouncement('');
    clearRoute();
    if (focusAfter) focusCar(car);

    function arrive() {
      const next = recordDispatchMove(session, car, destination);
      update(next);
      setMoving(null);
      setHeadings(current => ({...current, [car]: angle}));
      setBlocked(result.obstacle && {...result.obstacle, moved: destination !== positions[car]});
      const remaining = dispatchCars.filter(id => next.positions[id] && !isParked(mission, next.positions[id]));
      setSelected(result.obstacle ? car : remaining.length === 1 ? remaining[0] : null);
      const bay = mission.bays.find(bay => bay.stop === destination);
      setAnnouncement(result.obstacle ? '' : `${carName(car)}停进${bay?.name}了。`);
    }

    const layer = carLayers.current[car];
    if (!layer?.animate || result.visited.length === 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      arrive();
      return;
    }
    setMoving(car);
    setPreview(path);
    const motion = layer.animate(frames, {
      duration: Math.min(1400, 310 * (result.visited.length - 1)), fill: 'forwards',
    });
    running.current = motion;
    motion.onfinish = () => {
      if (running.current !== motion) return;
      running.current = null;
      finishedAnimation.current = motion;
      setPreview(undefined);
      arrive();
    };
  }

  function undo() {
    if (running.current) {
      running.current.cancel();
      running.current = null;
      setMoving(null);
      clearRoute();
      setAnnouncement('小车回到试跑前的位置。');
      if (moving) focusCar(moving);
      return;
    }
    if (session.moves.length || blocked) {
      if (!blocked || blocked.moved) update(undoDispatchMove(session));
      if (session.moves.length <= 1) focusCar('short');
      setHeadings({});
      setSelected(null);
      setBlocked(undefined);
      clearRoute();
      setAnnouncement('可以重新安排车辆。');
    }
  }

  function chooseCar(car: DispatchCar) {
    if (running.current || complete) return;
    setSelected(current => current === car ? null : car);
    setBlocked(undefined);
    setAnnouncement('');
    clearRoute();
  }

  function chooseBay(stop: Stop, focusAfter: boolean) {
    if (running.current || complete) return;
    const car = selected ?? (waiting.length === 1 ? waiting[0] : null);
    if (!car) {
      setAnnouncement('先点一辆小车，再选车位。');
      return;
    }
    const routes = dispatchPaths(mission, positions[car]!, stop);
    setBlocked(undefined);
    setAnnouncement('');
    if (routes.length === 1) drive(car, routes[0], focusAfter);
    else if (routes.length > 1) {
      setSelected(car);
      setTarget(stop);
      setPreview(undefined);
    } else {
      clearRoute();
      setAnnouncement('这辆车已经在这个车位。');
    }
  }

  function start(missionNumber: number) {
    update(newDispatchSession(missionNumber));
    setHeadings({});
    setSelected(null);
    setBlocked(undefined);
    setAnnouncement('');
    clearRoute();
    title.current?.focus({preventScroll: true});
  }

  const status = complete ? mission.success : moving ? `${carName(moving)}在试跑…` : blocked ? obstacleMessages[blocked.reason]
    : options.length ? '想从哪边过去？' : announcement || (selected ? `给${carName(selected)}选个车位。` : mission.instruction);
  const canUndo = !!moving || session.moves.length > 0 || !!blocked;
  const highlighted = new Set(preview?.stops.slice(1).map((stop, index) => roadBetween(mission, preview.stops[index], stop)));
  const blockRoad = blocked ? roadBetween(mission, blocked.approach, blocked.at) : undefined;

  return <section className="dispatch-game" aria-labelledby="dispatch-title" onKeyDown={event => {
    if (event.key !== 'Escape') return;
    if (moving) undo();
    else {
      clearRoute();
      setSelected(null);
      setAnnouncement('');
    }
  }}>
    <header className="dispatch-heading">
      <a className="picture-button" data-town-back href="#/explore/parking" aria-label="回停车广场"><ArrowLeft/></a>
      <div>
        <h1 id="dispatch-title" tabIndex={-1} ref={title}>{mission.title}</h1>
        <span className="dispatch-counter" aria-label={`小镇调度第 ${session.mission + 1} 关，共 ${dispatchMissions.length} 关`}>
          小镇调度 · {session.mission + 1}/{dispatchMissions.length}
        </span>
      </div>
    </header>
    <div className="dispatch-board" role="group" aria-label="停车场" aria-busy={!!moving}>
      <span className="dispatch-plant dispatch-plant-first" aria-hidden="true"><PlaySymbol name="tree"/></span>
      <span className="dispatch-plant dispatch-plant-last" aria-hidden="true"><PlaySymbol name="tree"/></span>
      {[...stops].map(stop => <span key={stop} className="dispatch-junction" style={coordinates(stop)}/>)}
      {mission.roads.map(road => {
        const from = dispatchStops[road.from], to = dispatchStops[road.to];
        const horizontal = from.y === to.y;
        const style = {
          '--point-x': `${(from.x + to.x) / 2}%`,
          '--point-y': `${(from.y + to.y) / 2}%`,
          '--road-length': `${horizontal ? Math.abs(from.x - to.x) : Math.abs(from.y - to.y)}%`,
        } as CSSProperties;
        return <span key={`${road.from}-${road.to}`} className="dispatch-road" style={style}
          data-vertical={!horizontal} data-closed={!!road.closed} data-preview={highlighted.has(road)} data-blocked={road === blockRoad}>
          {road.closed && <span className="dispatch-barrier" role="img" aria-label="中间道路施工封闭"><PlaySymbol name="stop"/></span>}
        </span>;
      })}
      {dispatchCars.map(car => {
        const stop = positions[car];
        if (!stop) return null;
        const model = getCar(car === 'long' ? 'CAR172' : carId);
        const parked = isParked(mission, stop);
        return <div className="dispatch-car-layer" key={car} ref={node => { carLayers.current[car] = node; }}
          style={{transform: atStop(stop, headings[car] ?? 0)}} data-car={car} data-position={stop}>
          <button className="dispatch-car" type="button" aria-pressed={selected === car}
            aria-label={parked ? `${carName(car)}，已停好` : carName(car)}
            aria-disabled={!!moving || complete} data-long={car === 'long'} data-driving={moving === car} data-parked={parked}
            onClick={() => chooseCar(car)}>
            {model?.game ? <CarThumbnail imageId={model.game.top} priority/> : <PlaySymbol name="car"/>}
            {parked && <span className="dispatch-parked" aria-hidden="true"><PlaySymbol name="check"/></span>}
          </button>
        </div>;
      })}
      {mission.bays.map(bay => <button key={bay.stop} className="dispatch-bay"
        type="button" style={coordinates(bay.stop)} aria-label={bay.name}
        aria-disabled={!!moving || complete} data-length={bay.size} data-chosen={target === bay.stop} data-ready={!!selected || waiting.length === 1}
        data-occupied={dispatchCars.some(car => positions[car] === bay.stop)}
        onClick={event => chooseBay(bay.stop, event.detail === 0)}>
        <span className="dispatch-bay-slot" aria-hidden="true"><PlaySymbol className="dispatch-bay-mark" name="parking"/></span>
        <span className="dispatch-bay-label">{bay.name}</span>
      </button>)}
      {blocked && blocked.reason !== 'closed' && <span className="dispatch-obstacle" data-reason={blocked.reason} style={coordinates(blocked.at)} aria-hidden="true"><PlaySymbol name="stop"/></span>}
    </div>
    <div className="dispatch-feedback">
      <p role="status">
        <PlaySymbol name={complete ? 'check' : blocked ? 'stop' : moving ? 'car' : 'hand'}/>
        <span>{status}</span>
      </p>
      {canUndo && <button className="button dispatch-undo" type="button" onClick={undo}>
        <RotateCcw aria-hidden="true"/>{moving ? '停止试跑' : '撤回一步'}
      </button>}
    </div>
    {options.length > 0 && !moving && <div className="dispatch-routes" role="group" aria-label="选择一条路">
      {options.map(path => <button type="button" className="button" key={path.choice}
        data-route={path.choice} onFocus={() => setPreview(path)} onPointerEnter={() => setPreview(path)}
        onBlur={() => setPreview(undefined)} onPointerLeave={() => setPreview(undefined)}
        onClick={() => drive(selected!, path, true)}>
        <ArrowRight aria-hidden="true"/>{path.choice && routeName[path.choice]}
      </button>)}
    </div>}
    {complete && <div className="dispatch-complete">
      <button className="button" type="button" onClick={() => start(session.mission)}><RotateCcw aria-hidden="true"/>再试这关</button>
      <button className="button primary" type="button" onClick={() => start(session.mission + 1 < dispatchMissions.length ? session.mission + 1 : 0)}>
        {session.mission + 1 < dispatchMissions.length ? '换个任务' : '从第一关再玩'}<ArrowRight aria-hidden="true"/>
      </button>
    </div>}
    <span className="sr-only">{waiting.length ? `还有 ${waiting.length} 辆车要停车。` : '车辆已全部停好。'}</span>
  </section>;
}
