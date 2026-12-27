import {audio} from '../services/audio';
import {saveValue} from '../game/valley/trip';
import {FinishBadge} from '../components/FinishBadge';
import {isStop, relayNext} from '../domain/expeditions';
import {finishStop, rememberStop, stationNumberFor} from '../services/story-moments';
import {useEffect, useRef, useState, type CSSProperties, type RefObject} from 'react';
import type {TownLeaveGuard} from '../hooks/useTownNavigation';
import {PlaySymbol} from '../components/PlaySymbol';
import {getActivity} from '../domain/content';
import {newSessionId} from '../domain/session-id';
import {Pause, Volume2} from '../components/TownIcons';
import {toyLine, storyPlayLine} from '../domain/voice-lines';
import {useLearningSession} from '../hooks/useLearningSession';
import {useWorkshopNarration} from '../hooks/useWorkshopNarration';
import {rememberStoryPlay} from '../services/pending-story-progress';
import {db, safely, type Mark, type Settings} from '../services/storage';
import type {StoryPlay} from '../game/v2/story-workshop';
import {
  activityFor,
  nextToy,
  stationInfo,
  stationNumber,
  tickets,
  toyHref,
  type ToyId,
} from '../game/playroom/shelf';
import {Confetti, type Beat} from '../game/playroom/Stage';
import {Sky} from '../game/playroom/PaperArt';
import {Bridge, Night, Ramp, Tow, Wash} from '../game/playroom/OutdoorToys';
import {Crossing, Garage, Picnic, Studio, Wheels} from '../game/playroom/TownToys';
import {useToySound} from '../game/playroom/useToySound';
import '../styles/playroom.css';

