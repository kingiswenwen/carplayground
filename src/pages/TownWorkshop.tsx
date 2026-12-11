import {useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent} from 'react';
import {CarThumbnail} from '../components/CarImage';
import {PlaySymbol} from '../components/PlaySymbol';
import {StoryArtwork} from '../components/StoryScene';
import {StoryNextStep} from '../components/StoryNextStep';
import {ArrowLeft, ArrowRight, Check, Pause, Play, RotateCcw, Save, Volume2} from '../components/TownIcons';
import {getActivity, getCar} from '../domain/content';
import {newSessionId} from '../domain/session-id';
import {nextInvitation} from '../domain/play-journey';
import {storyPlayStages} from '../domain/story-books';
import {stepLine, storyPlayLine, workshopLine} from '../domain/voice-lines';
import {useLearningSession} from '../hooks/useLearningSession';
import {useWorkshopNarration} from '../hooks/useWorkshopNarration';
import {useStoryCommand} from '../hooks/useStoryCommand';
import {rememberStoryPlay} from '../services/pending-story-progress';
import {db, safely, type Mark, type Settings} from '../services/storage';
import {getMission} from '../game/v2/missions';
import {RoadDrawing} from '../game/v2/RoadDrawing';
import {TrackBench, TrackCar, TrackObstacles} from '../game/v2/TestTrack';
import {
  applyCommand, fullPaperNote, isMet, maximumInkPoints, maximumWorkshopRuns, routes, startScenario, vehicleProfiles,
  type Command, type InkPoint, type Outcome, type Path, type Scenario, type Stop,
} from '../game/v2/rules';
import {readWorkshop, retireDispatchDraft, saveWorkshop, type SavedBoard} from '../game/v2/workshop-storage';
import {storyPlayStage, storyWorkshopScenario, type StoryPlay} from '../game/v2/story-workshop';
import {describeStoryStep, type StepChoice} from '../game/v2/story-step';
import '../styles/workshop-v2.css';
import '../styles/story-books.css';

type Props = {
  id: string;
  carId: string;
  settings: Settings;
  backHref: string;
  backLabel?: string;
  backVia?: string;
  continueHref?: string;
  storyPlay?: StoryPlay;
};

const transformAt = (stop: Pick<Stop, 'x' | 'y'>) => `translate(${stop.x}%, ${stop.y}%)`;
const positionAt = (stop: Stop) => ({left: `${stop.x}%`, top: `${stop.y}%`});
const pointOnBoard = ({x, y}: InkPoint) => ({x: x * 100, y: y * 100});
const clampToPaper = (coordinate: number) => Math.min(.94, Math.max(.06, coordinate));
type PaintGesture = {points: InkPoint[]; width: number; height: number; drawnLength: number};

function sampleInk(points: InkPoint[]) {
  const distances = [0];
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1], to = points[index];
    distances.push(distances[index - 1] + Math.hypot(to.x - from.x, to.y - from.y));
  }
  const length = distances.at(-1)!;
  const count = Math.min(100, Math.ceil(length / .024) + 1);
  let segment = 1;
  return Array.from({length: count}, (_, index) => {
    const distance = length * index / Math.max(1, count - 1);
    while (segment < points.length - 1 && distances[segment] < distance) segment++;
    const a = points[segment - 1], b = points[segment];
    const portion = (distance - distances[segment - 1]) / (distances[segment] - distances[segment - 1] || 1);
    return {x: a.x + (b.x - a.x) * portion, y: a.y + (b.y - a.y) * portion};
  });
}

function routeTitle(scenario: Scenario, path: Path) {
  const firstRoad = path.roads.map(id => scenario.roads.find(road => road.id === id)).find(road => road?.title);
  return firstRoad?.title ?? `经过${scenario.stops.find(stop => stop.id === path.stops[1])?.title ?? '这条路'}`;
}

