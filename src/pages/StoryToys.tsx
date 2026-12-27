import {saveValue} from '../game/valley/trip';
import {FinishBadge} from '../components/FinishBadge';
import {isStop, relayNext} from '../domain/expeditions';
import {finishStop, rememberStop, stationNumberFor} from '../services/story-moments';
import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {ArrowLeft, Pause, RotateCcw, Volume2} from '../components/TownIcons';
import {PlaySymbol} from '../components/PlaySymbol';
import {getActivity} from '../domain/content';
import type {StoryToy} from '../domain/story-books';
import {storyPlayLine} from '../domain/voice-lines';
import {useLearningSession} from '../hooks/useLearningSession';
import {useWorkshopNarration} from '../hooks/useWorkshopNarration';
import {Garage, Picnic} from '../game/playroom/TownToys';
import {InkLetter} from '../game/playroom/InkLetter';
import {Bridge, Night, Tow} from '../game/playroom/OutdoorToys';
import {Crossing} from '../game/playroom/CrossingToy';
import {Sky} from '../game/playroom/PaperArt';
import {Ramp} from '../game/playroom/RampToy';
import {SeedGarden} from '../game/playroom/SeedGarden';
import {stationInfo, type Station} from '../game/playroom/shelf';
import {type Beat} from '../game/playroom/Stage';
import {useToySound} from '../game/playroom/useToySound';
import {Wash} from '../game/playroom/WashToy';
import {Ride, Wheels} from '../game/playroom/WorkshopToys';
import type {StoryPlay} from '../game/v2/story-workshop';
import {rememberStoryPlay, storyToyDraftKey} from '../services/pending-story-progress';
import type {Settings} from '../services/storage';
import '../styles/story-toys.css';

const scenes = {
  winch: {station: 'tow', Game: Tow, undoable: true},
  ink: {station: 'studio', Game: InkLetter, undoable: true},
  sheds: {station: 'garage', Game: Garage, undoable: true},
  guests: {station: 'picnic', Game: Picnic, undoable: true},
  chimes: {station: 'bridge', Game: Bridge, undoable: true},
  lantern: {station: 'light', Game: Night, undoable: true},
  wash: {station: 'wash', Game: Wash},
  ride: {station: 'light', Game: Ride},
  repair: {station: 'wheels', Game: Wheels},
  compare: {station: 'ramp', Game: Ramp},
  crossing: {station: 'crossing', Game: Crossing},
  backpack: {station: 'picnic', Game: SeedGarden},
} as const satisfies Record<StoryToy, {station: Station; Game: typeof Wash; undoable?: boolean}>;

type Props = {storyPlay: StoryPlay; toy: StoryToy; carId: string; settings: Settings; backHref: string; backVia?: string; continueHref: string};
type Stage = 'intro' | 'progress' | 'success';
type Draft = {stage: Stage; values: Record<string, unknown>};

function readDraft(key: string): Draft {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Draft | null;
    if (saved && ['intro', 'progress', 'success'].includes(saved.stage) && saved.values && typeof saved.values === 'object') return saved;
  } catch { /* Storage may be unavailable. The scene can still be played. */ }
  return {stage: 'intro', values: {}};
}

export function StoryToys(props: Props) {
  const [round, setRound] = useState(0);
  const {book, choice} = props.storyPlay;
  const relay = props.continueHref === '#/stories/relay';
  const storageKey = storyToyDraftKey(book.id, choice.id, props.carId) + (relay ? ':relay' : '');
  return <Scene key={round} {...props} storageKey={storageKey} round={round} replay={() => {
    try { localStorage.removeItem(storageKey); } catch { /* Playback still resets for this visit. */ }
    if (!relay) rememberStoryPlay(book.id, choice.id, false);
    setRound(round + 1);
  }}/>;
}

