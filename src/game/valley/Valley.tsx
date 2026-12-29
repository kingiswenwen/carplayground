import {readerTitles} from '../../domain/reader';
import {cancelLabel} from '../../services/town-speech';
import {FinishBadge} from '../../components/FinishBadge';
import {finishCue} from '../../domain/scene-voice';
import {useSpokenClue} from '../../hooks/useSpokenClue';
import {Clues} from './Clues';
import type {Clue} from '../../domain/experiments';
import {isStop, relayNext} from '../../domain/expeditions';
import {finishStop, keepMoment, rememberStop, stationNumberFor} from '../../services/story-moments';
import {VoicePicker} from '../../components/VoicePicker';
import {audio} from '../../services/audio';
import {actions, lines, question, type SpokenCue} from '../../domain/discovery';
import {Driver} from './Driver';
import {Token} from './Insignia';
import {welcome, WelcomeControls} from './welcome';
import {trail} from './trail';
import {art} from './art';
import {picnic} from './picnic';
import {Foley} from './foley';
import {night} from './night';
import {crossing} from './crossing';
import {ramp, type Jump} from './ramp';
import {RampPanel} from './RampPanel';
import {workshopGame} from './pit';
import {planks} from './planks';
import {atlas} from './atlas';
import {fork} from './fork';
import {wash} from './wash';
import {tow} from './tow';
import {useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type RefObject} from 'react';
import {
  Orbit,
  ChevronLeft,
  ArrowRight,
  Flower2,
  Pause,
  Play,
  House,
  RotateCcw,
  Volume2,
  VolumeX,
  CarFront,
  Users,
  BookOpen,
  Camera,
  Check,
  Undo2,
  X,
  Images,
  TriangleAlert,
  Sparkles,
} from 'lucide-react';
import {ParentGate} from '../../components/ParentGate';
import {getActivity} from '../../domain/content';
import {newSessionId} from '../../domain/session-id';
import {db, safely, type Mark, type Settings} from '../../services/storage';
import {useTouchButton} from '../../hooks/useTouchButton';
import {useLearningSession} from '../../hooks/useLearningSession';
import type {TownLeaveGuard} from '../../hooks/useTownNavigation';
import {activityFor, isToy, tickets, type ToyId} from '../playroom/shelf';
import {rememberStoryPlay} from '../../services/pending-story-progress';
import type {StoryPlay} from '../v2/story-workshop';
import {commit, href, loadValue, readTrip, originalToy, routeToValley, saveValue, type LocationId} from './trip';
import {showroomKit, workshop} from './kit';
import {World, type Renderer, acquireRenderer, releaseRenderer} from './world';
import {creek} from './creek';
import {parking} from './parking';
import {Again, RegionMap} from './RegionMap';
import {award, earned, mapRegion, nextStop, regionFor} from './regions';
import {Think} from './Think';
import './valley.css';

type Props = {
  id: LocationId;
  route: string;
  from?: string;
  settings: Settings;
  change: (patch: Partial<Settings>) => void;
  selected?: string | null;
  sourceCar: string;
  backHref: string;
  backLabel?: string;
  backVia?: string;
  continueHref?: string;
  storyPlay?: StoryPlay;
  beforeLeave: RefObject<TownLeaveGuard | null>;
};
function openCompatiblePage() {
  // Keep the chosen mode through story, garage and activity links without
  // leaving a device-wide preference behind for subsequent visits.
  const url = new URL(window.location.href);
  url.searchParams.set('classic', '1');
  window.location.replace(url.href);
}

function Journal({
  book,
  result,
  id,
  settings,
  car,
  action,
}: {
  book?: string;
  result: string;
  id: ToyId;
  settings: Settings;
  car: string;
  action: RefObject<ReturnType<typeof useLearningSession> | null>;
}) {
  const session = useLearningSession(getActivity(activityFor(id))!, settings, car, false, {toy: id, book});
  action.current = session;
  useEffect(() => {
    if (result) session.finish(result);
  }, [result]);
  useEffect(() => {
    if (!session.paused) return;
    const show = () => {
      if (!document.hidden) session.resume();
    };
    show();
    document.addEventListener('visibilitychange', show);
    return () => document.removeEventListener('visibilitychange', show);
  }, [session.paused]);
  return null;
}

