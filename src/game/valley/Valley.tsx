import {motorpool} from './motorpool';
import {trail} from './trail';
import {art} from './art';
import {picnic} from './picnic';
import {Foley} from './foley';
import {night} from './night';
import {crossing} from './crossing';
import {ramp} from './ramp';
import {workshopGame} from './pit';
import {planks} from './planks';
import {atlas} from './atlas';
import {fork} from './fork';
import {wash} from './wash';
import {tow} from './tow';
import {lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type RefObject} from 'react';
import {
  Pause,
  Play,
  Map,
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
  Palette,
  TriangleAlert,
} from 'lucide-react';
import {ParentGate} from '../../components/ParentGate';
import {getActivity} from '../../domain/content';
import {newSessionId} from '../../domain/session-id';
import {db, safely, type Mark, type Settings} from '../../services/storage';
import {useLearningSession} from '../../hooks/useLearningSession';
import type {TownLeaveGuard} from '../../hooks/useTownNavigation';
import {activityFor, isToy, tickets, type ToyId} from '../playroom/shelf';
import {storyPlayCompletion, rememberStoryPlay} from '../../services/pending-story-progress';
import type {StoryPlay} from '../v2/story-workshop';
import {commit, href, readTrip, originalToy, saveValue, type LocationId} from './trip';
import {workshop} from './kit';
import {World, type Renderer, acquireRenderer, releaseRenderer} from './world';
import {creek} from './creek';
import {parking} from './parking';
import './valley.css';

type Props = {
  id: LocationId;
  route: string;
  settings: Settings;
  change: (patch: Partial<Settings>) => void;
  selected?: string | null;
  sourceCar: string;
  backHref: string;
  continueHref?: string;
  storyPlay?: StoryPlay;
  beforeLeave: RefObject<TownLeaveGuard | null>;
};
const Library = lazy(() => import('../../pages/World').then((m) => ({default: m.World})));
const Fallback = lazy(() => import('../../pages/Playroom').then((m) => ({default: m.Playroom})));