function Scene({storyPlay: {book, choice}, toy, carId, settings, backHref, continueHref, backVia, round, replay, storageKey}: Props & {round: number; replay: () => void; storageKey: string}) {
  const relay = continueHref === '#/stories/relay';
  const [step] = useState(() => relay ? stationNumberFor(choice.id) : 0);
  useEffect(() => {
    if (relay && isStop(choice.id)) rememberStop(choice.id);
  }, [relay, choice.id]);
  const returnPage = () => {
    if (relay && isStop(choice.id)) finishStop({stop: choice.id});
    else rememberStoryPlay(book.id, choice.id, true);
  };
  const {station, Game} = scenes[toy];
  const info = stationInfo[station];
  const [saved] = useState(() => readDraft(storageKey));
  const persisted = useRef(saved);
  const history = useRef<Draft[]>([]);
  const [revision, remount] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const [stage, setStage] = useState(saved.stage);
  const [caption, setCaption] = useState(choice.play[stage]);
  const [hint, setHint] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cleared = useRef(saved.stage === 'success');
  const active = useRef(false);
  const continueTouch = useRef<{id: number; x: number; y: number} | undefined>(undefined);
  const session = useLearningSession(getActivity(choice.activity)!, settings, carId, false);
  const narration = useWorkshopNarration(storyPlayLine(book, choice, stage), settings.sound, 'undoable' in scenes[toy]);
  const tone = useToySound(settings.sound);

  function stopHint() {
    clearTimeout(timer.current);
    setHint(false);
  }

  function idleHint() {
    stopHint();
    if (cleared.current || active.current) return;
    timer.current = setTimeout(() => {
      if (document.hidden || active.current) return;
      setHint(true);
      timer.current = setTimeout(() => setHint(false), 2200);
    }, 3800);
  }

  useEffect(() => {
    idleHint();
    return () => clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    const resume = () => {
      if (!document.hidden && session.paused) session.resume();
    };
    resume();
    document.addEventListener('visibilitychange', resume);
    return () => document.removeEventListener('visibilitychange', resume);
  }, [session.paused, session.resume]);

  function cue(message: string, beat: Beat = 'pop') {
    setCaption(message);
    tone(beat);
  }

  function saveDraft(change: Record<string, unknown>, next = persisted.current.stage) {
    persisted.current = {stage: next, values: {...persisted.current.values, ...change}};
    try { localStorage.setItem(storageKey, JSON.stringify(persisted.current)); } catch { /* The active scene still works. */ }
  }

  // Only completed gestures enter history, never pointer moves or narration changes.
  function commit(change: Record<string, unknown>) {
    history.current = [...history.current.slice(-19), persisted.current];
    setCanUndo(true);
    saveDraft(change);
  }

  function undo() {
    const previous = history.current.pop();
    if (!previous) return;
    persisted.current = previous;
    saveDraft({});
    cleared.current = previous.stage === 'success';
    if (!relay) rememberStoryPlay(book.id, choice.id, cleared.current);
    setStage(previous.stage);
    setCaption(choice.play[previous.stage]);
    setCanUndo(history.current.length > 0);
    stopHint();
    remount(n => n + 1);
  }

  function progress() {
    if (persisted.current.stage !== 'intro') return;
    saveDraft({}, 'progress');
    setStage('progress');
    setCaption(choice.play.progress);
  }

  function finish(message: string) {
    cue(message, 'bell');
    if (cleared.current) return;
    cleared.current = true;
    stopHint();
    saveDraft({}, 'success');
    setStage('success');
    saveValue('flag/' + choice.activity, true);
    setCaption(choice.play.success);
    if (!relay) rememberStoryPlay(book.id, choice.id, true);
    session.finish(`${book.title} · ${message}`);
  }

  return <section className="motor-room" data-story-toy={choice.id} data-station={station} data-complete={stage === 'success'}
    data-show-hint={hint} style={{'--stop-ink': info.ink, '--stop-paper': info.paper} as CSSProperties}>
    <header className="motor-room-head">
      <a href={stage === 'success' ? continueHref : backHref} data-town-back={stage !== 'success' ? true : undefined}
        data-town-back-via={backVia} className="motor-round" aria-label={relay ? '回到故事接龙' : '回到故事'}
        onClick={stage === 'success' ? returnPage : undefined}><ArrowLeft/></a>
      <div><div className="motor-kicker">{relay ? `故事接龙 · 第 ${step} / 3 站` : book.title + ' · 第 3 / 4 幕'}</div><h1>{choice.playLabel}</h1></div>
    </header>
    <div className="motor-theatre">
      <svg viewBox="0 0 640 420" role="group" aria-label={`${choice.playLabel}玩具场景`} className="motor-stage"
        onPointerDownCapture={() => {active.current = true; stopHint();}}
        onPointerUpCapture={() => {active.current = false; idleHint();}}
        onPointerCancelCapture={() => {active.current = false; idleHint();}}
        onKeyDownCapture={idleHint}>
        <Sky station={station}/>
        <Game key={revision} id={choice.activity} {...{carId, round, cue, finish, progress, tone}} gentle={settings.difficulty === 'gentle'}
          draft={{initial: persisted.current.values, save: saveDraft, commit: 'undoable' in scenes[toy] ? commit : undefined}} replayRound={replay}/>
      </svg>
      <div className="motor-caption" data-story-stage={stage}>
        <button type="button" className="motor-say" aria-label={narration.listening ? '停止朗读' : '听这一段'}
          aria-pressed={narration.listening} onClick={() => narration.toggle(narration.listeningId)}>
          {narration.listening ? <Pause/> : <Volume2/>}
        </button>
        <strong role="status">{caption}</strong>
        {canUndo && <button type="button" className="motor-say" aria-label="撤回上一步" onClick={undo}><RotateCcw/></button>}
      </div>
    </div>
    {stage === 'success' && <div className="motor-exits">
      <FinishBadge />
      <a className="motor-pill finish-map" href="#/explore/atlas"><PlaySymbol name="world"/>回地图</a>
      <button type="button" className="motor-pill" onClick={replay}><RotateCcw/> 再玩一次</button>
      <a className="motor-pill primary story-return" href={continueHref} aria-label={relay ? undefined : "继续故事"} onClick={returnPage}
        onPointerDown={e => {
          if (e.isPrimary && e.pointerType === 'touch') continueTouch.current = {id: e.pointerId, x: e.clientX, y: e.clientY};
        }}
        onPointerCancel={() => {continueTouch.current = undefined;}}
        onPointerUp={e => {
          const start = continueTouch.current;
          continueTouch.current = undefined;
          if (start?.id === e.pointerId && Math.hypot(start.x - e.clientX, start.y - e.clientY) < 10) e.currentTarget.click();
        }}><PlaySymbol name="book"/> {relay ? relayNext(step) : '继续故事 · 看结局'}</a>
    </div>}
    {session.recordStatus === 'error' && <button type="button" className="motor-pill" onClick={() => void session.retrySave()}>
      重试保存本次记录
    </button>}
  </section>;
}
