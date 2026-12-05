import {useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent} from 'react';
import {flushSync} from 'react-dom';
import {PlaySymbol} from '../components/PlaySymbol';
import {ArrowLeft, Pause, RotateCcw, Volume2} from '../components/TownIcons';
import profiles from '../../content/vehicle-profiles.json';
import {assetUrl, getCar, type Car} from '../domain/content';
import {creekLine, creekLines, type CreekVoice} from '../domain/voice-lines';
import {
  canCrossCreek, canDriveCreek, canLaunchCreek, commitCreek, creekBridge, creekStops,
  loadCreek, playCreek, saveCreek, undoCreek,
  type CreekAction, type CreekGame, type CreekResult, type CreekState, type CreekStop, type CreekTrail,
} from '../game/town/creek';
import {useWorkshopNarration} from '../hooks/useWorkshopNarration';
import './creek.css';

type Point = {x: number; y: number};
type Actor = 'car' | 'partner';
type Motion = {actor: Actor; animation: Animation};
type TouchPress = {id: number; button: HTMLButtonElement | null; point: Point};
type Gesture = {id: number; start: Point; current: Point; box: DOMRect; activated: boolean; frame?: number};

const farPartner = {x: 82, y: 58};
const homePartner = {x: 17, y: 32};
const westCrossing = {x: 42, y: 58};
const eastCrossing = {x: 61, y: 58};
const stopLabels: Record<CreekStop, string> = {
  yard: '开回出发处', ramp: '从弹力坡试跳', plate: '把车开上压板',
  bank: '开到近岸桥口', meadow: '开到对岸草地', hinge: '开到对岸桥口',
};
const stops = Object.keys(creekStops) as CreekStop[];
const curve = 'cubic-bezier(.22,.64,.32,1)';
const minimumGesture = 9;

function position({x, y}: Point): CSSProperties {
  return {left: `${x}%`, top: `${y}%`};
}

function drivingPath(trail: CreekTrail): Point[] {
  const from = creekStops[trail.from];
  const to = creekStops[trail.to];
  if (trail.kind === 'jump') return [from, {x: 35, y: 48}, {x: 54, y: 38}, to];
  if (from.bank === to.bank) return [from, to];
  return from.bank === 'west' ? [from, westCrossing, eastCrossing, to] : [from, eastCrossing, westCrossing, to];
}

function makeFrames(points: Point[], begin: Point, box: DOMRect, jumping: boolean): Keyframe[] {
  return points.map((point, index) => {
    const dx = (point.x - begin.x) * box.width / 100;
    const dy = (point.y - begin.y) * box.height / 100;
    const scale = jumping && index === points.length - 2 ? 1.18 : 1;
    return {transform: `translate3d(${dx}px,${dy}px,0) scale(${scale})`};
  });
}

function creekVoiceFor(state: CreekState): CreekVoice {
  if (state.partner === 'home') return 'home';
  if (state.latched) return 'latch';
  if (state.car === 'plate') return 'plate';
  if (creekStops[state.car].bank === 'east') return 'jump';
  return state.car === 'bank' ? 'short' : 'intro';
}

function Tracks({trails}: {trails: CreekTrail[]}) {
  return <div className="creek-tracks" aria-hidden="true">{trails.flatMap((trail, index) => {
    const path = drivingPath(trail);
    // The airborne part leaves no tire tracks on the water.
    const sections = trail.kind === 'jump' ? [[path[0], path[1]], [{x: 67, y: 44}, path[3]]]
      : path.slice(1).map((point, i) => [path[i], point]);
    return sections.map(([from, to], segment) => {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      return <i key={`${index}-${segment}`} style={{
        ...position(from), '--trail-x': dx / 100, '--trail-y': dy / 100,
        '--trail-opacity': (index + 2) / (trails.length + 2),
      } as CSSProperties}/>;
    });
  })}</div>;
}

function CarPicture({car, fallback}: {car: Car; fallback?: string}) {
  const image = car.game?.top;
  const [failed, setFailed] = useState(false);
  return image && !failed
    ? <img draggable={false} src={assetUrl(image)} alt="" onError={() => setFailed(true)}/>
    : <PlaySymbol name={fallback ?? 'car'}/>;
}

