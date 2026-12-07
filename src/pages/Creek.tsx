import {useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent} from 'react';
import {flushSync} from 'react-dom';
import {PlaySymbol} from '../components/PlaySymbol';
import {ArrowLeft, Pause, RotateCcw, Volume2} from '../components/TownIcons';
import profiles from '../../content/vehicle-profiles.json';
import {assetUrl, getCar, type Car} from '../domain/content';
import {creekLine, creekLines, type CreekVoice} from '../domain/voice-lines';
import {
  canCrossCreek, canDriveCreek, canLaunchCreek, commitCreek, creekBridge, creekStops, launchLength,
  loadCreek, playCreek, saveCreek, undoCreek,
  type CreekAction, type CreekGame, type CreekResult, type CreekState, type CreekStop, type CreekTrail,
} from '../game/town/creek';
import {creekMotion, drivingPath, farPartner, homePartner, type CreekMotionKind, type CreekPoint} from '../game/town/creek-motion';
import {useWorkshopNarration} from '../hooks/useWorkshopNarration';
import './creek.css';

type Point = CreekPoint;
type Actor = 'car' | 'partner';
type Motion = {actor: Actor; animation: Animation; layers: Animation[]};
type Feedback = {id: number; kind: 'bridge' | 'home'};
type TouchPress = {id: number; button: HTMLButtonElement | null; point: Point};
type Gesture = {id: number; start: Point; current: Point; box: DOMRect; activated: boolean; frame?: number};

const stopLabels: Record<CreekStop, string> = {
  yard: '开回出发处', ramp: '从弹力坡试跳', plate: '把车开上压板',
  bank: '开到近岸桥口', meadow: '开到对岸草地', hinge: '开到对岸桥口',
};
const stops = Object.keys(creekStops) as CreekStop[];
const minimumGesture = 9;

function position({x, y}: Point): CSSProperties {
  return {left: `${x}%`, top: `${y}%`};
}

function CreekFeedback({kind}: {kind: Feedback['kind']}) {
  return <div className={`creek-feedback creek-feedback-${kind}`} aria-hidden="true">
    {kind === 'bridge' ? <><i/><i/></> : <><i/><i/><i/><i/><i/></>}
  </div>;
}