const scenes = {
  wash,
  garage: parking,
  tow,
  bridge: planks,
  ramp,
  light: night,
  wheels: workshopGame,
  crossing,
  picnic,
  studio: art,
};
async function build(w: World) {
  switch (w.id) {
    case 'welcome':
      return welcome(w);
    case 'fork':
      return fork(w);
    case 'atlas':
      return atlas(w);
    case 'trail':
      return trail(w);
    case 'creek':
    case 'draw':
      return creek(w);
    default:
      return scenes[tickets[w.id].station](w);
  }
}
export function Valley(props: Props) {
  const [pass, replay] = useState(0);
  const [retry, recover] = useState('');
  const attempt = props.route + '#' + pass;
  const recovery = retry === attempt;
  return (
    <Visit
      key={attempt + String(recovery)}
      {...props}
      recovery={recovery}
      onEntryFailure={() => recover(attempt)}
      restart={() => replay((n) => n + 1)}
    />
  );
}
function Visit({
  id,
  route,
  from,
  change,
  settings,
  selected,
  sourceCar,
  backHref,
  backLabel,
  backVia,
  storyPlay,
  continueHref,
  beforeLeave,
  restart,
  recovery,
  onEntryFailure,
}: Props & {restart: () => void; recovery: boolean; onEntryFailure: () => void}) {
  const [trip] = useState(() => readTrip(selected));
  const canvas = useRef<HTMLDivElement>(null),
    keys = useRef<HTMLDivElement>(null);
  const instance = useRef<World | null>(null);
  const [looking, look] = useState(false);
  const [ready, setReady] = useState(false),
    [error, setError] = useState(false);
  const [paused, setPaused] = useState(false),
    [family, setFamily] = useState(false),
    [note, say] = useState('');
  const [result, complete] = useState('');
  const [washPhase, setWashPhase] = useState<'soap'|'rinse'|'cloth'|'drying'|'done'>('soap');
  const rinseDone = id === 'H03' && (washPhase === 'cloth' || washPhase === 'drying');
  const dryControl = useTouchButton(() => instance.current?.dryCar?.());
  const [shot] = useState(newSessionId);
  const [artSaved, keep] = useState(false);
  const journal = useRef<ReturnType<typeof useLearningSession> | null>(null);
  const story = storyPlay ? storyPlay.book.id + '-' + storyPlay.choice.id : '';
  const relay = !!storyPlay && new URLSearchParams(route.split('?')[1]).get('relay') === '1';
  const [clues, showClues] = useState<Clue[]>([]);
  const [trials, showTrials] = useState<Jump[]>([]);
  const [continuable, allow] = useState(false);

  const toy = id === 'draw' || id === 'trail' ? 'creek' : isToy(id) ? id : undefined;
  const query = new URLSearchParams(route.split('?')[1]);
  const region = toy ? regionFor(toy) : mapRegion(query);
  const overview = id === 'atlas' && !query.has('area') && route.split('?')[0] === '/explore/atlas';
  const [challenge] = useState(() => !!toy && !storyPlay && id !== 'trail' &&
    query.get('challenge') === '1' && earned(toy, trip.model));
  useEffect(() => {
    if (!challenge && id === 'H03' && washPhase === 'cloth' && ready && !paused) audio.label('点毛巾，把小车擦干。');
  }, [challenge, id, washPhase, ready, paused]);
  const [mission, setMission] = useState('');
  const [again, setAgain] = useState<ToyId>();
  const [puzzle, setPuzzle] = useState<ToyId>();
  const [thinking, setThinking] = useState(false);
  const inPuzzles = useRef(false);
  const next = !challenge && toy ? nextStop(toy) : undefined;
  const onward = !storyPlay && toy ? href(next ?? 'atlas', trip.model) : undefined;
  const bridge = id === 'creek' || id === 'draw';
  // The bridge hands off immediately. Keep the last stop reachable on
  // arrival (including refresh) without holding up the automatic journey.
  const [previous] = useState(() => {
    if (!from || storyPlay || challenge || !isToy(id)) return;
    const [path, query] = from.split('?');
    const origin = routeToValley(path);
    const stop = origin === 'draw' ? 'creek' : origin;
    if (!stop || !isToy(stop) || nextStop(stop) !== id) return;
    const params = new URLSearchParams(query);
    if (params.has('story') || params.has('challenge') || (params.get('car') ?? trip.model) !== trip.model) return;
    if (loadValue('flag/' + stop, false)) return stop;
  });
  const [bridgeReady, setBridgeReady] = useState(false);
  const relayHome = '#/stories/relay';
  const [station] = useState(() => relay && storyPlay ? stationNumberFor(storyPlay.choice.id) : 0);
  const nextPage = relay ? relayHome : continueHref;
  const chapter = relay ? `故事接龙 · 第 ${station} / 3 站` : storyPlay ? `第 3 / 4 幕 · ${readerTitles(storyPlay.book, storyPlay.choice)[2]}` : '';
  const saveResult = (world: World, photo = false) => {
    if (!storyPlay || !isStop(storyPlay.choice.id) || !world.finished || leavingDirty.current) return;
    const moment = {stop: storyPlay.choice.id, fact: world.fact, photo: photo ? world.postcard() : undefined};
    if (relay) finishStop(moment);
    else {
      rememberStoryPlay(storyPlay.book.id, storyPlay.choice.id, true);
      keepMoment(moment);
    }
  };
  const recordPage = () => {
    cancelLabel();
    const world = instance.current;
    if (!world || !storyPlay || !isStop(storyPlay.choice.id) || !continuable || leavingDirty.current) return;
    saveResult(world, true);
    world.closeChapter();
  };
  const continueTouch = useRef<{id: number; x: number; y: number} | undefined>(undefined);
  const [sound] = useState(() => new Foley());
  useEffect(() => {
    sound.enable(settings.sound);
  }, [settings.sound]);
  useEffect(() => {
    const stop = () => {
      if (document.hidden) sound.stop();
    };
    document.addEventListener('visibilitychange', stop);
    return () => {
      document.removeEventListener('visibilitychange', stop);
      sound.stop();
    };
  }, [sound]);
  const leavingDirty = useRef(false),
    revision = useRef(0);
  const [leave, confirmLeave] = useState<{proceed: () => void; stay: () => void}>();
  const destination = onward ?? nextPage;
  const departing = continuable && !!destination;
  const advance = () => {
    if (!destination || !departing || paused || again || puzzle || leave || error || leavingDirty.current) return;
    recordPage();
    window.location.replace(destination);
  };
  const autoAdvance = useEffectEvent(advance);
  // The scene clock stops during pause and in the background. Keep the
  // celebration skippable and cancel the pending hop when leaving or replaying.
  useEffect(() => {
    const world = instance.current;
    if (!world || !ready || !departing || error) return;
    const origin = window.location.hash;
    return world.later(bridge ? 0 : story ? 3 : 1.6, () => {
      if (window.location.hash === origin && instance.current === world) autoAdvance();
    });
  }, [ready, departing, bridge, story, error]);
  const prompt = storyPlay && id === 'E03' ? 'crossing' : question(id, storyPlay?.book.id);
  const [cue, setCue] = useState<SpokenCue | undefined>(prompt);
  useEffect(() => {
    if ((id !== 'creek' && id !== 'draw') || !note) return;
    if (note === lines.wheelMiss) void audio.play('talk-wheelMiss');
    const clear = setTimeout(() => say(''), 2600);
    return () => clearTimeout(clear);
  }, [id, note]);
  const garden = storyPlay?.choice.id === 'backpack' && id === 'C02';
  const gardenStep = !garden || !ready || continuable ? undefined : instance.current?.hint?.();
  const seedAction = gardenStep?.startsWith('cargo') ? '1 / 5　把背包装上车'
    : gardenStep === 'car' ? '2 / 5　开到花圃'
    : gardenStep === 'mat' ? '3 / 5　放下背包'
    : gardenStep === 'seeds' ? (cue === 'wet' ? '5 / 5　给湿土播种' : '4 / 5　播下种子')
    : gardenStep === 'water' ? '5 / 5　给种子浇水' : undefined;
  const bridgeControl = useTouchButton(() => {
    const w = instance.current;
    if (w && !paused && w.data.green === true) {
      w.events.get('car')?.button.click();
    }
  });
  const gardenControl = useTouchButton(() => {
    const w = instance.current;
    if (w && !paused && gardenStep && w.hint?.() === gardenStep) {
      w.events.get(gardenStep)?.button.click();
    }
  });
  const repeatClue = useSpokenClue(cue, ready && !challenge && !puzzle && !again && !thinking &&
    !rinseDone && !error && !paused && !leave && settings.sound);
  useEffect(() => {
    if (!challenge || !ready || !mission || !settings.sound || paused || continuable || again || puzzle) return;
    const timer = setTimeout(() => audio.label(mission), 130);
    return () => { clearTimeout(timer); cancelLabel(); };
  }, [challenge, ready, mission, settings.sound, paused, continuable, again, puzzle]);
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  const modal = useRef<HTMLDialogElement>(null);
  const pause = () => {
    cancelLabel();
    audio.stop();
    sound.stop();
    setPaused(true);
  };
  const pauseControl = useTouchButton(pause);
  const handleReplay = () => {
    const again = () => {
      const w = instance.current;
      if (w) {
        w.captureState = undefined;
        saveValue(w.draftKey, {round: (w.round + 1) % 10000});
        if (!w.story && (id === 'creek' || id === 'draw' || id === 'H02' || id === 'T02')) {
          // The replacement Visit reads storage before the old scene's effect cleanup.
          trip.guest = false;
          commit(trip);
        }
      }
      if (storyPlay && !relay) rememberStoryPlay(storyPlay.book.id, storyPlay.choice.id, false);
      restart();
    };
    if (leavingDirty.current) confirmLeave({proceed: again, stay: () => {}});
    else again();
  };
  useLayoutEffect(() => {
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    window.scrollTo(0, 0);
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, []);
  useEffect(() => {
    beforeLeave.current = {
      request: (proceed, stay) => {
        if (!leavingDirty.current) return false;
        confirmLeave({proceed, stay});
        return true;
      },
      dismiss: () => confirmLeave(undefined),
    };
    const onkey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !again && !puzzle && !family && !leave && !modal.current?.open) setPaused(true);
    };
    document.addEventListener('keydown', onkey);
    return () => {
      document.removeEventListener('keydown', onkey);
      beforeLeave.current = null;
    };
  }, [beforeLeave, leave, family, again, puzzle]);
  // A showroom can allocate its WebGL canvas in a layout effect. Release the
  // departing town surface during unmount, before that allocation happens.
  useLayoutEffect(() => {
    if (error) return;
    let live = true,
      broken = false,
      r: Renderer | undefined,
      w: World | undefined;
    const fail = () => {
      if (!live || broken) return;
      broken = true;
      setReady(false);
      // These three navigation scenes can be rebuilt from the route and the
      // selected car. Never restart an unfinished activity behind the player.
      const entry = id === 'welcome' || id === 'fork' || id === 'atlas';
      if (entry && !recovery) onEntryFailure();
      else setError(true);
    };
    async function start() {
      const area = new URLSearchParams(route.split('?')[1]).get('area');
      const kit = id === 'atlas' && area === 'shelf'
        ? await showroomKit()
        : await workshop(
            id === 'M04' || (isToy(id) && tickets[id].station === 'garage'),
            id === 'atlas',
            id === 'fork' || id === 'H03' || bridge,
          );
      if (!live) {
        kit.dispose(kit.pickup);
        return;
      }
      try {
        r = acquireRenderer(canvas.current!, pocket, recovery);
      } catch (e) {
        kit.dispose(kit.pickup);
        throw e;
      }
      const screen = r.gpu.domElement;
      w = new World(
        r,
        kit,
        id,
        trip,
        keys.current!,
        {
          say,
          mission: setMission,
          visit: (stop) => {
            if (inPuzzles.current) {
              setPuzzle(stop);
            } else if (earned(stop, trip.model)) {
              setAgain(stop);
            } else {
              if (overview) audio.island(stop, stop === 'creek' ? '开合桥' : tickets[stop].title);
              else audio.label(tickets[stop].title);
              w?.go(stop);
            }
          },
          clues: showClues,
          trials: showTrials,
          coach: setCue,
          bridgeReady: setBridgeReady,
          washPhase: setWashPhase,
          done: (msg) => {
            if (!live) return;
            if (toy && id !== 'trail') award(toy, challenge ? 'challenge' : 'flag');
            if (onward) {
              trip.next = next ?? 'fork';
              trip.challenge = false;
            }
            audio.label(storyPlay ? (relay ? '太棒了！继续故事接龙。' : '太棒了！去看故事结局。') :
              next ? '太棒了！下一站，' + tickets[next].title : '太棒了！回地图选一站吧。');
            const ending = finishCue(id, storyPlay?.choice);
            if (challenge && id === 'S02') setCue('rightFriend');
            else if (challenge && id === 'H02') setCue('bearHome');
            else if (ending) setCue(ending);
            const fact = w?.fact;
            complete(fact ? lines[fact] + msg : msg);
            say(msg);
            if (storyPlay && w) saveResult(w);
            allow(true);
          },
          pause,
          error: fail,
          ring: sound.play,
          go: (to) => {
            if (live) window.location.hash = href(to, trip.model);
          },
          dirty: () => {
            revision.current++;
            leavingDirty.current = true;
            allow(false);
            keep(false);
          },
          save: async (marks: Mark[], proof?: string) => {
            const take = revision.current;
            const ok = await safely(
              async () => {
                await db.creations.put({
                  id: shot,
                  carId: sourceCar,
                  proof: proof && proof.length <= 340000 ? proof : undefined,
                  truck: true,
                  kind: id === 'A02' ? 'tracks' : 'poster',
                  background: '#fff0d2',
                  marks,
                  caption: isToy(id) ? tickets[id].title : '汽车小镇',
                  createdAt: new Date().toISOString(),
                  version: 1,
                });
                return true;
              },
              false,
              'creation:' + shot,
            );
            if (ok && take === revision.current && live) {
              leavingDirty.current = false;
              keep(true);
            }
            return ok;
          },
        },
        settings.difficulty === 'gentle',
        story,
        relay,
        challenge,
      );
      allow(w.finished);
      if (storyPlay) {
        if (w.finished) saveResult(w);
        else if (relay && isStop(storyPlay.choice.id)) rememberStop(storyPlay.choice.id);
        else if (!relay) rememberStoryPlay(storyPlay.book.id, storyPlay.choice.id, false);
      }
      instance.current = w;
      // Context setup and scene assembly can each occupy a frame. Let
      // pending input and navigation run in between, including on replay.
      await new Promise<void>(resolve => setTimeout(resolve, 0));
      if (!live) return;
      await build(w);
      if (!live) return;
      if (storyPlay && w.finished && !w.state.bear && !w.state.delivered) {
        const ending = finishCue(id, storyPlay.choice);
        if (ending) setCue(ending);
      }
      if (overview || (onward && id !== 'trail')) saveValue('region', region.id);
      if (onward && !w.finished) {
        trip.next = id;
        trip.challenge = challenge;
      }
      commit(trip);
      w.start();
      const visible = () => {
        if (!live || broken) return;
        if (screen.dataset.ready === 'true') setReady(true);
        else requestAnimationFrame(visible);
      };
      requestAnimationFrame(visible);
    }
    const boot = () => {
      if (live)
        void start().catch((e) => {
          if (live) {
            console.error('Valley entry', e);
            fail();
          }
        });
    };
    const resume = recovery ? setTimeout(boot, 580) : undefined;
    // Paint the loading screen before synchronous scene assembly occupies the main thread.
    const frame = recovery ? 0 : requestAnimationFrame(boot);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      clearTimeout(resume);
      clearTimeout(hold.current);
      w?.dispose();
      if (w) sound.dispose();
      if (r) {
        const next = window.location.hash.slice(1).split('?')[0];
        releaseRenderer(r, broken || !routeToValley(next));
      }
      instance.current = null;
    };
  }, [error]);
  useLayoutEffect(() => {
    const hold = paused || !!leave;
    instance.current?.pause(hold || !!again || !!puzzle);
    const d = modal.current;
    if (hold && !d?.open) d?.showModal();
    if (!hold && d?.open) d.close();
  }, [paused, leave, ready, again, puzzle]);
  const cancelLeave = () => {
    leave?.stay();
    confirmLeave(undefined);
  };
  const playAgain = (bonus: boolean) => {
    if (!again) return;
    const target = href(again, trip.model) + (bonus ? '&challenge=1' : '');
    setAgain(undefined);
    if (again === toy && id !== 'trail' && bonus === challenge) handleReplay();
    else window.location.hash = target;
  };
  const replayStop = !departing && previous;
  const replayControl = useTouchButton(() => {
    if (!replayStop) return handleReplay();
    const replay = () => window.location.replace(href(replayStop, trip.model));
    if (leavingDirty.current) confirmLeave({proceed: replay, stay: () => {}});
    else replay();
  });
  const back = relay
    ? relayHome
    : storyPlay
      ? backHref
      : backHref.startsWith('#/cars') || backHref.startsWith('#/explore/motors') || backHref === '#/garage'
        ? backHref
        : href('welcome', trip.model);
  const pocket =
    (storyPlay && actions[id]) ??
    storyPlay?.choice.playLabel ??
    (id === 'welcome'
      ? '汽车小镇开场'
      : id === 'trail'
        ? '自由兜风'
        : id === 'fork'
          ? '小镇入口'
          : id === 'atlas'
            ? '小镇地图'
            : id === 'creek'
              ? '溪谷开合桥'
              : isToy(id)
                ? tickets[id].title
                : '溪谷开合桥');
  return (
    <main
      className="valley"
      id="main-content"
      tabIndex={-1}
      data-valley={id}
      data-ready={String(ready)}
      data-voice={cue}
      data-complete={String(continuable)}
      data-route={route}
      data-region={overview ? region.id : undefined}
      data-puzzles={thinking || undefined}
      data-challenge={challenge || undefined}
    >
      <div ref={canvas} className="valley-screen" inert={departing} onPointerDown={sound.start} />
      <div
        className="valley-access"
        ref={keys}
        role="group"
        aria-label={pocket}
        inert={!ready || error || paused || !!leave || departing}
      />
      {!ready && !error && (
        <div className="town-loading" role="status" aria-label="小车正在出发">
          <span className="entry-mark" />
        </div>
      )}
      {ready && id === 'welcome' && (
        <WelcomeControls
          model={trip.model}
          sound={settings.sound}
          toggle={() => change({sound: !settings.sound})}
          menu={pause}
        />
      )}
      {ready && id !== 'welcome' && (
        <button className="valley-disc valley-pause" data-short="暂停" type="button" aria-label="暂停" {...pauseControl}>
          <Pause />
        </button>
      )}
      {id === 'trail' && ready && looking && !paused && instance.current && (
        <Driver input={instance.current.driver} />
      )}
      {ready && id !== 'welcome' && (
        <button
          type="button"
          className="valley-disc valley-view" data-short={looking ? "复位" : id === "trail" ? "驾驶" : "视角"}
          aria-pressed={looking}
          aria-label={looking ? '还原游戏视角' : id === 'trail' ? '进入跟车驾驶' : '换个角度看'}
          onClick={() => {
            if (id === 'trail') setCue(looking ? 'trailRide' : 'steering');
            instance.current?.view(!looking);
            look(!looking);
          }}
        >
          {looking ? <RotateCcw /> : <Orbit />}
        </button>
      )}
      {ready && overview && !error && (
        <RegionMap region={region} model={trip.model} thinking={thinking} toggle={() => {
          inPuzzles.current = !thinking;
          setThinking(!thinking);
          audio.label(thinking ? '回到游戏' : '想一想。点一座小岛，试试它的题目。');
        }}/>
      )}
      {again && <Again id={again} model={trip.model} close={() => setAgain(undefined)}
        play={playAgain} think={() => {setPuzzle(again); setAgain(undefined);}} />}
      {puzzle && <Think id={puzzle} sound={settings.sound} onClose={() => setPuzzle(undefined)}
        onComplete={() => {
          award(puzzle, 'think');
          const marker = instance.current?.events.get('visit-' + puzzle);
          if (marker) marker.button.dataset.puzzle = 'done';
          setPuzzle(undefined);
        }}/>}
      {ready && id === 'atlas' && (
        <a
          className="valley-disc atlas-return" data-short="返回"
          aria-label={route.includes('area=') ? '回到全岛' : '回到开场'}
          href={href(route.includes('area=') ? 'atlas' : 'welcome', trip.model)}
          data-town-back
        >
          <ChevronLeft />
        </a>
      )}
      {ready && id === 'atlas' && !error && !paused && (
        <a className="story-garden-action flower-map"
          href={'#/stories/flowers?from=' + encodeURIComponent(new URLSearchParams(route.split('?')[1]).get('area') || 'map')}
          onClick={cancelLabel}><Flower2 aria-hidden="true" />插花</a>
      )}
      {ready && id === 'atlas' && route.includes('area=shelf') && (
        <a href="#/stories/relay" className="valley-story-link">
          <BookOpen /> 故事接龙
        </a>
      )}
      {ready && id === 'atlas' && cue && !error && (
        <button
          type="button"
          className="valley-disc map-listen" data-short="听提示"
          aria-label={settings.sound ? "听听这里怎么玩" : "声音已关，听听这里怎么玩"}
          onClick={repeatClue}
        >
          {settings.sound ? <Volume2 /> : <VolumeX />}
        </button>
      )}
      {ready && cue && id !== 'atlas' && id !== 'welcome' && !error && (
        <button type="button" className="valley-question" onClick={challenge && mission && !continuable ? () => audio.label(mission) :
            rinseDone ? () => audio.label('点毛巾，把小车擦干。') : repeatClue}>
          {challenge && mission && !continuable && <span className="town-mission" role="status">新挑战 · {mission}</span>}
          {!challenge && id === 'H03' && !continuable && <span className="wash-progress">{washPhase === 'soap' ? '1 / 3　海绵起泡' : washPhase === 'rinse' ? '2 / 3　花洒冲洗' : '3 / 3　毛巾擦干'}</span>}
          {storyPlay && <span className="story-game-step">{chapter}{continuable && ' · 已完成'}</span>}
          {settings.sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
          {clues.length > 0 && <Clues items={clues} />}
          {(!challenge || !mission || continuable) && <span className="town-phrase">
            {rinseDone ? (washPhase === 'cloth' ? '冲好啦，点毛巾擦干小车。' : '正在擦干小车…') : note === lines.wheelMiss ? note : cue === 'forkRoad' ? '推车去桥边、车库，或点地图' : lines[cue]}
          </span>}
          {!challenge && (!clues.length || id === 'creek' || id === 'draw') && note && note !== lines.wheelMiss && !lines[cue].includes(note) && <small>{note}</small>}
        </button>
      )}
      {ready && !departing && id === 'S02' && result && cue !== 'tryRecall' && cue !== 'wrongFriend' && (
        <button type="button" className="recall-night" onClick={() => instance.current?.experiment?.(0)}>
          <RotateCcw /> 再躲一次
        </button>
      )}
      {ready && !departing && !error && (id === 'S01' || id === 'P01') && (
        <RampPanel
          history={trials}
          onLaunch={(n) => {
            sound.start();
            instance.current?.experiment?.(n);
          }}
        />
      )}
      {ready && !paused && !error && !continuable && bridge && bridgeReady && (
        <button className="story-garden-action bridge-push" type="button" {...bridgeControl}>
          <Token kind="go" />推车过桥<ArrowRight aria-hidden="true" />
        </button>
      )}
      {ready && rinseDone && !error && <button type="button" className="story-garden-action wash-cloth"
        disabled={washPhase === 'drying'} {...dryControl}><Sparkles />{washPhase === 'cloth' ? '毛巾擦干' : '擦干中…'}</button>}
      {seedAction && !error && (
        <button type="button" className="story-garden-action" {...gardenControl}>
          {seedAction} <ArrowRight size={20} />
        </button>
      )}
      {ready && !error && !continuable && !storyPlay && toy && (
        <a className="play-map" aria-label="回地图" href={href('atlas',trip.model)}>
          <Token kind="map" /><span>地图</span>
        </a>
      )}
      {ready && !paused && !error && !storyPlay && !challenge && toy && id !== 'trail' &&
        (replayStop || continuable || instance.current?.replayed) && (
        <button type="button" className="play-bonus" onClick={() => setAgain(replayStop || toy)}>
          <Sparkles aria-hidden="true"/>新挑战
        </button>
      )}
      {ready && !paused && !error && !storyPlay && (replayStop ||
        ((isToy(id) || bridge) && (continuable || instance.current?.replayed))) && (
        <button type="button" className="play-replay" {...replayControl}>
          <RotateCcw aria-hidden="true" />
          再玩一次
          {replayStop && <small>{replayStop === 'creek' ? '开合桥' : tickets[replayStop].title}</small>}
        </button>
      )}
      {ready && !error && departing && !bridge && (
        <div className="finish-board">
          <FinishBadge />
        <a className={storyPlay ? 'story-game-next' : 'activity-next'}
          aria-label={storyPlay && !relay ? '继续故事' : undefined}
          href={destination}
          onClick={e => {
            e.preventDefault();
            advance();
          }}
          onPointerDown={e => {
            if (e.isPrimary && e.pointerType === 'touch') continueTouch.current = {id: e.pointerId, x: e.clientX, y: e.clientY};
          }}
          onPointerCancel={() => { continueTouch.current = undefined; }}
          onPointerUp={e => {
            const start = continueTouch.current;
            continueTouch.current = undefined;
            if (start?.id === e.pointerId && Math.hypot(start.x - e.clientX, start.y - e.clientY) < 10) e.currentTarget.click();
          }}>
          {storyPlay ? <>
            <BookOpen aria-hidden="true" />
            <span>{relay ? relayNext(station) : <>继续故事<small>看第 4 幕</small></>}</span>
          </> : next ? <><Token kind="go" /><span>下一站<small>{tickets[next].title}</small></span></> :
            <><Token kind="map" />回地图</>}
          <ArrowRight aria-hidden="true" />
        </a>
        {(storyPlay || next) && <a className="finish-map" onClick={cancelLabel} href={href('atlas', trip.model)}>
          <Token kind="map" />回地图
        </a>}
        </div>
      )}
      {artSaved && !storyPlay && (
        <a className="valley-disc valley-next" aria-label="查看刚保存的作品" href="#/garage">
          <Check />
        </a>
      )}
      <span className="sr-only" role="status">
        {note}
      </span>

      {ready && (isToy(id) || id === 'draw') && (
        <Journal
          book={storyPlay?.book.id}
          result={result}
          id={id === 'draw' ? 'creek' : id}
          settings={settings}
          car={sourceCar}
          action={journal}
        />
      )}
      <dialog
        className="valley-pause-board"
        ref={modal}
        aria-label={leave ? '画作还未保存' : '暂停菜单'}
        onCancel={(e) => {
          e.preventDefault();
          if (leave) cancelLeave();
          else setPaused(false);
        }}
      >
        {leave ? (
          <div className="valley-icons">
            <button
              className="valley-disc big"
              aria-label="返回画纸保存作品"
              onClick={() => {
                cancelLeave();
                setPaused(false);
              }}
            >
              <Camera />
            </button>
            <button
              className="valley-disc"
              aria-label="放弃未保存的画离开"
              onClick={() => {
                leavingDirty.current = false;
                confirmLeave(undefined);
                leave.proceed();
              }}
            >
              <X />
            </button>
          </div>
        ) : (
          <div className="valley-icons">
            <button
              className="valley-disc big"
              data-caption={id === 'welcome' ? '关闭' : '继续'} aria-label={id === 'welcome' ? '关上菜单' : '继续玩'}
              autoFocus
              onClick={() => {
                audio.stop();
                setPaused(false);
              }}
            >
              {id === 'welcome' ? <X /> : <Play />}
            </button>
            {id === 'welcome' ? (
              trip.next !== 'fork' && (
                <a className="valley-disc" data-caption="继续" aria-label="继续上一次的游戏" href={href(trip.next, trip.model) + (trip.challenge ? '&challenge=1' : '')}>
                  <Play />
                </a>
              )
            ) : (
              <>
                <a
                  className="valley-disc"
                  href={continuable && nextPage ? nextPage : back}
                  data-town-back={continuable && nextPage ? undefined : true}
                  data-town-back-via={backVia}
                  data-caption={continuable && nextPage ? (relay ? '回接龙' : '看结局') : '返回'}
                  aria-label={relay ? '回到故事接龙' : (backLabel ?? '回到小镇')}
                  onClick={() => {
                    if (continuable) recordPage();
                    setPaused(false);
                  }}
                >
                  {storyPlay ? <BookOpen /> : backLabel === '回到选车' ? <CarFront /> : <House />}
                </a>
                <a
                  className="valley-disc"
                  data-caption="地图" aria-label="小镇地图"
                  href={href('atlas', trip.model)}
                  onClick={() => setPaused(false)}
                >
                  <Token kind="map" />
                </a>
                <button className="valley-disc" data-caption="重玩" aria-label="重新玩" onClick={handleReplay}>
                  <RotateCcw />
                </button>
                <a className="valley-disc" href={href('motors', trip.model)} data-caption="选车" aria-label="挑一辆车">
                  <Token kind="cars" />
                </a>
              </>
            )}
            <a className="valley-disc" href="#/stories" data-caption="绘本" aria-label="互动绘本">
              <Token kind="book" />
            </a>
            <button
              className="valley-disc"
              data-caption={settings.sound ? '声音开' : '声音关'} aria-label={settings.sound ? '关闭声音' : '开启声音'}
              onClick={() => change({sound: !settings.sound})}
            >
              {settings.sound ? <Volume2 /> : <VolumeX />}
            </button>
            <a className="valley-disc" href="#/garage" data-caption="作品" aria-label="我的车库和作品">
              <Images />
            </a>
            {trip.model !== originalToy && (
              <button
                className="valley-disc"
                data-caption="黄皮卡" aria-label="换回黄色皮卡"
                onClick={() => {
                  const t = readTrip(originalToy);
                  commit(t);
                  window.location.hash = href(id, originalToy);
                  setPaused(false);
                }}
              >
                <Undo2 />
              </button>
            )}
            <button
              className="valley-disc"
              data-caption="长按设置" aria-label="家长设置，长按两秒"
              onClick={(e) => {
                if (!e.detail) window.location.hash = '/parent';
                else setFamily(true);
              }}
              onPointerDown={() => {
                hold.current = setTimeout(() => {
                  window.location.hash = '/parent';
                }, 2000);
              }}
              onPointerUp={() => clearTimeout(hold.current)}
              onPointerCancel={() => clearTimeout(hold.current)}
              onPointerLeave={() => clearTimeout(hold.current)}
            >
              <Users />
            </button>
          </div>
        )}
        {!leave && <VoicePicker settings={settings} change={change} hideSound />}
      </dialog>
      {family && <ParentGate close={() => setFamily(false)} />}
      {error && (
        <div role="alert" className="valley-wait valley-error">
          <TriangleAlert />
          <p>立体场景没能打开。</p>
          <button onClick={restart}>再试一次</button>
          <button onClick={openCompatiblePage}>使用兼容模式</button>
        </div>
      )}
    </main>
  );
}