export function Creek({car, backHref, sound}: {car: Car; backHref: string; sound: boolean}) {
  const [game, setGame] = useState<CreekGame>(loadCreek);
  const [notice, setNotice] = useState<CreekVoice>();
  const [selected, setSelected] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [motionActor, setMotionActor] = useState<Actor>();
  const [paused, setPaused] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLButtonElement>(null);
  const partner = useRef<HTMLButtonElement>(null);
  const motion = useRef<Motion | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const handledDrag = useRef(false);
  const touch = useRef<TouchPress | null>(null);
  const state = game.state;
  const bridge = creekBridge(state);
  const open = canCrossCreek(state);
  const body = profiles.find(profile => profile.id === car.id)?.bodyStyle ?? '';
  const longCar = /大型|皮卡|厢|旅行车/.test(body);
  const farCrank = creekStops[state.car].bank === 'east';
  const event = notice ?? creekVoiceFor(state);
  const voice = creekLine(event);
  const narration = useWorkshopNarration(voice, sound);
  const partnerCar = getCar('CAR24')!;

  function clearGesture() {
    if (gesture.current?.frame !== undefined) cancelAnimationFrame(gesture.current.frame);
    player.current?.style.removeProperty('--creek-drag-x');
    player.current?.style.removeProperty('--creek-drag-y');
    scene.current?.style.removeProperty('--creek-pull');
    scene.current?.removeAttribute('data-grabbing');
    gesture.current = null;
  }

  useEffect(() => () => {
    motion.current?.animation.cancel();
    motion.current = null;
    if (gesture.current?.frame !== undefined) cancelAnimationFrame(gesture.current.frame);
  }, []);

  function save(next: CreekGame) {
    setGame(next);
    setSaveFailed(!saveCreek(next));
  }

  function settle(result: CreekResult) {
    if (result.state !== state) save(commitCreek(game, result.state));
    setSelected(false);
    setNotice(result.event);
  }

  function run(action: CreekAction | undefined, released?: Point) {
    if (motion.current) return;
    const result = action ? playCreek(state, action) : {state};
    const actor = action?.type === 'partner' ? 'partner' : 'car';
    const mover = actor === 'car' ? player.current : partner.current;
    const box = scene.current?.getBoundingClientRect();
    const crossing = result.state.partner !== state.partner;
    const track = result.trail;
    if (!mover?.animate || !box || matchMedia('(prefers-reduced-motion: reduce)').matches || (!track && !crossing && !released)) {
      settle(result);
      return;
    }

    const origin = actor === 'car' ? creekStops[state.car] : state.partner === 'far' ? farPartner : homePartner;
    const drivePath = track ? drivingPath(track) : [origin];
    const points = crossing ? state.partner === 'far'
      ? [farPartner, eastCrossing, westCrossing, {x: 25, y: 49}, homePartner]
      : [homePartner, {x: 25, y: 49}, westCrossing, eastCrossing, farPartner]
      : released ? action?.type === 'launch' ? [released, ...drivePath] : [released, drivePath.at(-1)!] : drivePath;
    const animation = mover.animate(makeFrames(points, origin, box, track?.kind === 'jump'), {
      duration: crossing ? 930 : track?.kind === 'jump' ? 620 : released ? 180 : 360,
      easing: curve,
      fill: 'forwards',
    });
    const running: Motion = {actor, animation};
    motion.current = running;
    setMotionActor(actor);
    void animation.finished.then(() => {
      if (motion.current !== running) return;
      motion.current = null;
      flushSync(() => {
        settle(result);
        setMotionActor(undefined);
        setPaused(false);
      });
      animation.cancel();
    }, () => {});
  }

  function toggleMotion(actor: Actor) {
    const active = motion.current;
    if (active?.actor !== actor) return;
    if (active.animation.playState === 'paused') {
      active.animation.play();
      setPaused(false);
    } else {
      active.animation.pause();
      setPaused(true);
    }
  }

  function rewind() {
    if (motion.current) {
      motion.current.animation.cancel();
      motion.current = null;
      setMotionActor(undefined);
      setPaused(false);
      return;
    }
    clearGesture();
    const next = undoCreek(game);
    if (next === game) return;
    save(next);
    setNotice(undefined);
    setSelected(false);
  }

  function startDrag(e: ReactPointerEvent<HTMLButtonElement>) {
    handledDrag.current = false;
    if (e.button !== 0 || gesture.current || motion.current || !scene.current) return;
    const start = {x: e.clientX, y: e.clientY};
    gesture.current = {id: e.pointerId, start, current: start, box: scene.current.getBoundingClientRect(), activated: false};
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function moveDrag(e: ReactPointerEvent<HTMLButtonElement>) {
    const drag = gesture.current;
    if (!drag || drag.id !== e.pointerId) return;
    drag.current = {x: e.clientX, y: e.clientY};
    const x = drag.current.x - drag.start.x;
    const y = drag.current.y - drag.start.y;
    if (!drag.activated && Math.hypot(x, y) < minimumGesture) return;
    drag.activated = true;
    if (drag.frame !== undefined) return;
    drag.frame = requestAnimationFrame(() => {
      drag.frame = undefined;
      const dx = drag.current.x - drag.start.x;
      const dy = drag.current.y - drag.start.y;
      const power = canLaunchCreek(state.car) ? Math.max(0, Math.min(1, -dx / (drag.box.width * .17))) : 0;
      scene.current?.setAttribute('data-grabbing', 'true');
      scene.current?.style.setProperty('--creek-pull', String(power));
      player.current?.style.setProperty('--creek-drag-x', `${dx}px`);
      player.current?.style.setProperty('--creek-drag-y', `${dy}px`);
    });
  }

  function finishDrag(e: ReactPointerEvent<HTMLButtonElement>) {
    const drag = gesture.current;
    if (!drag || drag.id !== e.pointerId) return;
    handledDrag.current = drag.activated;
    clearGesture();
    if (!drag.activated || e.type !== 'pointerup') return;
    const dx = e.clientX - drag.start.x;
    const dy = e.clientY - drag.start.y;
    const origin = creekStops[state.car];
    const released = {x: origin.x + dx / drag.box.width * 100, y: origin.y + dy / drag.box.height * 100};
    if (canLaunchCreek(state.car) && dx < -minimumGesture && -dx > Math.abs(dy) * 1.3) {
      run({type: 'launch', distance: -dx / drag.box.width * 540, longCar}, released);
      return;
    }
    const target = {x: (e.clientX - drag.box.left) / drag.box.width * 100, y: (e.clientY - drag.box.top) / drag.box.height * 100};
    const nearby = stops.map(stop => ({stop, space: Math.hypot(creekStops[stop].x - target.x, creekStops[stop].y - target.y)}))
      .sort((a, b) => a.space - b.space)[0];
    const action = nearby.space <= 16 && canDriveCreek(state, nearby.stop)
      ? {type: 'drive', to: nearby.stop} as const : undefined;
    run(action, released);
  }

  function tapCar() {
    if (handledDrag.current) {
      handledDrag.current = false;
      return;
    }
    if (motion.current) {
      toggleMotion('car');
      return;
    }
    setSelected(value => !value);
  }

  function touchStart(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'touch' || touch.current) return;
    const button = e.target instanceof Element ? e.target.closest('button') : null;
    touch.current = {id: e.pointerId, button, point: {x: e.clientX, y: e.clientY}};
  }

  function touchEnd(e: ReactPointerEvent<HTMLDivElement>) {
    const start = touch.current;
    if (!start || start.id !== e.pointerId) return;
    touch.current = null;
    if (e.type !== 'pointerup' || Math.hypot(e.clientX - start.point.x, e.clientY - start.point.y) >= minimumGesture) return;
    if (!start.button) setSelected(false);
    else if (!start.button.disabled) start.button.click();
  }

  function ignoreNativeTap(e: ReactMouseEvent<HTMLDivElement>) {
    const event = e.nativeEvent as PointerEvent & {sourceCapabilities?: {firesTouchEvents: boolean}};
    if (event.pointerType === 'touch' || event.sourceCapabilities?.firesTouchEvents) e.stopPropagation();
  }

  const partnerPosition = state.partner === 'home' ? homePartner : farPartner;
  return <article className="creek-page">
    <header className="creek-heading">
      <a className="picture-button" data-town-back href={backHref} aria-label="回到小镇"><ArrowLeft/></a>
      <h1>两辆小车，一条小溪</h1>
      <div className="creek-tools">
        <button type="button" className="picture-button" aria-label={narration.listening ? '停止朗读' : '听这一段'}
          aria-pressed={narration.listening} onClick={() => narration.toggle()}>{narration.listening ? <Pause/> : <Volume2/>}</button>
        <button type="button" className="picture-button" aria-label="撤回一步" disabled={!game.undo.length && !motionActor}
          onClick={rewind}><RotateCcw/></button>
      </div>
    </header>
    <div ref={scene} className="creek-scene" role="region" aria-label="溪谷" data-bridge={bridge} data-car-stop={state.car}
      data-partner={state.partner} data-motion={motionActor} data-paused={paused}
      onPointerDown={touchStart} onPointerUp={touchEnd} onPointerCancel={touchEnd} onClickCapture={ignoreNativeTap}
      onClick={e => {if (e.target instanceof Element && !e.target.closest('button')) setSelected(false);}}>
      <div className="creek-road creek-road-west" aria-hidden="true"/>
      <div className="creek-road creek-road-east" aria-hidden="true"/>
      <div className="creek-road creek-road-yard" aria-hidden="true"/>
      <div className="creek-bank-pier creek-bank-pier-west" aria-hidden="true"/>
      <div className="creek-bank-pier creek-bank-pier-east" aria-hidden="true"/>
      <div className="creek-garage" data-lit={state.partner === 'home'} aria-hidden="true">
        <PlaySymbol name="garage"/><span/>
      </div>
      <div className="creek-bridge" aria-hidden="true"><i/><i/></div>
      <div className="creek-arm" aria-hidden="true"/>
      <Tracks trails={state.trails}/>
      {stops.filter(stop => stop !== 'plate' && stop !== 'hinge').map(stop => {
        const ramp = stop === 'ramp' && canLaunchCreek(state.car);
        return <button key={stop} type="button" className={`creek-stop creek-stop-${stop}`} style={position(creekStops[stop])}
          aria-label={ramp ? stopLabels.ramp : stop === 'ramp' ? '开到弹力坡' : stopLabels[stop]}
          disabled={(!ramp && !canDriveCreek(state, stop)) || !!motionActor}
          onClick={() => run(ramp ? {type: 'launch', distance: state.car === 'bank' ? 62 : 26, longCar} : {type: 'drive', to: stop})}>
          {stop === 'ramp' && <span className="creek-spring" aria-hidden="true"/>}
        </button>;
      })}
      <button type="button" className="creek-plate" style={position(creekStops.plate)} aria-label={stopLabels.plate}
        disabled={!canDriveCreek(state, 'plate') || !!motionActor} onClick={() => run({type: 'drive', to: 'plate'})}><span aria-hidden="true">⌄</span></button>
      <button type="button" className="creek-latch" style={position(creekStops.hinge)}
        aria-label={state.latched ? '木桥已经固定' : '转动桥柄，把木桥放下来'}
        disabled={!farCrank || state.latched || !!motionActor} onClick={() => run({type: 'latch'})}>
        <span className="creek-handle" aria-hidden="true"/>
      </button>
      <button ref={partner} type="button" className="creek-car creek-partner" style={position(partnerPosition)}
        aria-label={motionActor === 'partner' ? paused ? '让小蓝车继续走' : '让小蓝车停一下'
          : state.partner === 'home' ? '让小蓝车再走一趟' : '请小蓝车过溪回家'}
        disabled={!!motionActor && motionActor !== 'partner'} data-waiting={!open && state.partner === 'far'}
        data-returning={state.partner === 'home' && motionActor === 'partner'}
        onClick={() => motion.current ? toggleMotion('partner') : run({type: 'partner'})}>
        <CarPicture car={partnerCar}/><span className="creek-blue-flag" aria-hidden="true"/>
      </button>
      <button ref={player} type="button" className="creek-car creek-driver" style={position(creekStops[state.car])}
        data-long={longCar} aria-pressed={selected}
        aria-label={motionActor === 'car' ? paused ? '让我的车继续走' : '停一下我的车'
          : canLaunchCreek(state.car) ? '我的小车，往后拉可以试跳' : '我的小车'}
        disabled={!!motionActor && motionActor !== 'car'}
        onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={finishDrag}
        onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}
        onClick={tapCar}><CarPicture key={car.id} car={car}/></button>
    </div>
    <p className="creek-caption" role="status">{creekLines[event]}</p>
    {saveFailed && <div className="creek-retry" role="status"><span>这次进度还没有保存。</span><button type="button" onClick={() => save(game)}>重试保存</button></div>}
  </article>;
}
