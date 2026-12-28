import {warmModel} from '../three/showroom-request';
import {latestSound, persistSettings, resumeSound, sharedSoundKey} from '../services/sound-settings';
import {cancelLabel} from '../services/town-speech';
import {routeToValley, readTrip} from '../game/valley/trip';
import {RouteArrival, useTownNavigation, type TownLeaveGuard} from '../hooks/useTownNavigation';
import {activityPlace, townIds} from '../domain/town';
import {dispatchRoute} from '../domain/dispatch-route';
import {getStoryBook, getStoryChoice} from '../domain/story-books';
import {PageRecovery} from '../components/PageRecovery';
import {activeCar, rememberCar} from '../domain/active-car';
import {ParentGate} from '../components/ParentGate';
import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import {getActivity, getCar, selectableCarIds, historicalCarIds} from '../domain/content';
import {audio} from '../services/audio';
import {classicVoiceFor, narratorFor} from '../domain/narrators';
import {db, defaultSettings, safely, storageStatus, type Settings} from '../services/storage';
import {Token} from '../game/valley/Insignia';
import {Images, Volume2 as Listen, VolumeX as Mute, Users as Family} from 'lucide-react';
import '../styles/seafront.css';
import {symbolPreview} from '../visual/play-symbols';
import {isToy} from '../game/playroom/shelf';
import {entryPage} from '../components/entryPage';
const Valley = entryPage(() => import('../game/valley/Valley').then((m) => m.Valley));
const StoryToys = entryPage(() => import('../pages/StoryToys').then((m) => m.StoryToys));
const Playroom = entryPage(() => import('../pages/Playroom').then((m) => m.Playroom));
const World = entryPage(() => import('../pages/World').then((m) => m.World));
const Garage = entryPage(() => import('../pages/Browse').then((m) => m.Garage));
const Showroom = entryPage(() => import('../pages/Browse').then((m) => m.Showroom));
const Parent = entryPage(() => import('../pages/Parent').then((m) => m.Parent));
const Flowers = entryPage(() => import('../components/FlowerVase').then(m => m.FlowerRoom));
const StoryLibrary = entryPage(() => import('../pages/StoryLibrary').then(m => m.default));
const Story = entryPage(() => import('../pages/Stories').then((m) => m.Story));
const controlArtwork = {
  '--town-chevron': `url("${symbolPreview('chevron')}")`,
  '--town-check': `url("${symbolPreview('check')}")`,
} as CSSProperties;
export default function App() {
  const [parentGate, setParentGate] = useState(false);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoritesUnavailable, setFavoritesUnavailable] = useState(false);
  const [favoritePending, setFavoritePending] = useState<string[]>([]);
  const [favoriteErrors, setFavoriteErrors] = useState<Record<string, string>>({});
  const favoriteLocks = useRef(new Set<string>());
  const [loaded, setLoaded] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const audioError = useSyncExternalStore(audio.subscribe, audio.getError);
  const storageFailed = useSyncExternalStore(storageStatus.subscribe, storageStatus.get);
  const reloadFavorites = useCallback(async () => {
    const rows = await safely(() => db.favorites.toArray(), undefined, 'favorites:read');
    if (rows) setFavorites(selectableCarIds(rows.map((row) => row.carId)));
    setFavoritesUnavailable(!rows);
  }, []);
  const loadLocal = useCallback(async () => {
    const [saved] = await Promise.all([
      safely(() => db.settings.get('default'), undefined, 'settings:read'),
      reloadFavorites(),
    ]);
    const next = resumeSound(saved || defaultSettings);
    setSettings(next);
    audio.setVolume(next.volume ?? 100);
    audio.setVoice(classicVoiceFor(next), narratorFor(next));
    audio.setEnabled(next.sound);
    setLoaded(true);
  }, [reloadFavorites]);
  const onNavigate = useCallback(() => {
    audio.stop();
    clearTimeout(holdTimer.current);
    setParentGate(false);
  }, []);
  const beforeLeave = useRef<TownLeaveGuard | null>(null);
  const {route, arrival, from} = useTownNavigation(onNavigate, beforeLeave);
  useEffect(() => {
    void loadLocal();
    const hide = () => {
      if (document.hidden) {cancelLabel(); audio.stop();}
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      clearTimeout(holdTimer.current);
      document.removeEventListener('visibilitychange', hide);
      audio.stop();
    };
  }, [loadLocal]);
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== sharedSoundKey || !event.newValue) return;
      const next = latestSound(settings);
      audio.setVolume(next.volume ?? 100);
      audio.setVoice(classicVoiceFor(next), narratorFor(next));
      audio.setEnabled(next.sound);
      setSettings(next);
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [settings]);
  const updateSettings = (patch: Partial<Settings>) => {
    const next = {...latestSound(settings), ...patch};
    void persistSettings(next);
    setSettings(next);
    audio.setVolume(next.volume ?? 100);
    audio.setVoice(classicVoiceFor(next), narratorFor(next));
    audio.setEnabled(next.sound, true);
  };
  const toggleFavorite = async (carId: string) => {
    if (favoriteLocks.current.has(carId)) return;
    favoriteLocks.current.add(carId);
    setFavoritePending((current) => [...current, carId]);
    const exists = favorites.includes(carId);
    const saved = await safely(
      async () => {
        if (exists) await db.favorites.bulkDelete(historicalCarIds.filter((id) => getCar(id)?.id === carId));
        else await db.favorites.put({carId, at: new Date().toISOString()});
        return true;
      },
      false,
      `favorite:${carId}`,
    );
    if (saved) {
      setFavorites((current) =>
        exists ? current.filter((id) => id !== carId) : [...new Set([...current, carId])],
      );
      setFavoriteErrors((current) => {
        const next = {...current};
        delete next[carId];
        return next;
      });
    } else
      setFavoriteErrors((current) => ({
        ...current,
        [carId]: exists
          ? '这次取消收藏没有保存，原收藏还在。请再点一次重试。'
          : '这次收藏没有保存。请再点一次重试。',
      }));
    favoriteLocks.current.delete(carId);
    setFavoritePending((current) => current.filter((id) => id !== carId));
  };
  const [path, query = ''] = route.split('?');
  const params = new URLSearchParams(query);
  const parts = path.split('/');
  const workshopId = path === dispatchRoute ? 'D01' : parts[2];
  const workshopActivity =
    workshopId === 'D02' ? 'M03' : workshopId === 'D01' || workshopId === 'D03' ? 'M01' : workshopId;
  const activity = parts[1] === 'play' ? getActivity(workshopActivity) : undefined;
  const requestedCar = getCar(params.get('car') || activeCar());
  const detailCar = parts[1] === 'cars' ? getCar(parts[2]) : undefined;
  useEffect(() => {
    const id = detailCar?.id || requestedCar?.id;
    if (id) rememberCar(id);
  }, [detailCar?.id, requestedCar?.id]);
  const requestedStory = getStoryBook(params.get('story') ?? '');
  const rawStep = Number(params.get('step') || 0);
  const step = Number.isInteger(rawStep) ? Math.max(0, Math.min(3, rawStep)) : 0;
  const requestedBranch =
    requestedStory &&
    (params.has('choice')
      ? getStoryChoice(requestedStory, params.get('choice'))
      : requestedStory.choices.find((choice) => choice.activity === workshopId));
  const storyPlay =
    requestedStory && requestedBranch?.activity === workshopId && activity && step === 2
      ? {book: requestedStory, choice: requestedBranch}
      : undefined;
  const relay = !!storyPlay && params.get('relay') === '1';
  const storyPath = storyPlay ? `/stories/${storyPlay.book.id}` : undefined;
  const fromStudio = params.get('origin') === 'studio';
  const storyOrigin = fromStudio ? '&origin=studio' : '';
  const backStory = relay ? '#/stories/relay' : storyPlay
    ? `#${storyPath}?step=2${storyOrigin}&choice=${storyPlay.choice.id}`
    : undefined;
  const backStoryVia = storyPath && from?.split('?')[0] === storyPath ? from : undefined;
  const continueStory = relay ? '#/stories/relay' : storyPlay
    ? `#${storyPath}?step=3${storyOrigin}&played=${storyPlay.choice.id}`
    : undefined;
  const fromCars =
    from === '/cars' ||
    from === '/welcome' ||
    from?.startsWith('/cars/') ||
    from?.startsWith('/explore/motors');
  const backHref =
    backStory ||
    (fromCars
      ? `#${from}`
      : from === '/garage'
        ? '#/garage'
        : from === '/explore' || from?.startsWith('/explore/')
          ? `#${from}`
          : activity
            ? `#/explore/${activityPlace(activity.id).id}`
            : '#/explore');
  const creek = path === '/explore/creek';
  const backLabel = backStory
    ? '回到故事'
    : fromCars
      ? '回到选车'
      : from === '/garage'
        ? '回车库'
        : undefined;
  const stopHold = () => clearTimeout(holdTimer.current);
  // A query before the hash selects the compatibility UI for this tab's navigation.
  // The hash-local flag still limits the switch to one scene.
  const classic = new URLSearchParams(location.search).get('classic') === '1' || params.has('classic');
  const motors = path === '/explore/motors';
  const showcase = motors || path === '/welcome' || path === '/cars' || !!detailCar;
  // Start transport while the route module is still loading.
  useEffect(() => {
    if (!showcase) return;
    // Read the saved choice once per entry. Changing paint or saving a favorite
    // after switching cars must not start another download of the selected car.
    const initial = motors ? readTrip(new URLSearchParams(query).get('car')).model : detailCar?.id ?? activeCar();
    return warmModel(initial);
  }, [showcase, motors, detailCar?.id, query, path]);
  const valley = routeToValley(path);
  const soundNotice = (
    <div className="audio-notice" role="status">
      <Mute size={18} /> {audioError}
      {!settings.sound && <button onClick={() => updateSettings({sound: true})}>开启声音</button>}
      <button aria-label="关掉声音提示" onClick={() => audio.stop()}>×</button>
    </div>
  );
  const immersive = showcase || path === '/garage' || parts[1] === 'stories' || path === '/parent';
  useEffect(()=>{
    if(classic || !loaded || !settings.sound)return;
    if(path==='/garage')void audio.play('talk-myGarage');
    if(motors||path==='/cars'||path==='/welcome')void audio.play('talk-motorDesk');
  },[classic,loaded,motors,path,settings.sound]);
  if (valley && !classic) {
    const preparing = (
      <div className="town-loading" role="status" aria-label="正在出发">
        <span className="entry-mark" />
      </div>
    );
    return (
      <PageRecovery key={route}>
        <Suspense fallback={preparing}>
          {!loaded ? (
            preparing
          ) : (
            <Valley
              id={valley}
              from={from}
              route={route}
              settings={settings}
              change={updateSettings}
              selected={params.get('car')}
              sourceCar={requestedCar?.id ?? 'CAR01'}
              backHref={backHref}
              backLabel={backLabel}
              backVia={backStoryVia}
              continueHref={continueStory}
              storyPlay={storyPlay}
              beforeLeave={beforeLeave}
            />
          )}
        </Suspense>
        {audioError && soundNotice}
      </PageRecovery>
    );
  }
  return (
    <div
      className={
        'seafront ' +
        (showcase ? 'motor-hall' : path === '/parent' ? 'adult-route' : immersive ? '' : 'safe-lane')
      }
      style={controlArtwork}
    >
      <header className="site-header pier-header">
        <nav className="port-doors" aria-label="主要导航">
          <a className="wheel-key" href="#/explore" data-short="首页" aria-label="汽车小镇首页">
            <Token kind="house" />
          </a>
          {(!showcase || detailCar) && (
            <a className="wheel-key" href="#/cars" data-short="看车" aria-label="看车">
              <Token kind="cars" />
            </a>
          )}
          {path !== '/garage' && (
            <a className="wheel-key" href="#/garage" data-short="车库" aria-label="我的车库">
              <Images />
            </a>
          )}
        </nav>
        <div className="port-preferences">
          <button
            type="button"
            className="wheel-key"
            data-short={settings.sound ? '声音开' : '声音关'} aria-label={settings.sound ? '关闭声音' : '开启声音'}
            aria-pressed={settings.sound}
            disabled={!loaded}
            onClick={() => updateSettings({sound: !settings.sound})}
          >
            {settings.sound ? <Listen /> : <Mute />}
          </button>
          {!showcase && (
            <button
              type="button"
              className="wheel-key"
              data-short="家长" aria-label="家长设置，长按两秒或按回车进入"
              onPointerDown={() => {
                stopHold();
                holdTimer.current = setTimeout(() => {
                  window.location.hash = '/parent';
                }, 2000);
              }}
              onPointerUp={stopHold}
              onPointerCancel={stopHold}
              onPointerLeave={stopHold}
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => {
                if (path === '/parent') return;
                if (!e.detail) window.location.hash = '/parent';
                else setParentGate(true);
              }}
            >
              <Family />
            </button>
          )}
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className={activity || creek ? 'activity-main' : ''}>
        <PageRecovery key={route}>
          <Suspense
            key={route}
            fallback={
              <div className="town-loading" role="status" aria-label="正在准备">
                <span className="entry-mark" />
              </div>
            }
          >
            {showcase ? (
              <Showroom
                sound={settings.sound}
                key={route}
                useNarrator={!classic && !settings.fixedVoice}
                initial={motors ? readTrip(params.get('car')).model : undefined}
                detail={detailCar?.id}
                backToGarage={from === '/garage'}
                favorites={favorites}
                favoritePending={favoritePending}
                favoriteErrors={favoriteErrors}
                favoritesUnavailable={favoritesUnavailable}
                reloadFavorites={reloadFavorites}
                toggleFavorite={toggleFavorite}
                loaded={loaded}
              />
            ) : path === '/garage' ? (
              <Garage
                favorites={favorites}
                loaded={loaded}
                favoritesUnavailable={favoritesUnavailable}
                reloadFavorites={reloadFavorites}
              />
            ) : creek ? (
              loaded && (
                <Playroom
                  id="creek"
                  carId={requestedCar?.id ?? 'CAR01'}
                  backHref="#/explore"
                  settings={settings}
                />
              )
            ) : parts[1] === 'explore' &&
              (!parts[2] || [...townIds, 'travel', 'fork', 'trail', 'atlas', 'draw'].includes(parts[2])) ? (
              <World sound={settings.sound} key={parts[2] || 'all'} sceneId={parts[2]} />
            ) : path === '/parent' ? (
              <Parent
                settings={settings}
                update={updateSettings}
                storageFailed={storageFailed}
                reload={loadLocal}
              />
            ) : path === '/stories/flowers' ? (
              <Flowers origin={params.get('from')} />
            ) : path === '/stories' || path === '/stories/relay' ? (
              loaded && <StoryLibrary settings={settings} change={updateSettings} relay={path==='/stories/relay'} />
            ) : parts[1] === 'stories' && getStoryBook(parts[2]) ? (
              <Story
                key={`${parts[2]}-${params.get('step') || 'resume'}`}
                settings={settings} change={updateSettings}
                storyId={parts[2]}
                backToStudio={fromStudio || from === '/explore/studio'}
                initialFrame={params.has('step') ? step : undefined}
                soundEnabled={settings.sound}
                initialBranch={params.get('choice') ?? undefined}
                playedBranch={params.get('played') ?? undefined}
              />
            ) : activity && storyPlay && continueStory && storyPlay.choice.toy ? (
              loaded && (
                <StoryToys
                  key={route}
                  storyPlay={storyPlay}
                  toy={storyPlay.choice.toy}
                  carId={requestedCar?.id ?? 'CAR01'}
                  settings={settings}
                  backHref={backHref}
                  backVia={backStoryVia}
                  continueHref={continueStory}
                />
              )
            ) : activity && isToy(workshopId) ? (
              loaded && (
                <Playroom
                  leaveGuard={beforeLeave}
                  key={route}
                  id={workshopId}
                  carId={requestedCar?.id ?? 'CAR01'}
                  settings={settings}
                  backLabel={backLabel}
                  backHref={backHref}
                  backVia={backStoryVia}
                  continueHref={continueStory}
                  storyPlay={storyPlay}
                />
              )
            ) : (
              <section className="empty-state page-recovery">
                <Token kind="house" />
                <h1>这个地方暂时找不到</h1>
                <p>从小镇地图选一个地方接着玩。</p>
                <a className="town-primary-link" aria-label="回到乐园" href="#/explore">
                  回到小镇
                </a>
              </section>
            )}
            {(loaded || (!activity && !detailCar && !creek)) && <RouteArrival arrival={arrival} />}
          </Suspense>
        </PageRecovery>
      </main>
      {audioError && soundNotice}
      {parentGate && <ParentGate close={() => setParentGate(false)} />}
    </div>
  );
}