type Props = {
  id: ToyId;
  carId: string;
  settings: Settings;
  backHref: string;
  backLabel?: string;
  backVia?: string;
  continueHref?: string;
  storyPlay?: StoryPlay;
  leaveGuard?: RefObject<TownLeaveGuard | null>;
};
const games = {
  bridge: Bridge,
  wash: Wash,
  light: Night,
  ramp: Ramp,
  tow: Tow,
  garage: Garage,
  picnic: Picnic,
  studio: Studio,
  wheels: Wheels,
  crossing: Crossing,
};
export function Playroom(props: Props) {
  const [round, replay] = useState(0);
  return <Visit key={round} {...props} round={round} replay={() => {
    const {storyPlay} = props;
    if (storyPlay && props.continueHref !== '#/stories/relay') rememberStoryPlay(storyPlay.book.id, storyPlay.choice.id, false);
    replay((n) => n + 1);
  }} />;
}
function Visit({
  id,
  carId,
  settings,
  backHref,
  backLabel = '回到小镇',
  backVia,
  continueHref,
  storyPlay,
  leaveGuard,
  round,
  replay,
}: Props & {round: number; replay: () => void}) {
  const relay = continueHref === '#/stories/relay';
  const stop = storyPlay?.choice.id;
  const [step] = useState(() => relay && stop ? stationNumberFor(stop) : 0);
  useEffect(() => {
    if (relay && isStop(stop)) rememberStop(stop);
  }, [relay, stop]);
  const ticket = tickets[id],
    info = stationInfo[ticket.station],
    Game = games[ticket.station];
  const [msg, tell] = useState(id === 'H03' && round > 0 ? '扑通！这回泥点溅到哪儿啦？' : ticket.invitation),
    [complete, setComplete] = useState(false),
    [hint, showHint] = useState(false),
    [saved, setSaved] = useState<'idle' | 'busy' | 'ok' | 'error'>('idle');
  const [workId] = useState(newSessionId);
  const locked = useRef(false),
    alive = useRef(true),
    end = useRef(false),
    saveAgain = useRef<() => void>(() => {});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [observation, note] = useState(''),
    [observed, setObserved] = useState('');
  const dirty = useRef(false),
    revision = useRef(0),
    dialog = useRef<HTMLDialogElement>(null);
  const [leaving, ask] = useState<{proceed: () => void; stay: () => void}>();
  function changedArt() {
    dirty.current = true;
    revision.current++;
    setSaved('idle');
  }
  useEffect(() => {
    if (!leaveGuard) return;
    const guard: TownLeaveGuard = {
      request(proceed, stay) {
        if (!dirty.current) return false;
        ask({proceed, stay});
        return true;
      },
      dismiss: () => ask(undefined),
    };
    leaveGuard.current = guard;
    return () => {
      if (leaveGuard.current === guard) leaveGuard.current = null;
    };
  }, [leaveGuard]);
  useEffect(() => {
    if (leaving) {
      const d = dialog.current;
      d?.showModal();
      return () => d?.close();
    }
  }, [leaving]);
  function stay() {
    ask(undefined);
    leaving?.stay();
  }
  function startAgain() {
    if (dirty.current) ask({proceed: replay, stay: () => {}});
    else replay();
  }
  const activity = getActivity(activityFor(id))!;
  const session = useLearningSession(activity, settings, carId, false);
  const play = useToySound(settings.sound);
  const [progressed, setProgressed] = useState(false);
  const stage = complete ? 'success' : progressed ? 'progress' : 'intro';
  const clip = storyPlay ? storyPlayLine(storyPlay.book, storyPlay.choice, stage) : toyLine(id);
  const narration = useWorkshopNarration(clip, settings.sound);
  useEffect(() => {
    if (storyPlay) tell(storyPlay.choice.play[stage]);
  }, [storyPlay?.choice, stage]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    const resume = () => {
      if (!document.hidden && session.paused) session.resume();
    };
    resume();
    document.addEventListener('visibilitychange', resume);
    return () => document.removeEventListener('visibilitychange', resume);
  }, [session.paused, session.resume]);
  function cue(line: string, beat: Beat = 'pop') {
    tell(line);
    play(beat);
  }
  function finish(line: string) {
    cue(line, 'bell');
    if (end.current) return;
    end.current = true;
    setComplete(true);
    saveValue('flag/' + id, true);
    if (!storyPlay) audio.label(next ? '太棒了！下一站，' + tickets[next].title : '太棒了！回地图选一站吧。');
    session.finish(`${ticket.title}：${line}`);
    if (relay && isStop(stop)) finishStop({stop});
    else if (storyPlay) rememberStoryPlay(storyPlay.book.id, storyPlay.choice.id, true);
  }
  const heldPointer = useRef(false);
  function hideGuide() {
    clearTimeout(timer.current);
    showHint(false);
  }
  function showGuide() {
    clearTimeout(timer.current);
    showHint(true);
    timer.current = setTimeout(() => showHint(false), 2450);
  }
  function idleGuide() {
    clearTimeout(timer.current);
    if (complete || heldPointer.current) return;
    timer.current = setTimeout(() => {
      if (!document.hidden && !heldPointer.current) showGuide();
    }, 4000);
  }
  useEffect(() => {
    hideGuide();
    idleGuide();
    return () => clearTimeout(timer.current);
  }, [msg, complete]);
  function help() {
    showGuide();
    narration.toggle(toyLine(id));
  }
  async function saveArt(marks: Mark[], poster: boolean) {
    if (locked.current) return;
    const take = revision.current;
    locked.current = true;
    setSaved('busy');
    saveAgain.current = () => void saveArt(marks, poster);
    const ok = await safely(
      async () => {
        await db.creations.put({
          id: workId,
          kind: poster ? 'poster' : 'tracks',
          carId,
          background: '#fff0d2',
          caption: ticket.title,
          marks,
          createdAt: new Date().toISOString(),
          version: 1,
        });
        return true;
      },
      false,
      `creation:${workId}`,
    );
    locked.current = false;
    if (alive.current && take === revision.current) {
      dirty.current = !ok;
      setSaved(ok ? 'ok' : 'error');
    }
  }
  const next = nextToy(id);
  const nextHref = next ? toyHref(next, carId) : '#/explore/atlas';
  return (
    <section
      className="motor-room"
      style={{'--stop-ink': info.ink, '--stop-paper': info.paper} as CSSProperties}
      data-toy={id}
      data-station={ticket.station}
      data-complete={complete}
      data-show-hint={hint}
    >
      <header className="motor-room-head">
        <a
          href={complete && continueHref ? continueHref : backHref}
          data-town-back={complete && continueHref ? undefined : true}
          data-town-back-via={backVia}
          className="motor-round"
          aria-label={relay ? '回到故事接龙' : backLabel}
        >
          <span aria-hidden="true">←</span>
        </a>
        <div>
          <div className="motor-kicker">
            <i />
            {relay ? `故事接龙 · 第 ${step} / 3 站` : storyPlay ? storyPlay.book.title + ' · 第 3 / 4 幕' : info.label + ' · STOP ' + stationNumber(ticket.station)}
          </div>
          <h1>{storyPlay?.choice.playLabel ?? ticket.title}</h1>
        </div>
      </header>
      <div className="motor-theatre">
        <svg
          viewBox="0 0 640 420"
          role="group"
          aria-label={ticket.title + '玩具场景'}
          className="motor-stage"
          onPointerDownCapture={() => {
            heldPointer.current = true;
            hideGuide();
          }}
          onPointerUpCapture={() => {
            heldPointer.current = false;
            idleGuide();
          }}
          onPointerCancelCapture={() => {
            heldPointer.current = false;
            idleGuide();
          }}
          onKeyDownCapture={() => {
            hideGuide();
            idleGuide();
          }}
        >
          <Sky station={id === 'L03' ? 'light' : ticket.station} />
          <Game
            {...{id, carId, round, cue, finish, saveArt, changedArt}}
            replayRound={replay}
            progress={storyPlay ? () => setProgressed(true) : undefined}
            tone={play}
            gentle={settings.difficulty === 'gentle'}
          />
          {complete && <Confetti />}
        </svg>
        <div className="motor-caption" data-story-stage={storyPlay && stage}>
          {storyPlay ? (
            <button type="button" className="motor-say" aria-label={narration.listening ? '停止朗读' : '听这一段'}
              aria-pressed={narration.listening} onClick={() => narration.toggle(narration.listeningId)}>
              {narration.listening ? <Pause/> : <Volume2/>}
            </button>
          ) : complete && !narration.listening ? (
            <span className="motor-say">
              <PlaySymbol name="flag" />
            </span>
          ) : (
            <button type="button" className="motor-say" onClick={help} aria-label={narration.listening ? '停止朗读' : '听玩法'}>
              {narration.listening ? <Pause/> : <PlaySymbol name="hand" />}
            </button>
          )}
          <strong role="status">{msg}</strong>
        </div>
      </div>
      <div className="motor-exits">
        {!complete && !storyPlay && <a className="motor-pill finish-map" href="#/explore/atlas"><PlaySymbol name="world"/>回地图</a>}
        {complete ? (
          <>
            <FinishBadge />
            {(continueHref || next) && <a className="motor-pill finish-map" href="#/explore/atlas"><PlaySymbol name="world"/>回地图</a>}
            <button type="button" className="motor-pill" onClick={startAgain}>
              <PlaySymbol name="retry" /> 再玩一次
            </button>
            <a className={continueHref ? "motor-pill primary story-return" : "motor-pill primary"} aria-label={!relay && continueHref ? '继续故事' : undefined} href={continueHref ?? nextHref}>
              <PlaySymbol name={continueHref ? 'book' : next ? stationInfo[tickets[next].station].symbol : 'world'} />
              {relay ? relayNext(step) : continueHref ? '继续故事 · 看结局' : next ? '下一站 · ' + tickets[next].title : '回地图选关'} <span aria-hidden="true">→</span>
            </a>
          </>
        ) : (
          <span className="motor-footnote">
            <i /> 小手可以拖，也可以点
          </span>
        )}
        {saved === 'busy' && <span role="status">正在保存作品…</span>}
        {saved === 'ok' && (
          <a className="motor-pill" href="#/garage">
            已存到车库 →
          </a>
        )}
        {saved === 'error' && (
          <button className="motor-pill" onClick={() => saveAgain.current()}>
            重试保存作品
          </button>
        )}
      </div>
      {session.recordStatus === 'error' && (
        <button className="motor-pill" onClick={() => void session.retrySave()}>
          重试保存本次记录
        </button>
      )}
      <details className="motor-grownups">
        <summary>家长陪玩笔记</summary>
        <p>{ticket.invitation} 可以先让孩子自己试，不需要催他完成。</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (observation.trim())
              setObserved((await session.observe(observation)) ? '已保存在本机。' : '未保存，请重试。');
          }}
        >
          <label>
            记下孩子的发现
            <input
              value={observation}
              maxLength={500}
              onChange={(e) => {
                note(e.target.value);
                setObserved('');
              }}
            />
          </label>
          <button type="submit" className="motor-pill">
            保存
          </button>
          <span role="status">{observed}</span>
        </form>
      </details>
      {leaving && (
        <dialog
          ref={dialog}
          className="toy-leave"
          aria-label="这张画还没拍照"
          onCancel={(e) => {
            e.preventDefault();
            stay();
          }}
        >
          <PlaySymbol name="camera" />
          <h2>这张画还没拍照</h2>
          <p>想留下它？回到画纸点相机。</p>
          <button className="motor-pill primary" autoFocus onClick={stay}>
            <PlaySymbol name="palette" />
            回到画纸
          </button>
          <button
            className="motor-pill"
            onClick={() => {
              dirty.current = false;
              ask(undefined);
              leaving.proceed();
            }}
          >
            不保存，离开 →
          </button>
        </dialog>
      )}
    </section>
  );
}