const matchSymbols = ['star', 'moon', 'leaf'];
const hasWetCargo = (snapshot: SavedBoard['snapshot']) => Object.values(snapshot.cargo).some(cargo => cargo.wet);

function lastDryTurn(board: SavedBoard) {
  for (let i = board.undo.length - 1; i >= 0; i--) if (!hasWetCargo(board.undo[i])) return i;
  return -1;
}

export function TownWorkshop({id, carId, settings, backHref, backLabel = '回到小镇', backVia, continueHref, storyPlay}: Props) {
  const mission = getMission(id)!;
  const activity = getActivity(mission.activityId)!;
  const [attempt, setAttempt] = useState(0);
  return <Workshop key={attempt} {...{mission, activity, carId, settings, backHref, backLabel, backVia, continueHref, storyPlay}}
    afterRestart={() => setAttempt(value => value + 1)}/>;
}

function Workshop({
  mission, activity, carId, settings, backHref, backLabel, backVia, continueHref, storyPlay, afterRestart,
}: Omit<Props, 'id'> & {
  mission: NonNullable<ReturnType<typeof getMission>>;
  activity: NonNullable<ReturnType<typeof getActivity>>;
  afterRestart: () => void;
}) {
  const draftKey = storyPlay ? `${mission.id}:story:${storyPlay.book.id}:${storyPlay.choice.id}` : mission.id;
  const [board, setBoard] = useState<SavedBoard>(() => readWorkshop(draftKey, carId, mission.scenarios) ??
    {variant: 0, snapshot: startScenario(mission.scenarios[0]), undo: []});
  const [selected, setSelected] = useState<string>();
  const [offered, setOffered] = useState<Path[]>([]);
  const [preview, setPreview] = useState<Path>();
  const [feedback, setFeedback] = useState<Pick<Outcome, 'note' | 'blocked'>>();
  const [lastTrackStop, setLastTrackStop] = useState<string>();
  const [moving, setMoving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>(() => board.artwork?.saved ? 'saved' : 'idle');
  const [restartVariant, setRestartVariant] = useState<number>();
  const caption = board.artwork?.caption ?? '';
  const [observation, setObservation] = useState('');
  const [observationStatus, setObservationStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const mounted = useRef(true);
  const animation = useRef<Animation | null>(null);
  const finished = useRef<Animation | null>(null);
  const actors = useRef(new Map<string, HTMLDivElement>());
  const boardElement = useRef<HTMLDivElement>(null);
  const wetInk = useRef<HTMLCanvasElement>(null);
  const gesture = useRef<{vehicle: string; pointer: number; x: number; y: number; moved: boolean; paint?: PaintGesture} | undefined>(undefined);
  const suppressClick = useRef(false);
  const [workId] = useState(() => board.artwork?.id ?? newSessionId());
  const savingWork = useRef(false);
  const scenario = useMemo(() => storyWorkshopScenario(mission.scenarios[board.variant], storyPlay), [mission, board.variant, storyPlay]);
  const {snapshot} = board;
  const paperFull = scenario.freeDraw && snapshot.runs.length >= maximumWorkshopRuns;
  const latestBoard = useRef(board);
  const complete = isMet(scenario.goal, snapshot, scenario);
  const wet = !!storyPlay && scenario.goal.kind === 'cargo' && scenario.goal.dry && hasWetCargo(snapshot);
  const dryTurn = wet ? lastDryTurn(board) : -1;
  const {command: hint, planning} = useStoryCommand(!!storyPlay && !complete && !wet, scenario, snapshot,
    mission.id === 'H01' ? scenario.vehicles[0].id : undefined);
  const car = scenario.vehicles.find(actor => actor.id === (selected ?? hint?.vehicle)) ?? scenario.vehicles[0];
  const place = snapshot.cars[car.id];
  const trialPath = storyPlay && scenario.testTrack && !complete && !feedback && !board.undo.length
    ? routes(scenario, place, scenario.stops.at(-1)!.id)[0] : undefined;
  const guided = !!storyPlay && !complete ? describeStoryStep(scenario, snapshot,
    trialPath ? {kind: 'drive', vehicle: car.id, path: trialPath} : hint,
    offered, path => routeTitle(scenario, path), car.id) : undefined;
  const guideUndo = (!!wet || (!planning && hint === null)) && board.undo.length > 0 && !complete;
  const guideClip = stepLine(complete ? 'continue' : guideUndo ? 'undo' : guided?.line ?? 'try');
  const [wasComplete] = useState(complete);
  const session = useLearningSession(activity, settings, carId, complete);
  const plotStage = storyPlay && storyPlayStage(storyPlay, snapshot, complete);
  const narrationId = storyPlay && plotStage
    ? storyPlayLine(storyPlay.book, storyPlay.choice, plotStage)
    : workshopLine(mission.id, scenario.id, complete ? 'success' : 'prompt');
  const automaticClip = storyPlay && !complete && (guided || guideUndo) && (board.undo.length > 0 || feedback?.blocked)
    ? guideClip : narrationId;
  const narration = useWorkshopNarration(automaticClip, settings.sound && (!!storyPlay || (complete && !wasComplete)));
  const interruptedStory = !!storyPlay && !complete && (wet || !!feedback?.blocked);
  const storyCopy = plotStage && storyPlay && (wet ? '画纸盒淋到雨了。'
    : feedback?.blocked ? `${feedback.note.split('。')[0]}。` : storyPlay.choice.play[plotStage]);
  const speakingScene = narration.listeningId === narrationId;
  const listenLabel = speakingScene ? '停止朗读' : storyPlay ? '听这一段' : complete ? '听结果' : '听玩法';
  const listenButton = <button type="button" className="picture-button workshop-listen" aria-label={listenLabel}
    aria-pressed={speakingScene} onClick={() => narration.toggle(narrationId)}>{speakingScene ? <Pause/> : <Volume2/>}</button>;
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

  function drawnPosition(vehicle: string) {
    if (!scenario.freeDraw) return undefined;
    for (let index = snapshot.runs.length - 1; index >= 0; index--) {
      const run = snapshot.runs[index];
      if (run.vehicle === vehicle) return run.points?.at(-1);
    }
  }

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
    saveWorkshop(draftKey, carId, next);
    if (storyPlay) {
      const nextComplete = isMet(scenario.goal, next.snapshot, scenario);
      if (nextComplete !== complete) rememberStoryPlay(storyPlay.book.id, storyPlay.choice.id, nextComplete);
    }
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
    const trackObstacle = scenario.testTrack && outcome.blocked?.road;
    const actor = actors.current.get(outcome.run?.vehicle ?? (trackObstacle ? command.vehicle : ''));
    const commit = () => {
      setMoving(false);
      setPreview(undefined);
      setFeedback(outcome);
      if (scenario.testTrack && command.kind === 'drive') setLastTrackStop(outcome.blocked?.road);
      if (outcome.state === snapshot) return;
      setRestartVariant(undefined);
      store({...board, snapshot: outcome.state, undo: [...board.undo.slice(-23), snapshot],
        artwork: board.artwork && {...board.artwork, saved: false}});
      setSaveStatus('idle');
      if (!complete && isMet(scenario.goal, outcome.state, scenario)) session.finish(`${mission.name}。${scenario.success}`);
    };
    if (!actor || !actor.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      commit();
      return;
    }
    setMoving(true);
    setFeedback({note: '小车正在试跑…'});
    const pathPoints = (outcome.run?.stops ?? [snapshot.cars[command.vehicle]]).map(id => places.get(id)!);
    const frames = pathPoints.map(stop => ({transform: transformAt(stop)}));
    const inkEnd = drawnPosition(command.vehicle);
    if (inkEnd) frames.unshift({transform: transformAt(pointOnBoard(inkEnd))});
    if (trackObstacle) {
      const road = scenario.roads.find(candidate => candidate.id === trackObstacle)!;
      const start = pathPoints.at(-1)!;
      const end = places.get(road.from === start.id ? road.to : road.from)!;
      const contact = {x: start.x + (end.x - start.x) * .37, y: start.y + (end.y - start.y) * .37};
      frames.push({transform: transformAt(contact)}, {transform: transformAt(start)});
    }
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
      setFeedback({note: run.points ? '刚画的这笔轮印还在画纸上。' : run.stops.map(id => places.get(id)?.title).filter(Boolean).join(' → ')});
      return;
    }
    setMoving(true);
    focusActor(run.vehicle);
    setFeedback({note: '正在重放刚才的路线。'});
    const points = run.points?.map(pointOnBoard) ?? run.stops.map(id => places.get(id)!);
    const replayMotion = actor.animate(points.map(point => ({transform: transformAt(point)})), {
      duration: run.points ? Math.min(1700, Math.max(550, points.length * 28)) : Math.min(1600, 330 * (points.length - 1)),
      easing: 'ease-in-out',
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
    const inkEnd = drawnPosition(actor);
    if (inkEnd) {
      const target = places.get(id)!;
      const point = {x: target.x / 100, y: target.y / 100};
      if (Math.hypot(inkEnd.x - point.x, inkEnd.y - point.y) < .008) {
        setFeedback({note: '小车已经在这里了。'});
      } else {
        execute({kind: 'stroke', vehicle: actor, points: [inkEnd, point]});
      }
      return;
    }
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
    if (paperFull) {
      setFeedback({note: fullPaperNote});
      return;
    }
    suppressClick.current = false;
    let paint: PaintGesture | undefined;
    const surface = wetInk.current;
    if (surface) {
      const {width, height} = surface.getBoundingClientRect();
      if (width && height) {
        const start = places.get(snapshot.cars[vehicle])!;
        paint = {points: [drawnPosition(vehicle) ?? {x: start.x / 100, y: start.y / 100}], width, height, drawnLength: 0};
        const scale = Math.min(window.devicePixelRatio || 1, 1.5);
        surface.width = Math.round(width * scale);
        surface.height = Math.round(height * scale);
        surface.getContext('2d')?.setTransform(scale, 0, 0, scale, 0, 0);
      }
    }
    gesture.current = {vehicle, pointer: event.pointerId, x: event.clientX, y: event.clientY, moved: false, paint};
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function trackDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = gesture.current;
    const actor = drag && actors.current.get(drag.vehicle);
    if (!drag || !actor || drag.pointer !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    drag.moved = true;
    const paint = drag.paint;
    if (paint) {
      const first = paint.points[0];
      const current = {x: clampToPaper(first.x + dx / paint.width), y: clampToPaper(first.y + dy / paint.height)};
      const last = paint.points.at(-1)!;
      const length = Math.hypot((current.x - last.x) * paint.width, (current.y - last.y) * paint.height);
      if (length < 2) return;
      if (paint.points.length >= maximumInkPoints) paint.points = paint.points.filter((_, index) => index % 2 === 0);
      paint.points.push(current);
      actor.style.transform = transformAt(pointOnBoard(current));
      const ink = wetInk.current?.getContext('2d');
      if (ink) {
        const dots = snapshot.choices.tread === 'circle';
        ink.beginPath();
        ink.lineCap = 'round';
        ink.lineWidth = dots ? 4 : 6;
        ink.strokeStyle = snapshot.choices.ink ?? '#375a46';
        ink.setLineDash(dots ? [1, 6] : [5, 5]);
        ink.lineDashOffset = -paint.drawnLength;
        ink.moveTo(last.x * paint.width, last.y * paint.height);
        ink.lineTo(current.x * paint.width, current.y * paint.height);
        ink.stroke();
      }
      paint.drawnLength += length;
      return;
    }
    actor.style.transform = `${transformAt(places.get(snapshot.cars[drag.vehicle])!)} translate(${dx}px, ${dy}px)`;
  }

  function finishDrag(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const drag = gesture.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    if (drag.paint && !cancelled) trackDrag(event);
    gesture.current = undefined;
    if (!drag.moved) return;
    suppressClick.current = true;
    const actor = actors.current.get(drag.vehicle);
    const origin = drawnPosition(drag.vehicle);
    if (actor) actor.style.transform = transformAt(origin ? pointOnBoard(origin) : places.get(snapshot.cars[drag.vehicle])!);
    if (drag.paint) {
      const surface = wetInk.current;
      if (surface) surface.width = 1;
      if (!cancelled && drag.paint.points.length > 1) {
        setSelected(drag.vehicle);
        execute({kind: 'stroke', vehicle: drag.vehicle, points: drag.paint.points});
      }
      return;
    }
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

  function undo(index = board.undo.length - 1, note = '已撤回一步。') {
    const previous = board.undo[index];
    if (!previous) return;
    setOffered([]);
    setPreview(undefined);
    setFeedback({note});
    setRestartVariant(undefined);
    setSaveStatus('idle');
    store({...board, snapshot: previous, undo: board.undo.slice(0, index), artwork: board.artwork && {...board.artwork, saved: false}});
  }

  function takeGuideAction({command, destination}: StepChoice) {
    setSelected(command.vehicle);
    if (command.kind === 'drive' && destination) {
      chooseStop(destination, command.vehicle);
    } else {
      execute(command);
    }
  }

  function restart(variant: number) {
    saveWorkshop(draftKey, carId, {variant, snapshot: startScenario(mission.scenarios[variant]), undo: []});
    if (storyPlay) rememberStoryPlay(storyPlay.book.id, storyPlay.choice.id, false);
    afterRestart();
  }

  function requestRestart(variant: number) {
    if (scenario.freeDraw && saveStatus !== 'saved' && snapshot.runs.some(run => run.points)) {
      setRestartVariant(current => current === variant ? undefined : variant);
    } else {
      restart(variant);
    }
  }

  async function saveDrawing() {
    if (savingWork.current || saveStatus === 'saved') return;
    savingWork.current = true;
    const drawing = snapshot.runs.flatMap(run => {
      const stamp = ({x, y}: InkPoint): Mark => ({x, y, color: run.ink ?? '#375a46', shape: run.tread === 'circle' ? 'circle' : 'stripe'});
      if (run.points) return sampleInk(run.points).map(stamp);
      return run.stops.slice(1).flatMap((id, index) => {
        const a = places.get(run.stops[index])!, b = places.get(id)!;
        const count = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 4));
        return Array.from({length: count}, (_, step) => stamp({
          x: (a.x + ((b.x - a.x) * step) / count) / 100,
          y: (a.y + ((b.y - a.y) * step) / count) / 100,
        }));
      });
    });
    const marks = scenario.freeDraw && drawing.length > 100
      ? Array.from({length: 100}, (_, index) => drawing[Math.round(index * (drawing.length - 1) / 99)])
      : drawing.slice(-100);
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
  const progressMessage = feedback?.note ?? (complete ? '' : scenario.testTrack ? '先试跑一次，看看哪里卡住。'
    : scenario.freeDraw ? '推着小车画轮印，也可以点画纸上的地点。'
    : scenario.experiment ? '每次换一项，把两个结果留在一起看。' : '点一个地点，或把小车拖过去。');
  const problemRoad = scenario.roads.find(road => road.id === feedback?.blocked?.road);
  const problemStart = problemRoad && places.get(problemRoad.from);
  const problemEnd = problemRoad && places.get(problemRoad.to);
  const problemSpot = problemStart && problemEnd ? {
    left: `${(problemStart.x + problemEnd.x) / 2}%`, top: `${(problemStart.y + problemEnd.y) / 2}%`,
  } : undefined;

  const parkingPairs = storyPlay && scenario.goal.kind === 'park' && Object.keys(scenario.goal.cars).length > 1
    ? Object.entries(scenario.goal.cars) : [];
  const crossing = storyPlay && mission.id === 'E03' ? places.get('junction') : undefined;
  const matchingMark = (vehicle?: string, stop?: string) => matchSymbols[parkingPairs.findIndex(pair => vehicle ? pair[0] === vehicle : pair[1] === stop)];
  const guide = storyPlay && <StoryNextStep step={guided} progressing={moving} planning={planning && !trialPath && offered.length === 0} listening={narration.listeningId === guideClip}
    onListen={() => narration.toggle(guideClip)} onAction={takeGuideAction} onStop={stopRun} undoWet={dryTurn >= 0}
    onPreview={choice => {if (offered.length && choice.command.kind === 'drive') setPreview(choice.command.path);}}
    stalled={!!feedback?.blocked}
    onUndo={guideUndo ? () => dryTurn >= 0 ? undo(dryTurn, '画纸回到了淋雨前。') : undo() : undefined}
    continueHref={complete && !moving ? continueHref : undefined}
    onContinue={() => rememberStoryPlay(storyPlay.book.id, storyPlay.choice.id, true)}/>;

  const hasExtraTools = !!(scenario.testTrack || controls.some(control => control.options.length > 1) ||
    cargoHere.length || onBoard.length || scenario.experiment || scenario.rescue?.helper === car.id);
  const workshopTools = scenario.testTrack ? <TrackBench controls={controls} choices={snapshot.choices} moving={moving} complete={complete}
      select={(control, choice) => execute({kind: 'choose', vehicle: car.id, control, choice})}
      test={() => chooseStop(scenario.stops.at(-1)!.id)}/> : <div className="workshop-tools" aria-disabled={moving}>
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
    </div>;

  return <section className="town-workshop" aria-labelledby="workshop-title" data-mission={mission.id} data-variant={scenario.id} data-story-workshop={!!storyPlay}
    onKeyDown={event => { if (event.key === 'Escape') { if (moving) stopRun(); else { setOffered([]); setPreview(undefined); } } }}>
    <header className="workshop-header">
      <a className="picture-button" href={backHref} data-town-back data-town-back-via={backVia} aria-label={backLabel}><ArrowLeft/></a>
      <div><h1 id="workshop-title">{storyPlay ? storyPlay.book.title : mission.name}</h1><p>{storyPlay ? storyPlay.choice.playLabel : scenario.prompt}</p></div>
      {!storyPlay && listenButton}
    </header>
    {storyPlay && plotStage && <aside className="workshop-story-scene" aria-label="故事旁白" data-story-stage={plotStage}>
      <StoryArtwork name={storyPlay.choice.result.art}/>
      <div className="workshop-story-copy">
        <p aria-live={settings.sound ? 'off' : 'polite'}>{storyCopy}</p>
        {storyPlayStages.map(stage => <span key={stage} aria-hidden="true">{storyPlay.choice.play[stage]}</span>)}
      </div>
      {interruptedStory ? <span className="workshop-listen-gap" aria-hidden="true"/> : listenButton}
    </aside>}
    {guide}
    <div className="workshop-stage" data-routing={!moving && offered.length > 0}>
    <div ref={boardElement} className="workshop-board" data-science={!!scenario.experiment} data-track={scenario.testTrack} data-paper={scenario.freeDraw}
      data-night={storyPlay && scenario.experiment?.lamp ? true : undefined}
      aria-label={scenario.testTrack ? '试车场' : '小车棋盘'} role="group" aria-busy={moving}>
      {scenario.testTrack ? <TrackObstacles track={scenario.testTrack} blocked={feedback?.blocked} at={place} previous={lastTrackStop}/>
        : !scenario.experiment && <RoadDrawing {...{scenario, state: snapshot, preview}} alternatives={offered}
          blocked={feedback?.blocked} trails={mission.family === 'creation'}/>}
      {crossing && <span className="workshop-crosswalk" style={positionAt(crossing)}
        data-crossed={snapshot.choices.walk === 'on'} aria-hidden="true"><PlaySymbol name="friend"/></span>}
      {scenario.freeDraw && <canvas className="workshop-roads" ref={wetInk} aria-hidden="true"/>}
      {!scenario.testTrack && !(storyPlay && scenario.experiment?.lamp) && <span className="workshop-foliage" aria-hidden="true"><PlaySymbol name={mission.family === 'creation' ? 'palette' : 'tree'}/></span>}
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
          const artwork = getCar(vehicle.appearance ?? carId)?.game;
          const image = artwork?.top;
          const carried = (scenario.cargo ?? []).filter(({id}) => snapshot.cargo[id].at === 'car' && snapshot.cargo[id].id === vehicle.id);
          const mark = matchingMark(vehicle.id);
          const position = drawnPosition(vehicle.id);
          return <div className="workshop-vehicle-layer" key={vehicle.id} data-unit={vehicle.id} data-stop={at.id}
            style={{transform: transformAt(position ? pointOnBoard(position) : at)}} ref={node => { if (node) actors.current.set(vehicle.id, node); else actors.current.delete(vehicle.id); }}>
            <button type="button" className="workshop-vehicle" data-size={vehicle.profile} data-guided={guided?.vehicle === vehicle.id && !moving && !planning} aria-label={vehicle.title} aria-pressed={car.id === vehicle.id}
              aria-disabled={moving}
              onPointerDown={event => beginDrag(event, vehicle.id)} onPointerMove={trackDrag}
              onPointerUp={event => finishDrag(event)} onPointerCancel={event => finishDrag(event, true)}
              onLostPointerCapture={event => finishDrag(event, true)}
              onClick={() => {
                if (suppressClick.current) { suppressClick.current = false; return; }
                if (!moving) {
                  setSelected(vehicle.id === selected ? undefined : vehicle.id);
                  setOffered([]); setPreview(undefined);
                  setFeedback(paperFull ? {note: fullPaperNote} : undefined);
                }
              }}>
              {scenario.testTrack ? <TrackCar image={artwork?.side} body={snapshot.choices.body} wheels={snapshot.choices.wheels}/>
                : image ? <CarThumbnail imageId={image}/> : <PlaySymbol name="car"/>}
              {vehicle.marker && <span className="workshop-flag" data-color={vehicle.marker} aria-hidden="true"/>}
              {mark && <span className="story-pair-mark"><PlaySymbol name={mark}/></span>}
              {carried.length > 0 && <span className="workshop-load"><PlaySymbol name={storyPlay ? carried[0].symbol : 'box'}/>{carried.length}</span>}
            </button>
          </div>;
        })}
        {scenario.stops.map(stop => {
          const blocked = feedback?.blocked?.stop === stop.id;
          const objects = (scenario.cargo ?? []).filter(({id}) => snapshot.cargo[id].at === 'stop' && snapshot.cargo[id].id === stop.id);
          const mark = matchingMark(undefined, stop.id);
          return <button key={stop.id} className="workshop-stop" type="button" style={positionAt(stop)} data-blocked={!!blocked}
            data-guided={guided?.target === stop.id && !moving && !planning} aria-label={stop.title} aria-disabled={moving} onClick={() => chooseStop(stop.id)}>
            <PlaySymbol name={blocked ? 'stop' : storyPlay && objects.length ? objects[0].symbol : stop.symbol}/>
            {mark && <span className="story-pair-mark"><PlaySymbol name={mark}/></span>}
            <span>{stop.title}{objects.length > 0 && <small>{objects.length}</small>}</span>
          </button>;
        })}
        {!scenario.testTrack && problemSpot && <span className="workshop-blocked-road" style={problemSpot} aria-hidden="true"><PlaySymbol name="stop"/></span>}
      </>}
    </div>
    {!storyPlay && !moving && offered.length > 0 && <div className="workshop-actions workshop-route-tray" role="group" aria-label="选择路线">
      {offered.map((path, index) => <button key={path.roads.join('/')} data-route={path.roads.join('/')} data-preview={preview === path}
        type="button" className="button" onFocus={() => setPreview(path)} onPointerEnter={() => setPreview(path)}
        onClick={() => execute({kind: 'drive', vehicle: car.id, path}, true)}>
        <span className="workshop-route-marker" aria-hidden="true">{index + 1}</span>{routeTitle(scenario, path)}
        {offered.some((other, i) => i !== index && routeTitle(scenario, other) === routeTitle(scenario, path)) && <span className="sr-only">，路线 {index + 1}</span>}
      </button>)}
    </div>}
    </div>
    {(!storyPlay && progressMessage || board.undo.length > 0) && <div className="workshop-feedback">
      {!storyPlay && <p role="status">{progressMessage && <><PlaySymbol name={feedback?.blocked ? 'stop' : complete ? 'check' : 'hand'}/>{progressMessage}</>}</p>}
      {moving ? !storyPlay && <button className="button" type="button" onClick={stopRun}>停止试跑</button>
        : board.undo.length > 0 && <button className="button" type="button" onClick={() => undo()}><RotateCcw/>撤回一步</button>}
    </div>}
    {storyPlay ? !complete && hasExtraTools && <details className="story-extra-tools">
      <summary>自己试别的办法</summary>
      {workshopTools}
    </details> : workshopTools}
    {complete && !moving && <div className="workshop-finish">
      <p><Check/>{scenario.success}</p>
      {mission.family === 'creation' && <div className="workshop-actions workshop-work">
        {mission.id === 'A01' && <label>海报名称（可留空）<input value={caption} maxLength={80} disabled={saveStatus === 'saving'}
          onChange={event => { store({...board, artwork: {id: workId, caption: event.target.value, saved: false}}); setSaveStatus('idle'); }}/></label>}
        <button className={scenario.freeDraw && !continueHref ? 'button primary' : 'button'} type="button" disabled={saveStatus === 'saving' || saveStatus === 'saved'}
          onClick={() => void saveDrawing()}><Save/>{saveStatus === 'saving' ? '正在保存…' : saveStatus === 'saved' ? '已存到车库' : saveStatus === 'failed' ? '重试保存' : mission.id === 'A01' ? '保存海报' : '保存作品'}</button>
        {saveStatus === 'saved' && <a className="button" href="#/garage">去车库看作品<ArrowRight/></a>}
      </div>}
      <div className="workshop-actions">
        <button className="button" type="button" onClick={() => requestRestart(board.variant)}><RotateCcw/>再玩这题</button>
        {!continueHref && <button className={scenario.freeDraw ? 'button' : 'button primary'} type="button"
            onClick={() => requestRestart(board.variant === 0 ? 1 : 0)}>换个题面<ArrowRight/></button>}
        {!continueHref && nextTitle && <a className="button" href={nextHref}>{nextTitle}<ArrowRight/></a>}
        {(mission.family === 'creation' || mission.id === 'C02') && <button type="button" className="button" onClick={replay}><Play/>重放路线</button>}
      </div>
      {restartVariant !== undefined && <div className="workshop-restart">
        <p role="status">{saveStatus === 'saved' ? '画已经存好了。' : '这张画还没保存。'}</p>
        <div className="workshop-actions">
          <button className="button" type="button" onClick={() => setRestartVariant(undefined)}>继续画</button>
          <button className="button" type="button" disabled={saveStatus === 'saving'}
            onClick={() => restart(restartVariant)}>{saveStatus === 'saved' ? '打开新画纸' : '舍弃这张，打开新画纸'}</button>
        </div>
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