function Journal({
  result,
  id,
  settings,
  car,
  action,
}: {
  result: string;
  id: ToyId;
  settings: Settings;
  car: string;
  action: RefObject<ReturnType<typeof useLearningSession> | null>;
}) {
  const session = useLearningSession(getActivity(activityFor(id))!, settings, car, false);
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
    case 'motors':
      return motorpool(w);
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
  return <Visit key={props.route + pass} {...props} restart={() => replay((n) => n + 1)} />;
}
function Visit({
  id,
  route,
  change,
  settings,
  selected,
  sourceCar,
  backHref,
  storyPlay,
  continueHref,
  beforeLeave,
  restart,
}: Props & {restart: () => void}) {
  const [trip] = useState(() => readTrip(selected));
  const canvas = useRef<HTMLDivElement>(null),
    keys = useRef<HTMLDivElement>(null);
  const instance = useRef<World | null>(null);
  const [ready, setReady] = useState(false),
    [error, setError] = useState(false),
    [classic, setClassic] = useState(false);
  const [paused, setPaused] = useState(false),
    [family, setFamily] = useState(false),
    [note, say] = useState('');
  const [result, complete] = useState('');
  const [shot] = useState(newSessionId);
  const [artSaved, keep] = useState(false);
  const journal = useRef<ReturnType<typeof useLearningSession> | null>(null);
  const story = storyPlay ? storyPlay.book.id + '-' + storyPlay.choice.id : '';
  const [continuable, allow] = useState(
    () => !!storyPlay && storyPlayCompletion(storyPlay.book.id, storyPlay.choice.id),
  );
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
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  const modal = useRef<HTMLDialogElement>(null);
  const pause = () => {
    sound.stop();
    setPaused(true);
  };
  const handleReplay = () => {
    const again = () => {
      const w = instance.current;
      if (w) {
        w.captureState = undefined;
        saveValue(w.draftKey, null);
        if (id === 'creek' || id === 'draw') trip.guest = false;
      }
      if (storyPlay) rememberStoryPlay(storyPlay.book.id, storyPlay.choice.id, false);
      restart();
    };
    if (leavingDirty.current) confirmLeave({proceed: again, stay: () => {}});
    else again();
  };
  useLayoutEffect(() => {
    const prev = document.documentElement.style.overflow;
    if (!classic) {
      document.documentElement.style.overflow = 'hidden';
      window.scrollTo(0, 0);
    }
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [classic]);
  useEffect(() => {
    if (classic) return;
    beforeLeave.current = {
      request: (proceed, stay) => {
        if (!leavingDirty.current) return false;
        confirmLeave({proceed, stay});
        return true;
      },
      dismiss: () => confirmLeave(undefined),
    };
    const onkey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !family && !leave && !modal.current?.open) setPaused(true);
    };
    document.addEventListener('keydown', onkey);
    return () => {
      document.removeEventListener('keydown', onkey);
      beforeLeave.current = null;
    };
  }, [beforeLeave, classic, leave, family]);
  useEffect(() => {
    if (classic || error) return;
    let live = true,
      r: Renderer | undefined,
      w: World | undefined;
    const fail = () => {
      if (live) setError(true);
    };
    async function start() {
      const kit = await workshop();
      if (!live) {
        kit.dispose(kit.pickup);
        return;
      }
      r = acquireRenderer(canvas.current!, pocket);
      const screen = r.gpu.domElement;
      w = new World(
        r,
        kit,
        id,
        trip,
        keys.current!,
        {
          say,
          done: (msg) => {
            complete(msg);
            say(msg);
            if (storyPlay) {
              rememberStoryPlay(storyPlay.book.id, storyPlay.choice.id, true);
              allow(true);
            }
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
                  truck: trip.model === originalToy || undefined,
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
      );
      instance.current = w;
      await build(w);
      if (!live) return;
      if (id !== 'atlas' && id !== 'fork' && id !== 'motors') trip.next = id;
      commit(trip);
      w.start();
      const visible = () => {
        if (!live) return;
        if (screen.dataset.ready === 'true') setReady(true);
        else requestAnimationFrame(visible);
      };
      requestAnimationFrame(visible);
    }
    queueMicrotask(() => {
      if (live)
        void start().catch((e) => {
          if (live) {
            console.error('Valley entry', e);
            fail();
          }
        });
    });
    return () => {
      live = false;
      clearTimeout(hold.current);
      w?.dispose();
      if (w) sound.dispose();
      if (r) releaseRenderer(r);
      instance.current = null;
    };
  }, [classic, error]);
  useLayoutEffect(() => {
    const hold = paused || !!leave;
    instance.current?.pause(hold);
    const d = modal.current;
    if (hold && !d?.open) d?.showModal();
    if (!hold && d?.open) d.close();
  }, [paused, leave, ready]);
  if (classic)
    return (
      <Suspense>
        {isToy(id) ? (
          <Fallback
            id={id}
            carId={sourceCar}
            settings={settings}
            backHref={backHref}
            storyPlay={storyPlay}
            continueHref={continueHref}
            leaveGuard={beforeLeave}
          />
        ) : (
          <Library sound={settings.sound} />
        )}
      </Suspense>
    );
  const cancelLeave = () => {
    leave?.stay();
    confirmLeave(undefined);
  };
  const back = storyPlay
    ? backHref
    : backHref.startsWith('#/cars') || backHref === '#/garage'
      ? backHref
      : href('fork', trip.model);
  const pocket =
    storyPlay?.choice.playLabel ??
    (id === 'motors'
      ? '三维选车台'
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
      data-complete={String(!!result)}
      data-route={route}
    >
      <div ref={canvas} className="valley-screen" onPointerDown={sound.start} />
      <div className="valley-access" ref={keys} role="group" aria-label={pocket} inert={paused || !!leave} />
      {!ready && !error && (
        <div className="valley-wait" role="status" aria-label="小车正在出发">
          <CarFront />
        </div>
      )}
      {ready && (
        <button className="valley-disc valley-pause" type="button" aria-label="暂停" onClick={pause}>
          <Pause />
        </button>
      )}
      {ready && continuable && continueHref && (
        <a className="valley-disc valley-next" aria-label="继续故事" href={continueHref}>
          <BookOpen />
        </a>
      )}
      {artSaved && !storyPlay && (
        <a className="valley-disc valley-next" aria-label="查看刚保存的作品" href="#/garage">
          <Check />
        </a>
      )}
      <span className="sr-only" role="status">
        {note}
      </span>
      {result && (
        <span className="sr-only" role="status">
          {result}
        </span>
      )}
      {ready && isToy(id) && (
        <Journal result={result} id={id} settings={settings} car={sourceCar} action={journal} />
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
              aria-label="继续玩"
              autoFocus
              onClick={() => setPaused(false)}
            >
              <Play />
            </button>
            <a
              className="valley-disc"
              href={back}
              aria-label={storyPlay ? '回到故事' : '回到小镇'}
              onClick={() => setPaused(false)}
            >
              {storyPlay ? <BookOpen /> : <House />}
            </a>
            <a
              className="valley-disc"
              aria-label="小镇地图"
              href={href('atlas', trip.model)}
              onClick={() => setPaused(false)}
            >
              <Map />
            </a>
            <button className="valley-disc" aria-label="重新玩" onClick={handleReplay}>
              <RotateCcw />
            </button>
            <button
              className="valley-disc"
              aria-label={settings.sound ? '关闭声音' : '开启声音'}
              onClick={() => change({sound: !settings.sound})}
            >
              {settings.sound ? <Volume2 /> : <VolumeX />}
            </button>
            <a
              className="valley-disc"
              href={id === 'motors' ? '#/cars' : href('motors', trip.model)}
              aria-label={id === 'motors' ? '车型搜索和资料' : '挑一辆车'}
            >
              <CarFront />
            </a>
            <a className="valley-disc" href="#/garage" aria-label="我的车库和作品">
              <Palette />
            </a>
            {trip.model !== originalToy && (
              <button
                className="valley-disc"
                aria-label="换回黄色皮卡"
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
              aria-label="家长设置，长按两秒"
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
      </dialog>
      {family && <ParentGate close={() => setFamily(false)} />}
      {error && (
        <div role="alert" className="valley-wait valley-error">
          <TriangleAlert />
          <p>立体场景没能打开。</p>
          <button onClick={restart}>再试一次</button>
          <button onClick={() => setClassic(true)}>使用兼容模式</button>
        </div>
      )}
    </main>
  );
}