function CarLayers({car, flag}: {car: Car; flag?: boolean}) {
  return <>
    <span className="creek-car-shadow" aria-hidden="true"/>
    <span className="creek-car-body">
      <CarPicture car={car}/>
      {flag && <span className="creek-blue-flag" aria-hidden="true"/>}
      <span className="creek-headlamps" aria-hidden="true"/>
      <span className="creek-brake" aria-hidden="true"/>
    </span>
  </>;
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
    const sections = trail.kind === 'jump' ? [[path[0], path[1]], [path[2], path[3]]]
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
  const [motionKind, setMotionKind] = useState<CreekMotionKind>();
  const [lifting, setLifting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>();
  const noticeCount = useRef(0);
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
    scene.current?.removeAttribute('data-charged');
    scene.current?.removeAttribute('data-pulling');
    gesture.current = null;
  }

  useEffect(() => () => {
    motion.current?.animation.cancel();
    motion.current?.layers.forEach(layer => layer.cancel());
    motion.current = null;
    if (gesture.current?.frame !== undefined) cancelAnimationFrame(gesture.current.frame);
  }, []);

  function save(next: CreekGame) {
    setGame(next);
    setSaveFailed(!saveCreek(next));
  }

  function settle(result: CreekResult) {
    if (result.state !== state) save(commitCreek(game, result.state));
    const opening = bridge === 'raised' && creekBridge(result.state) !== 'raised';
    const kind = result.event === 'home' ? 'home' : opening ? 'bridge' : undefined;
    setFeedback(kind ? {id: ++noticeCount.current, kind} : undefined);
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
    const kind: CreekMotionKind | undefined = crossing ? 'cross'
      : result.event === 'short' || track?.kind === 'jump' ? track?.kind === 'jump' ? 'jump' : 'short'
      : result.event === 'shore' ? 'blocked' : released ? 'return' : track ? 'roll' : undefined;
    if (!mover?.animate || !box || !kind || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      settle(result);
      return;
    }

    const atHome = state.partner === 'home';
    const origin = actor === 'car' ? creekStops[state.car] : atHome ? homePartner : farPartner;
    const path = track ? drivingPath(track) : [origin];
    const points = released ? [released, path.at(-1)!] : path;
    const distance = action?.type === 'launch' ? action.distance : 0;
    const {ground, body, shadow, options} = creekMotion({kind, origin, points, box, atHome, distance});
    const animation = mover.animate(ground, options);
    const layers = [
      mover.querySelector('.creek-car-body')!.animate(body, options),
      mover.querySelector('.creek-car-shadow')!.animate(shadow, options),
    ];
    if (kind === 'jump' || kind === 'short') {
      const takeoff = scene.current?.querySelector('.creek-dust-takeoff');
      const landing = scene.current?.querySelector(kind === 'jump' ? '.creek-dust-land' : '.creek-dust-bank');
      for (const [element, delay] of [[takeoff, kind === 'jump' ? 205 : 155], [landing, kind === 'jump' ? 720 : 375]] as const) {
        if (element) layers.push(element.animate([
          {transform: 'scale(.45)', opacity: 0},
          {transform: 'scale(.9)', opacity: .96, offset: .24},
          {transform: 'scale(1.6)', opacity: 0},
        ], {delay, duration: 205, fill: 'both', easing: 'ease-out'}));
      }
    }
    const running: Motion = {actor, animation, layers};
    motion.current = running;
    setFeedback(undefined);
    setMotionActor(actor);
    setMotionKind(kind);
    setLifting(track?.from === 'plate' && !state.latched);
    void animation.finished.then(() => {
      if (motion.current !== running) return;
      motion.current = null;
      flushSync(() => {
        settle(result);
        setMotionActor(undefined);
        setMotionKind(undefined);
        setLifting(false);
        setPaused(false);
      });
      animation.cancel();
      layers.forEach(layer => layer.cancel());
    }, () => {});
  }

  function toggleMotion(actor: Actor) {
    const active = motion.current;
    if (active?.actor !== actor) return;
    const resume = active.animation.playState === 'paused';
    for (const animation of [active.animation, ...active.layers]) {
      if (resume) animation.play();
      else animation.pause();
    }
    setPaused(!resume);
  }

  function rewind() {
    if (motion.current) {
      motion.current.animation.cancel();
      motion.current.layers.forEach(layer => layer.cancel());
      motion.current = null;
      setMotionActor(undefined);
      setMotionKind(undefined);
      setLifting(false);
      setPaused(false);
      return;
    }
    clearGesture();
    const next = undoCreek(game);
    if (next === game) return;
    save(next);
    setNotice(undefined);
    setFeedback(undefined);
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
      const pulling = canLaunchCreek(state.car) && dx <= -minimumGesture && -dx > Math.abs(dy) * 1.3;
      const distance = pulling ? -dx / drag.box.width * 540 : 0;
      const power = Math.min(1, distance / (longCar ? 53 : 42));
      scene.current?.setAttribute('data-grabbing', 'true');
      scene.current?.toggleAttribute('data-pulling', pulling);
      scene.current?.toggleAttribute('data-charged', pulling && launchLength(distance, longCar) === 'jump');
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

  function tapCar(e: ReactMouseEvent<HTMLButtonElement>) {
    if (handledDrag.current && e.detail > 0) {
      handledDrag.current = false;
      return;
    }
    handledDrag.current = false;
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
      data-partner={state.partner} data-motion={motionActor} data-motion-kind={motionKind} data-lifting={lifting} data-paused={paused}
      onPointerDown={touchStart} onPointerUp={touchEnd} onPointerCancel={touchEnd} onClickCapture={ignoreNativeTap}
      onClick={e => {if (e.target instanceof Element && !e.target.closest('button')) setSelected(false);}}>
      <div className="creek-water-light" aria-hidden="true"><i/><i/><i/></div>
      <div className="creek-road creek-road-west" aria-hidden="true"/>
      <div className="creek-road creek-road-east" aria-hidden="true"/>
      <div className="creek-road creek-road-yard" aria-hidden="true"/>
      <div className="creek-bank-pier creek-bank-pier-west" aria-hidden="true"/>
      <div className="creek-bank-pier creek-bank-pier-east" aria-hidden="true"/>
      <div className="creek-garage" data-lit={state.partner === 'home'} aria-hidden="true">
        <span className="creek-garage-light"/><PlaySymbol name="garage"/><span className="creek-garage-flag"/>
      </div>
      <div className="creek-bridge" aria-hidden="true"><i/><i/><b/></div>
      <div className="creek-road-light creek-road-light-west" aria-hidden="true"/>
      <div className="creek-road-light creek-road-light-east" aria-hidden="true"/>
      <div className="creek-arm" aria-hidden="true"/>
      <Tracks trails={state.trails}/>
      <div className="creek-dust creek-dust-takeoff" aria-hidden="true"/>
      <div className="creek-dust creek-dust-bank" aria-hidden="true"/>
      <div className="creek-dust creek-dust-land" aria-hidden="true"/>
      {feedback && <CreekFeedback key={feedback.id} kind={feedback.kind}/>}
      {stops.filter(stop => stop !== 'plate' && stop !== 'hinge').map(stop => {
        const ramp = stop === 'ramp' && canLaunchCreek(state.car);
        return <button key={stop} type="button" className={`creek-stop creek-stop-${stop}`} style={position(creekStops[stop])}
          aria-label={ramp ? stopLabels.ramp : stop === 'ramp' ? '开到弹力坡' : stopLabels[stop]}
          disabled={(!ramp && !canDriveCreek(state, stop)) || !!motionActor}
          onClick={() => run(ramp ? {type: 'launch', distance: state.car === 'bank' ? 62 : 26, longCar} : {type: 'drive', to: stop})}>
          {stop === 'ramp' && <span className="creek-spring" aria-hidden="true"><i/><i/><i/></span>}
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
        <CarLayers car={partnerCar} flag/>
      </button>
      <button ref={player} type="button" className="creek-car creek-driver" style={position(creekStops[state.car])}
        data-long={longCar} aria-pressed={selected}
        aria-label={motionActor === 'car' ? paused ? '让我的车继续走' : '停一下我的车'
          : canLaunchCreek(state.car) ? '我的小车，往后拉可以试跳' : '我的小车'}
        disabled={!!motionActor && motionActor !== 'car'}
        onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={finishDrag}
        onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}
        onClick={tapCar}>
        <span className="creek-charge" aria-hidden="true"><i/><i/><i/></span>
        <CarLayers key={car.id} car={car}/>
      </button>
    </div>
    <p className="creek-caption" role="status">{creekLines[event]}</p>
    {saveFailed && <div className="creek-retry" role="status"><span>这次进度还没有保存。</span><button type="button" onClick={() => save(game)}>重试保存</button></div>}
  </article>;
}
