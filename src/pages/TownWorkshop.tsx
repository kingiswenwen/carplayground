import {useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent} from 'react';
import {CarThumbnail} from '../components/CarImage';
import {PlaySymbol} from '../components/PlaySymbol';
import {ArrowLeft, ArrowRight, Check, Play, RotateCcw, Save, Volume2} from '../components/TownIcons';
import {getActivity, getCar} from '../domain/content';
import {newSessionId} from '../domain/session-id';
import {nextInvitation} from '../domain/play-journey';
import {useLearningSession} from '../hooks/useLearningSession';
import {audio} from '../services/audio';
import {db, safely, type Mark, type Settings} from '../services/storage';
import {getMission} from '../game/v2/missions';
import {RoadDrawing} from '../game/v2/RoadDrawing';
import {
  applyCommand, isMet, routes, startScenario, vehicleProfiles,
  type Command, type Outcome, type Path, type Scenario, type Stop,
} from '../game/v2/rules';
import {readWorkshop, retireDispatchDraft, saveWorkshop, type SavedBoard} from '../game/v2/workshop-storage';
import '../styles/workshop-v2.css';

type Props = {
  id: string;
  carId: string;
  settings: Settings;
  backHref: string;
  backLabel?: string;
  backVia?: string;
  continueHref?: string;
};

const transformAt = (stop: Stop) => `translate(${stop.x}%, ${stop.y}%)`;
const positionAt = (stop: Stop) => ({left: `${stop.x}%`, top: `${stop.y}%`});

function routeTitle(scenario: Scenario, path: Path) {
  const firstRoad = path.roads.map(id => scenario.roads.find(road => road.id === id)).find(road => road?.title);
  return firstRoad?.title ?? `经过${scenario.stops.find(stop => stop.id === path.stops[1])?.title ?? '这条路'}`;
}

export function TownWorkshop({id, carId, settings, backHref, backLabel = '回到小镇', backVia, continueHref}: Props) {
  const mission = getMission(id)!;
  const activity = getActivity(mission.activityId)!;
  const [attempt, setAttempt] = useState(0);
  return <Workshop key={attempt} {...{mission, activity, carId, settings, backHref, backLabel, backVia, continueHref}}
    afterRestart={() => setAttempt(value => value + 1)}/>;
}

function Workshop({
  mission, activity, carId, settings, backHref, backLabel, backVia, continueHref, afterRestart,
}: Omit<Props, 'id'> & {
  mission: NonNullable<ReturnType<typeof getMission>>;
  activity: NonNullable<ReturnType<typeof getActivity>>;
  afterRestart: () => void;
}) {
  const [board, setBoard] = useState<SavedBoard>(() => readWorkshop(mission.id, carId, mission.scenarios) ??
    {variant: 0, snapshot: startScenario(mission.scenarios[0]), undo: []});
  const [selected, setSelected] = useState<string>();
  const [offered, setOffered] = useState<Path[]>([]);
  const [preview, setPreview] = useState<Path>();
  const [feedback, setFeedback] = useState<Pick<Outcome, 'note' | 'blocked'>>();
  const [moving, setMoving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>(() => board.artwork?.saved ? 'saved' : 'idle');
  const caption = board.artwork?.caption ?? '';
  const [observation, setObservation] = useState('');
  const [observationStatus, setObservationStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const [canListen, setCanListen] = useState(false);
  const mounted = useRef(true);
  const animation = useRef<Animation | null>(null);
  const finished = useRef<Animation | null>(null);
  const actors = useRef(new Map<string, HTMLDivElement>());
  const boardElement = useRef<HTMLDivElement>(null);
  const gesture = useRef<{vehicle: string; pointer: number; x: number; y: number; moved: boolean} | undefined>(undefined);
  const suppressClick = useRef(false);
  const [workId] = useState(() => board.artwork?.id ?? newSessionId());
  const savingWork = useRef(false);
  const scenario = mission.scenarios[board.variant];
  const {snapshot} = board;
  const latestBoard = useRef(board);
  const car = scenario.vehicles.find(actor => actor.id === selected) ?? scenario.vehicles[0];
  const place = snapshot.cars[car.id];
  const complete = isMet(scenario.goal, snapshot, scenario);
  const session = useLearningSession(activity, settings, carId, complete);
  const places = new Map(scenario.stops.map(stop => [stop.id, stop]));
  const cargoHere = (scenario.cargo ?? []).filter(item => snapshot.cargo[item.id].at === 'stop' &&
    snapshot.cargo[item.id].id === place && !(complete && item.goal === place));
  const onBoard = (scenario.cargo ?? []).filter(item => snapshot.cargo[item.id].at === 'car' && snapshot.cargo[item.id].id === car.id);
  const seatsTaken = onBoard.filter(item => item.passenger).length;
  const storageLabels = [
    [...cargoHere, ...onBoard].some(item => item.passenger) && `座位 ${seatsTaken}/${vehicleProfiles[car.profile].seats}`,
    [...cargoHere, ...onBoard].some(item => !item.passenger) && `货舱 ${onBoard.length - seatsTaken}/${vehicleProfiles[car.profile].cargo}`,
  ].filter(Boolean).join(' · ');
  const controls = (scenario.controls ?? []).filter(control => (!control.stop || control.stop === place) && (!control.vehicle || control.vehicle === car.id));

  useEffect(() => {
    mounted.current = true;
    retireDispatchDraft();
    return () => {
      mounted.current = false;
      animation.current?.cancel();
      finished.current?.cancel();
    };
  }, []);
  useEffect(() => {
    const speech = window.speechSynthesis;
    const checkVoice = () => setCanListen(speech.getVoices().some(voice => voice.localService && /^zh[-_]/i.test(voice.lang)));
    if (!speech) return;
    checkVoice();
    speech.addEventListener('voiceschanged', checkVoice);
    return () => speech.removeEventListener('voiceschanged', checkVoice);
  }, []);
  useEffect(() => {
    const alignVisibility = () => {
      if (!document.hidden && session.paused) session.resume();
      if (document.hidden && animation.current) {
        animation.current.cancel();
        animation.current = null;
        setMoving(false);
        setPreview(undefined);
        setFeedback({note: '试跑已停在出发前。回来就能接着玩。'});
      }
    };
    document.addEventListener('visibilitychange', alignVisibility);
    alignVisibility();
    return () => document.removeEventListener('visibilitychange', alignVisibility);
  }, [session.paused, session.resume]);
  useLayoutEffect(() => {
    finished.current?.cancel();
    finished.current = null;
  });

  function store(next: SavedBoard) {
    latestBoard.current = next;
    saveWorkshop(mission.id, carId, next);
    setBoard(next);
  }

  function focusActor(id: string) {
    actors.current.get(id)?.querySelector('button')?.focus({preventScroll: true});
  }

  function stopRun() {
    if (!animation.current) return;
    animation.current.cancel();
    animation.current = null;
    setMoving(false);
    setPreview(undefined);
    setFeedback({note: '已停止试跑。车和货都留在出发前的位置。'});
    focusActor(car.id);
  }

  function execute(command: Command, keepFocus = false) {
    if (session.paused || animation.current) return;
    const outcome = applyCommand(scenario, snapshot, command);
    setOffered([]);
    if (keepFocus) focusActor(command.vehicle);
    const actor = outcome.run && actors.current.get(outcome.run.vehicle);
    const commit = () => {
      setMoving(false);
      setPreview(undefined);
      setFeedback(outcome);
      if (outcome.state === snapshot) return;
      store({...board, snapshot: outcome.state, undo: [...board.undo.slice(-23), snapshot],
        artwork: board.artwork && {...board.artwork, saved: false}});
      setSaveStatus('idle');
      if (!complete && isMet(scenario.goal, outcome.state, scenario)) session.finish(`${mission.name}。${scenario.success}`, scenario.success);
    };
    if (!actor || !outcome.run || !actor.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      commit();
      return;
    }
    setMoving(true);
    setFeedback({note: '小车正在试跑…'});
    const frames = outcome.run.stops.map(id => ({transform: transformAt(places.get(id)!)}));
    const flight = actor.animate(frames, {duration: Math.min(1250, 330 * (frames.length - 1)), easing: 'ease-in-out', fill: 'forwards'});
    animation.current = flight;
    flight.onfinish = () => {
      if (animation.current !== flight) return;
      if (document.hidden) { stopRun(); return; }
      animation.current = null;
      finished.current = flight;
      commit();
    };
  }

  function replay() {
    const run = snapshot.runs.at(-1);
    const actor = run && actors.current.get(run.vehicle);
    if (!run || !actor || animation.current) return;
    if (!actor.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setFeedback({note: run.stops.map(id => places.get(id)?.title).filter(Boolean).join(' → ')});
      return;
    }
    setMoving(true);
    focusActor(run.vehicle);
    setFeedback({note: '正在重放刚才的路线。'});
    const replayMotion = actor.animate(run.stops.map(id => ({transform: transformAt(places.get(id)!)})), {
      duration: Math.min(1600, 330 * (run.stops.length - 1)), easing: 'ease-in-out',
    });
    animation.current = replayMotion;
    replayMotion.onfinish = () => {
      if (animation.current !== replayMotion) return;
      animation.current = null;
      setMoving(false);
      setFeedback({note: '刚才的路线已重放。布置还在这里。'});
    };
  }

  function chooseStop(id: string, actor = car.id) {
    if (moving || animation.current) return;
    const at = snapshot.cars[actor];
    const choices = routes(scenario, at, id);
    if (!choices.length) {
      setOffered([]);
      setPreview(undefined);
      setFeedback({note: at === id ? '小车已经在这里了。' : '从这里没有接通的路。'});
      return;
    }
    if (choices.length === 1) {
      setPreview(choices[0]);
      execute({kind: 'drive', vehicle: actor, path: choices[0]});
      return;
    }
    setOffered(choices);
    setPreview(choices[0]);
    setFeedback({note: '想走哪条路？'});
  }

  function beginDrag(event: PointerEvent<HTMLButtonElement>, vehicle: string) {
    if (moving || event.button !== 0 || gesture.current) return;
    suppressClick.current = false;
    gesture.current = {vehicle, pointer: event.pointerId, x: event.clientX, y: event.clientY, moved: false};
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function trackDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = gesture.current;
    const actor = drag && actors.current.get(drag.vehicle);
    if (!drag || !actor || drag.pointer !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    drag.moved = true;
    actor.style.transform = `${transformAt(places.get(snapshot.cars[drag.vehicle])!)} translate(${dx}px, ${dy}px)`;
  }

  function finishDrag(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const drag = gesture.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    gesture.current = undefined;
    if (!drag.moved) return;
    suppressClick.current = true;
    const actor = actors.current.get(drag.vehicle);
    if (actor) actor.style.transform = transformAt(places.get(snapshot.cars[drag.vehicle])!);
    if (cancelled) return;
    const bounds = boardElement.current?.getBoundingClientRect();
    if (!bounds) return;
    const near = scenario.stops.map(stop => ({stop, distance: Math.hypot(
      event.clientX - (bounds.x + bounds.width * stop.x / 100),
      event.clientY - (bounds.y + bounds.height * stop.y / 100),
    )})).sort((a, b) => a.distance - b.distance)[0];
    setSelected(drag.vehicle);
    if (near?.distance <= (settings.difficulty === 'gentle' ? 46 : 34)) chooseStop(near.stop.id, drag.vehicle);
    else setFeedback({note: '松手时靠近一个地点，小车就能试跑。'});
  }

  function undo() {
    const previous = board.undo.at(-1);
    if (!previous) return;
    setOffered([]);
    setPreview(undefined);
    setFeedback({note: '已撤回一步。'});
    setSaveStatus('idle');
    store({...board, snapshot: previous, undo: board.undo.slice(0, -1), artwork: board.artwork && {...board.artwork, saved: false}});
  }

  function restart(variant: number) {
    saveWorkshop(mission.id, carId, {variant, snapshot: startScenario(mission.scenarios[variant]), undo: []});
    afterRestart();
  }

  async function saveDrawing() {
    if (savingWork.current || saveStatus === 'saved') return;
    savingWork.current = true;
    const marks = snapshot.runs.flatMap(run => run.stops.slice(1).flatMap((id, index) => {
      const a = places.get(run.stops[index])!, b = places.get(id)!;
      const count = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 4));
      return Array.from({length: count}, (_, step): Mark => ({
        x: (a.x + ((b.x - a.x) * step) / count) / 100,
        y: (a.y + ((b.y - a.y) * step) / count) / 100,
        color: run.ink ?? '#375a46',
        shape: run.tread === 'circle' ? 'circle' : 'stripe',
      }));
    })).slice(-100);
    const artwork = {id: workId, caption, saved: false};
    store({...board, artwork});
    setSaveStatus('saving');
    const saved = await safely(async () => {
      await db.creations.put({
        id: workId, kind: mission.id === 'A01' ? 'poster' : 'tracks', carId, background: '#f5e8c6', caption: caption.trim() || mission.name,
        marks, createdAt: new Date().toISOString(), version: 1,
      });
      return true;
    }, false, `creation:${workId}`);
    savingWork.current = false;
    const current = latestBoard.current;
    if (!mounted.current || current.snapshot !== snapshot || current.artwork !== artwork) return;
    if (saved) store({...current, artwork: {...artwork, saved}});
    setSaveStatus(saved ? 'saved' : 'failed');
  }

  async function saveObservation() {
    if (!observation.trim() || observationStatus === 'saving') return;
    setObservationStatus('saving');
    const saved = await session.observe(observation);
    if (mounted.current) setObservationStatus(saved ? 'saved' : 'failed');
  }

  const face = getCar(car.appearance ?? carId)?.game?.top;
  const next = nextInvitation(activity.id, carId);
  const nextDispatch = mission.id === 'D01' ? {id: 'D02'} : mission.id === 'D02' ? {id: 'D03'} : undefined;
  const nextTitle = nextDispatch ? getMission(nextDispatch.id)?.name : next.title;
  const nextHref = nextDispatch ? `#/play/${nextDispatch.id}?car=${carId}` : next.href;
  const progressMessage = feedback?.note ?? (complete ? '' : scenario.experiment
    ? '每次换一项，把两个结果留在一起看。' : '点一个地点，或把小车拖过去。');
  const problemRoad = scenario.roads.find(road => road.id === feedback?.blocked?.road);
  const problemStart = problemRoad && places.get(problemRoad.from);
  const problemEnd = problemRoad && places.get(problemRoad.to);
  const problemSpot = problemStart && problemEnd ? {
    left: `${(problemStart.x + problemEnd.x) / 2}%`, top: `${(problemStart.y + problemEnd.y) / 2}%`,
  } : undefined;

  return <section className="town-workshop" aria-labelledby="workshop-title" data-mission={mission.id} data-variant={scenario.id}
    onKeyDown={event => { if (event.key === 'Escape') { if (moving) stopRun(); else { setOffered([]); setPreview(undefined); } } }}>
    <header className="workshop-header">
      <a className="picture-button" href={backHref} data-town-back data-town-back-via={backVia} aria-label={backLabel}><ArrowLeft/></a>
      <div><h1 id="workshop-title">{mission.name}</h1><p>{scenario.prompt}</p></div>
      {canListen && <button type="button" className="picture-button workshop-listen" aria-label="听玩法"
        onClick={() => audio.announce(scenario.prompt, [])}><Volume2/></button>}
    </header>
    <div ref={boardElement} className="workshop-board" data-science={!!scenario.experiment} aria-label="小车棋盘" role="group" aria-busy={moving}>
      {!scenario.experiment && <RoadDrawing {...{scenario, state: snapshot, preview}} blocked={feedback?.blocked} trails={mission.family === 'creation'}/>}
      <span className="workshop-foliage" aria-hidden="true"><PlaySymbol name={mission.family === 'creation' ? 'palette' : 'tree'}/></span>
      {scenario.experiment ? <div className="workshop-trials">
        {(snapshot.trials.length ? snapshot.trials.slice(-2) : [{distance: 0, surface: '', push: '', condition: undefined}]).map((trial, index) => {
          const label = (control: string, value: string) => scenario.controls?.find(item => item.id === control)?.options.find(option => option.id === value)?.title;
          const title = trial.distance ? [
            label(scenario.experiment!.surface, trial.surface),
            label(scenario.experiment!.push, trial.push),
            trial.condition && label(scenario.experiment!.condition!, trial.condition),
          ].filter(Boolean).join(' · ') : '从这里出发';
          const lamp = scenario.experiment!.lamp;
          const isNew = !!feedback && snapshot.trials.length > 0 && index === Math.min(1, snapshot.trials.length - 1);
          return <div className="workshop-trial" key={`${Math.max(0, snapshot.trials.length - 2) + index}`}>
            <div className="workshop-ruler" data-lamp={!!lamp} style={{'--distance': `${trial.distance * 100 / 12}%`} as CSSProperties}>
              {lamp && <><div className="workshop-beam"/><div className="workshop-shadow"/><span className="workshop-sign"><PlaySymbol name="flag"/></span></>}
              <span className="workshop-trial-car-layer" data-animate={isNew && !lamp}>
                <span className="workshop-trial-car">{face ? <CarThumbnail imageId={face}/> : <PlaySymbol name="car"/>}</span>
              </span>
            </div>
            <p>{title}{trial.distance ? lamp ? ` · 影子到第 ${trial.distance} 格` : ` · 停在第 ${trial.distance} 格` : ''}</p>
          </div>;
        })}
      </div> : <>
        {scenario.vehicles.map(vehicle => {
          const at = places.get(snapshot.cars[vehicle.id])!;
          const image = getCar(vehicle.appearance ?? carId)?.game?.top;
          const count = Object.values(snapshot.cargo).filter(item => item.at === 'car' && item.id === vehicle.id).length;
          return <div className="workshop-vehicle-layer" key={vehicle.id} data-unit={vehicle.id} data-stop={at.id}
            style={{transform: transformAt(at)}} ref={node => { if (node) actors.current.set(vehicle.id, node); else actors.current.delete(vehicle.id); }}>
            <button type="button" className="workshop-vehicle" data-size={vehicle.profile} aria-label={vehicle.title} aria-pressed={car.id === vehicle.id}
              aria-disabled={moving}
              onPointerDown={event => beginDrag(event, vehicle.id)} onPointerMove={trackDrag}
              onPointerUp={event => finishDrag(event)} onPointerCancel={event => finishDrag(event, true)}
              onLostPointerCapture={event => finishDrag(event, true)}
              onClick={() => {
                if (suppressClick.current) { suppressClick.current = false; return; }
                if (!moving) { setSelected(vehicle.id === selected ? undefined : vehicle.id); setOffered([]); setPreview(undefined); setFeedback(undefined); }
              }}>
              {image ? <CarThumbnail imageId={image}/> : <PlaySymbol name="car"/>}
              {vehicle.marker && <span className="workshop-flag" data-color={vehicle.marker} aria-hidden="true"/>}
              {count > 0 && <span className="workshop-load"><PlaySymbol name="box"/>{count}</span>}
            </button>
          </div>;
        })}
        {scenario.stops.map(stop => {
          const blocked = feedback?.blocked?.stop === stop.id;
          const items = Object.values(snapshot.cargo).filter(item => item.at === 'stop' && item.id === stop.id).length;
          return <button key={stop.id} className="workshop-stop" type="button" style={positionAt(stop)} data-blocked={!!blocked}
            aria-label={stop.title} aria-disabled={moving} onClick={() => chooseStop(stop.id)}>
            <PlaySymbol name={blocked ? 'stop' : stop.symbol}/>
            <span>{stop.title}{items > 0 && <small>{items}</small>}</span>
          </button>;
        })}
        {problemSpot && <span className="workshop-blocked-road" style={problemSpot} aria-hidden="true"><PlaySymbol name="stop"/></span>}
      </>}
    </div>
    {(progressMessage || board.undo.length > 0) && <div className="workshop-feedback">
      <p role="status">{progressMessage && <><PlaySymbol name={feedback?.blocked ? 'stop' : complete ? 'check' : 'hand'}/>{progressMessage}</>}</p>
      {moving ? <button className="button" type="button" onClick={stopRun}>停止试跑</button>
        : board.undo.length > 0 && <button className="button" type="button" onClick={undo}><RotateCcw/>撤回一步</button>}
    </div>}
    {!moving && offered.length > 0 && <div className="workshop-actions" role="group" aria-label="选择路线">
      {offered.map((path, index) => <button key={path.roads.join('/')} data-route={path.roads.join('/')} type="button" className="button" onFocus={() => setPreview(path)}
        onPointerEnter={() => setPreview(path)} onClick={() => execute({kind: 'drive', vehicle: car.id, path}, true)}>
        <ArrowRight/>{routeTitle(scenario, path)}{offered.some((other, i) => i !== index && routeTitle(scenario, other) === routeTitle(scenario, path)) && ` ${index + 1}`}
      </button>)}
    </div>}
    <div className="workshop-tools" aria-disabled={moving}>
      {controls.filter(control => control.options.length > 1).map(control => <fieldset key={control.id} disabled={moving}>
        <legend>{control.title}</legend>
        <div className="workshop-actions">
          {control.options.map(option => <button key={option.id} className="button" type="button" aria-pressed={snapshot.choices[control.id] === option.id}
            onClick={() => execute({kind: 'choose', vehicle: car.id, control: control.id, choice: option.id})}>
            <PlaySymbol name={option.symbol}/>{option.title}
          </button>)}
        </div>
      </fieldset>)}
      {(cargoHere.length > 0 || onBoard.length > 0) && <fieldset disabled={moving}>
        <legend>{car.title} · {storageLabels}</legend>
        <div className="workshop-actions">
          {cargoHere.map(item => <button key={item.id} className="button" type="button" onClick={() => execute({kind: 'load', vehicle: car.id, cargo: item.id})}>
            <PlaySymbol name={item.symbol}/>{item.passenger ? `请${item.title}上车` : `装上${item.title}`}
          </button>)}
          {onBoard.map(item => <button key={item.id} className="button" type="button" onClick={() => execute({kind: 'unload', vehicle: car.id, cargo: item.id})}>
            <PlaySymbol name={item.symbol}/>{item.passenger ? `请${item.title}下车` : `卸下${item.title}`}
          </button>)}
        </div>
      </fieldset>}
      {scenario.rescue?.helper === car.id && place === scenario.rescue.from && <button className="button primary" type="button" disabled={moving}
        onClick={() => execute({kind: 'tow', vehicle: car.id})}><PlaySymbol name="tool"/>帮爱车脱困</button>}
      {scenario.experiment && <button className="button primary" type="button" onClick={() => execute({kind: 'test', vehicle: car.id})}><Play/>{scenario.experiment.lamp ? '打开车灯试一试' : '放开小车'}</button>}
    </div>
    {complete && !moving && <div className="workshop-finish">
      <p><Check/>{scenario.success}</p>
      <div className="workshop-actions">
        <button className="button" type="button" onClick={() => restart(board.variant)}><RotateCcw/>再玩这题</button>
        {continueHref ? <a className="button primary" href={continueHref}>继续故事<ArrowRight/></a>
          : <button className="button primary" type="button" onClick={() => restart(board.variant === 0 ? 1 : 0)}>换个题面<ArrowRight/></button>}
        {!continueHref && nextTitle && <a className="button" href={nextHref}>{nextTitle}<ArrowRight/></a>}
        {(mission.family === 'creation' || mission.id === 'C02') && <button type="button" className="button" onClick={replay}><Play/>重放路线</button>}
      </div>
      {mission.family === 'creation' && <div className="workshop-actions workshop-work">
        {mission.id === 'A01' && <label>海报名称（可留空）<input value={caption} maxLength={80} disabled={saveStatus === 'saving'}
          onChange={event => { store({...board, artwork: {id: workId, caption: event.target.value, saved: false}}); setSaveStatus('idle'); }}/></label>}
        <button className="button" type="button" disabled={saveStatus === 'saving' || saveStatus === 'saved'}
          onClick={() => void saveDrawing()}><Save/>{saveStatus === 'saving' ? '正在保存…' : saveStatus === 'saved' ? '已存到车库' : saveStatus === 'failed' ? '重试保存' : mission.id === 'A01' ? '保存海报' : '保存作品'}</button>
        {saveStatus === 'saved' && <a className="button" href="#/garage">去车库看作品<ArrowRight/></a>}
      </div>}
    </div>}
    {session.recordStatus === 'error' && <div className="workshop-actions"><p role="status">这次探索暂时没保存。</p><button className="button" onClick={() => void session.retrySave()}>重试保存记录</button></div>}
    <details className="workshop-observation">
      <summary>家长观察</summary>
      <form onSubmit={event => { event.preventDefault(); void saveObservation(); }}>
        <label>记录孩子刚才的想法<textarea value={observation} maxLength={500} disabled={observationStatus === 'saving'}
          onChange={event => { setObservation(event.target.value); setObservationStatus('idle'); }}/></label>
        <button className="button" type="submit" disabled={!observation.trim() || observationStatus === 'saving' || observationStatus === 'saved'}>保存观察</button>
        {observationStatus === 'failed' && <span role="status">没能保存。可以重试。</span>}
        {observationStatus === 'saved' && <span role="status">观察已保存在这台设备。</span>}
      </form>
    </details>
  </section>;
}
