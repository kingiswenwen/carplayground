import {warmModel} from '../three/showroom-request';
import {childCarName} from '../domain/showroom-labels';
import {vehicleTypeLine} from '../domain/voice-lines';
import {vehicleClip} from '../domain/narrators';

import {colorFamily, swatches} from '../domain/car-colour';
import {watchPreviews} from '../domain/paint-preview';
import {href, commit, readTrip, factoryPaint, originalToy} from '../game/valley/trip';
import '../styles/marina.css';

import {CatalogueSelect} from '../components/CatalogueSelect';
import {TownSearch} from '../components/TownSearch';
import {activeCar, rememberCar} from '../domain/active-car';
import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {VehicleViews} from '../components/VehicleViews';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  Volume2,
  VolumeX,
  Pause,
  Download,
  RotateCcw,
  X,
  Info,
  ChevronUp,
  Sparkles,
  Truck,
  Droplets,
  SquareParking,
  Cog,
  Construction,
  Palette,
  Paintbrush,
  Camera,
  Map as MapIcon,
} from 'lucide-react';
import {ModelBay} from '../components/ModelBay';

import {vehicleModel, vehicleModels} from '../domain/vehicle-models';
import {content, getCar, selectableCarIds, type Car} from '../domain/content';
import {arrivals, brandOrigin, filterCatalogue} from '../domain/catalog';
import {audio} from '../services/audio';
import {db, safely, type Creation} from '../services/storage';
import {ArtworkView} from '../components/ArtworkView';
import vehicleProfiles from '../../content/vehicle-profiles.json';
function SpokenVehicleLabel({
  sound,
  clip,
  label,
  visible = '听车名',
  typeLabel = false,
}: {
  sound: boolean;
  clip: string;
  label: string;
  visible?: string;
  typeLabel?: boolean;
}) {
  const [phase, setPhase] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle');
  const request = useRef(0),
    playing = useRef(false);
  const active = phase === 'loading' || phase === 'playing';
  const toggle = async () => {
    const attempt = ++request.current;
    if (playing.current) {
      playing.current = false;
      audio.stop();
      setPhase('idle');
      return;
    }
    playing.current = true;
    let failed = false;
    setPhase('loading');
    try {
      await audio.playRequestedClip(clip, {
        onPlay: () => {
          if (request.current === attempt) setPhase('playing');
        },
        onError: () => {
          failed = true;
        },
      });
    } catch {
      failed = true;
    }
    if (request.current === attempt) {
      playing.current = false;
      setPhase(failed ? 'error' : 'idle');
    }
  };
  const accessible = active ? `停止${label}` : phase === 'error' ? `重试${label}` : label;
  return (
    <div className={typeLabel ? 'vehicle-audio vehicle-type-audio' : 'vehicle-audio'}>
      <button
        className={typeLabel ? 'vehicle-type-listen' : 'vehicle-secondary'}
        type="button"
        onClick={() => void toggle()}
        aria-label={accessible} data-short={typeLabel ? undefined : active ? '停止' : '听车名'}
        aria-pressed={active}
      >
        {active ? <Pause aria-hidden="true" /> : sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        <span>{typeLabel ? visible : phase === 'loading' ? '停止等待' : accessible}</span>
      </button>
      <span className="sr-only" role="status">
        {phase === 'loading'
          ? '正在打开录音'
          : phase === 'playing'
            ? '正在播放录音'
            : phase === 'error'
              ? '录音暂时没能播放，可以再试一次。'
              : ''}
      </span>
    </div>
  );
}
function VehicleTypeButton({car, useNarrator, sound}: {car: Car; useNarrator: boolean; sound: boolean}) {
  const name = vehicleProfiles.find((item) => item.id === car.id)!.bodyStyle;
  return (
    <SpokenVehicleLabel sound={sound} clip={vehicleClip(vehicleTypeLine(name), useNarrator)} label={`听车身类型：${name}`} visible={name.replace(/ *SUV/, '运动多用途车')} typeLabel />
  );
}
function VehicleProfile({
  car,
  id,
  hidden = false,
  showName = false,
}: {
  car: Car;
  id: string;
  hidden?: boolean;
  showName?: boolean;
}) {
  const profile = vehicleProfiles.find((item) => item.id === car.id)!;
  return (
    <section className="vehicle-profile" id={id} hidden={hidden} aria-labelledby={`${id}-heading`}>
      <header className="vehicle-profile-header">
        <h2 id={`${id}-heading`}>车型详情</h2>
        {showName && <p>{car.name}</p>}
      </header>
      <dl className="vehicle-specs">
        <div>
          <dt>品牌</dt>
          <dd>{car.zhBrand}</dd>
        </div>
        <div>
          <dt>品牌发源地</dt>
          <dd>{brandOrigin(car.brand)}</dd>
        </div>
        <div>
          <dt>车身类型</dt>
          <dd>{profile.bodyStyle}</dd>
        </div>
      </dl>
      <p className="vehicle-fact">{profile.fact}</p>
      <a
        className="vehicle-text-control vehicle-source"
        href={profile.source}
        target="_blank"
        rel="noreferrer"
      >
        查看车型资料
        <ArrowRight aria-hidden="true" />
      </a>
    </section>
  );
}
type FavoriteAvailability = {favoritesUnavailable?: boolean; reloadFavorites?: () => void};
type FavoriteProps = FavoriteAvailability & {
  favorite: boolean;
  favoriteBusy?: boolean;
  favoriteError?: string;
  toggleFavorite: () => void;
};
function FavoriteButton({
  favorite,
  favoriteBusy,
  toggleFavorite,
  loaded = true,
  favoritesUnavailable,
  reloadFavorites,
}: FavoriteProps & {loaded?: boolean}) {
  if (favoritesUnavailable && loaded)
    return (
      <button className="vehicle-secondary favorite-button wheel-key" type="button" onClick={reloadFavorites}>
        <RotateCcw aria-hidden="true" />
        <span>重试打开收藏</span>
      </button>
    );
  const label = !loaded ? '正在打开收藏…' : favoriteBusy ? '正在保存…' : favorite ? '取消收藏' : '收藏这辆车';
  return (
    <button
      className="vehicle-secondary favorite-button wheel-key"
      type="button"
      onClick={toggleFavorite}
      disabled={!loaded || favoriteBusy}
      aria-label={label} data-short={favorite ? "已收藏" : "收藏"}
      aria-pressed={favorite}
    >
      <Heart aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
function FavoriteError({message, retry}: {message?: string; retry: () => void}) {
  if (!message) return null;
  return (
    <div className="activity-feedback vehicle-favorite-error" role="status">
      <span>{message}</span>
      <button className="vehicle-text-control" onClick={retry}>
        重试收藏
      </button>
    </div>
  );
}
type ShowroomProps = FavoriteAvailability & {
  sound: boolean;
  useNarrator: boolean;
  initial?: string;
  detail?: string;
  backToGarage?: boolean;
  favorites: string[];
  favoritePending: string[];
  favoriteErrors: Record<string, string>;
  toggleFavorite: (id: string) => void;
  loaded: boolean;
};
const defaultCatalogue = {
  brand: 'all',
  origin: 'all',
  query: '',
  shape: '',
  color: '',
  chosen: '',
  newOnly: false,
};
type CatalogueState = typeof defaultCatalogue;
function showroomColors() {
  return new Map(vehicleModels.map(({id, color}) => [id, colorFamily(factoryPaint(id) ?? color)]));
}
const catalogueByEntry = new Map<string, CatalogueState>();
function catalogueEntry() {
  const id = history.state?.townNavigationEntry;
  return typeof id === 'string' ? 'town-catalogue:' + id : undefined;
}
function readCatalogue() {
  const entry = catalogueEntry();
  if (entry) {
    const cached = catalogueByEntry.get(entry);
    if (cached) return cached;
    try {
      const saved = sessionStorage.getItem(entry);
      if (saved) return JSON.parse(saved) as CatalogueState;
    } catch {
      /* Storage can be disabled. */
    }
  }
  return history.state?.townCatalogue ?? defaultCatalogue;
}
export function Showroom({
  sound,
  useNarrator,
  favorites,
  favoritePending,
  favoriteErrors,
  toggleFavorite,
  loaded,
  favoritesUnavailable,
  reloadFavorites,
  initial,
  detail,
  backToGarage,
}: ShowroomProps) {
  const [catalogue, setCatalogue] = useState<CatalogueState>(() => {
    const saved = readCatalogue();
    // A browser back entry can still point to a brand or a model that left the showroom.
    if ((saved.chosen && saved.chosen !== originalToy && !vehicleModel(saved.chosen)) ||
        !content.cars.some(c => (saved.brand === 'all' || c.brand === saved.brand) &&
          (saved.origin === 'all' || brandOrigin(c.brand) === saved.origin))) return defaultCatalogue;
    return saved;
  });
  const latestCatalogue = useRef(catalogue);
  const {brand, origin, query, newOnly = false, shape = ''} = catalogue;
  const [colors, setColors] = useState(showroomColors);
  useEffect(() => watchPreviews(() => setColors(showroomColors())), []);
  const offeredColors = new Set<string>(colors.values());
  const color = offeredColors.has(catalogue.color) ? catalogue.color : '';
  const updateCatalogue = (patch: Partial<CatalogueState>) => {
    const next = {...latestCatalogue.current, ...patch};
    latestCatalogue.current = next;
    const entry = catalogueEntry();
    if (entry) {
      catalogueByEntry.set(entry, next);
      try {
        sessionStorage.setItem(entry, JSON.stringify(next));
      } catch {
        /* Keep this visit in memory. */
      }
    }
    setCatalogue(next);
  };
  const [id, setId] = useState(() => {
    const wanted = catalogue.chosen || detail || initial || activeCar();
    return wanted === originalToy || vehicleModel(wanted) ? wanted : vehicleModels[0].id;
  });
  const car = id !== originalToy ? getCar(id) : undefined;
  // Opening a favorite goes directly to the model, bypassing the picker.
  const entryClip = useRef(detail && car ? car.audio : undefined);
  useEffect(() => {
    if (!loaded || !entryClip.current) return;
    void audio.play(vehicleClip(entryClip.current, useNarrator));
  }, [loaded, useNarrator]);
  const preview = useRef<HTMLDivElement>(null),
    revealPreview = useRef(false);
  const picker = useRef<HTMLElement>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  useEffect(() => {
    if (detail && car)
      void safely(
        () => db.recent.put({carId: car.id, at: new Date().toISOString()}),
        undefined,
        'recent:' + car.id,
      );
  }, [detail, id]);
  useLayoutEffect(() => {
    if (!revealPreview.current) return;
    revealPreview.current = false;
    const frame = requestAnimationFrame(() => {
      const stage = preview.current;
      if (!stage) return;
      const bounds = stage.getBoundingClientRect();
      if (bounds.top < 0 || bounds.bottom > window.innerHeight + 1)
        stage.scrollIntoView({
          block: 'center',
          inline: 'nearest',
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
    });
    return () => cancelAnimationFrame(frame);
  }, [id]);
  // Keep the belt stable while swiping. Refresh recent cars on the next visit.
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    void safely(() => db.recent.toArray(), [], 'recent:read').then((rows) =>
      setRecent(selectableCarIds(rows.sort((a, b) => b.at.localeCompare(a.at)).map(row => row.carId)).slice(0, 8)),
    );
  }, []);
  const preferred = new Set([
    ...favorites, ...recent,
    'CAR213', 'CAR163', 'CAR181', 'CAR201', 'CAR228', 'CAR205', 'CAR178', 'CAR212',
  ]);
  const ranks = new Map([...preferred].map((key, index) => [key, index]));
  const rank = (key: string) => ranks.get(key) ?? preferred.size;
  const available = content.cars.filter((c) => !!vehicleModel(c.id)).sort((a, b) => rank(a.id) - rank(b.id));
  const selection = newOnly ? arrivals.flatMap((key) => available.filter((c) => c.id === key)) : available;
  const brands = [
    ...new Set(
      available.filter((c) => origin === 'all' || brandOrigin(c.brand) === origin).map((c) => c.brand),
    ),
  ];
  const countries = [
    ...new Set(
      available
        .filter((c) => brand === 'all' || c.brand === brand)
        .map((c) => brandOrigin(c.brand))
        .filter(Boolean),
    ),
  ];
  const filtered = filterCatalogue(selection, {brand, origin, query}).filter(
    (c) => (!shape || vehicleProfiles.find((profile) => profile.id === c.id)?.bodyStyle.includes(shape)) &&
      (!color || colors.get(c.id) === color),
  );
  const clearFilters = () => updateCatalogue({...defaultCatalogue, chosen: id});
  const choose = (choice: string) => {
    if (choice === id) return;
    const next = choice !== originalToy ? getCar(choice) : null;
    if (!next && choice !== originalToy) return;
    if (next) warmModel(choice);
    setProfileOpen(false);
    revealPreview.current = true;
    setId(choice);
    updateCatalogue({chosen: choice});
    commit(readTrip(choice));
    audio.stop();
    if (next) {
      rememberCar(choice);
      void safely(() => db.recent.put({carId: choice, at: new Date().toISOString()}), undefined, 'recent:' + choice);
      void audio.play(vehicleClip(next.audio, useNarrator));
    } else void audio.play('talk-townTruck');
  };
  const openPicker = () => {
    const target = picker.current;
    target?.focus({preventScroll: true});
    target?.scrollIntoView({block: 'start', behavior: 'instant'});
  };
  const closePicker = () => {
    preview.current?.scrollIntoView({block: 'start', behavior: 'instant'});
    preview.current?.querySelector<HTMLElement>('.showroom-picker-shortcut')?.focus({preventScroll: true});
  };
  const order = [originalToy, ...available.map((c) => c.id)];
  const name = car ? childCarName(car) : '小镇皮卡';
  return (
    <div className={detail ? 'picture-detail motor-show' : 'picture-showroom motor-show'}>
      <div className="car-roundabout" ref={preview}>
        <VehicleViews carId={id} order={order} choose={choose} openPicker={openPicker}>
          <div className="tour-nameplate" aria-live="polite">
            {car ? <SpokenVehicleLabel sound={sound} key={car.id} clip={vehicleClip(car.audio, useNarrator)} label="听车名" />
              : <SpokenVehicleLabel sound={sound} key="pickup" clip="talk-townTruck" label="听皮卡介绍"/>}
            <div>
              <h1 title={car?.name}>{name}</h1>
              {car && <VehicleTypeButton sound={sound} key={car.id} car={car} useNarrator={useNarrator} />}
            </div>
            {car && (
              <button
                type="button"
                className="tour-fact" data-short={profileOpen ? "关闭" : "详情"}
                aria-label="车型详情"
                aria-expanded={profileOpen}
                aria-controls="showroom-vehicle-profile"
                onClick={() => setProfileOpen((value) => !value)}
              >
                {profileOpen ? <X /> : <Info />}
              </button>
            )}
          </div>
          {car && (
            <>
              <FavoriteButton
                favorite={favorites.includes(id)}
                favoriteBusy={favoritePending.includes(id)}
                toggleFavorite={() => toggleFavorite(id)}
                loaded={loaded}
                favoritesUnavailable={favoritesUnavailable}
                reloadFavorites={reloadFavorites}
              />
              <FavoriteError
                message={favoritesUnavailable ? undefined : favoriteErrors[id]}
                retry={() => toggleFavorite(id)}
              />
            </>
          )}
          {detail && (
            <a
              className="wheel-key detail-back" data-short="返回"
              data-town-back
              href={backToGarage ? '#/garage' : '#/cars'}
              aria-label={backToGarage ? '回车库' : '回到选车'}
            >
              <ArrowLeft />
            </a>
          )}
        </VehicleViews>
        {car && profileOpen && <VehicleProfile car={car} id="showroom-vehicle-profile" showName />}
      </div>
      {car && detail && !profileOpen && (
        <div className="spec-sheet">
          <VehicleProfile car={car} id="showroom-vehicle-profile" showName />
        </div>
      )}
      <section
        className="collection-deck"
        id="showroom-picker"
        ref={picker}
        tabIndex={-1}
        aria-label="挑选小车"
      >
        <div className="collection-banner">
          <button className="wheel-key" type="button" data-short="展台" aria-label="回到展台" onClick={closePicker}>
            <ChevronUp />
          </button>
          <span className="garage-count"><small>亲子看车</small>{vehicleModels.length} 款立体车</span>
          <button
            type="button"
            className="arrivals-toggle"
            aria-pressed={newOnly}
            onClick={() => updateCatalogue({newOnly: !newOnly})}
          >
            {newOnly ? <Check /> : <Sparkles />}新收录
          </button>
        </div>
        <div className="garage-filters">
          <TownSearch
            className="garage-search"
            label="查找车型或品牌"
            clearLabel="清空车型搜索"
            placeholder="家长搜索品牌或车型"
            value={query}
            change={(value) => updateCatalogue({query: value})}
          />
          <CatalogueSelect
            label="品牌"
            name="按汽车品牌筛选"
            value={brand}
            onChange={(value) => updateCatalogue({brand: value})}
            options={[
              {value: 'all', label: '全部品牌'},
              ...brands.map((b) => ({
                value: b,
                label: b === 'Mercedes-AMG' ? '奔驰性能车' : available.find((c) => c.brand === b)?.zhBrand || b,
                keywords: b,
              })),
            ]}
          />
          <CatalogueSelect
            label="品牌发源地"
            name="按品牌发源地筛选"
            value={origin}
            onChange={(value) => updateCatalogue({origin: value})}
            options={[
              {value: 'all', label: '世界各地'},
              ...countries.map((country) => ({value: country, label: country})),
            ]}
          />
        </div>
        <div className="colour-hunt" role="group" aria-label="按颜色找车">
          {swatches.filter(([name]) => offeredColors.has(name)).map(([name,hex]) => <button key={name} type="button" aria-label={name}
            aria-pressed={color === name} title={name} onClick={() => {
              const next = color === name ? '' : name;
              updateCatalogue({color: next});
              audio.label(next ? next + '的小车' : '所有颜色');
            }}>
            <span style={{background:hex}}>{color === name && <Check strokeWidth={4}/>}</span>
          </button>)}
        </div>
        <div className="family-track">
          {['掀背', '皮卡', 'SUV', '电动', '敞篷', '跑车'].map((model) => (
            <button
              type="button"
              key={model}
              aria-pressed={shape === model}
              onClick={() => updateCatalogue({shape: shape === model ? '' : model})}
            >
              {model === "SUV" ? "越野" : model}
            </button>
          ))}
        </div>
        <div className="garage-results" role="status">
          <span>{color && color + ' · '}{filtered.length + ' 款可选车型'}</span>
          {(newOnly || brand !== 'all' || origin !== 'all' || query.trim() || shape || color) && (
            <button type="button" onClick={clearFilters}>
              清除筛选
            </button>
          )}
        </div>
        <div className="garage-paged" key={JSON.stringify([query, origin, brand, shape, color, newOnly])} aria-label="选择小车">
          {filtered.map((c, index) => (
            <div className="fleet-item" key={c.id}>
              <button
                className={`car-gallery-card ${c.id === id ? 'selected' : ''}`}
                aria-label={`选择 ${c.name}，有独立立体模型`}
                aria-pressed={c.id === id}
                onClick={(e) => {
                  if (c.id !== id) choose(c.id);
                  else if (e.detail > 0) closePicker();
                }}
              >
                <ModelBay id={c.id} priority={index < 6} />
                <span className="garage-car-name">{childCarName(c)}</span>
                {favorites.includes(c.id) && <Heart aria-hidden="true" />}
              </button>
              <button className="fleet-listen" data-short="听车名" aria-label={'听车名 ' + c.name}
                onClick={() => void audio.playRequested(vehicleClip(c.audio, useNarrator))}>
                {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
            </div>
          ))}
        </div>
        {!filtered.length && <p className="garage-empty">没有找到这辆车，可以换个名字，或清除筛选再看看。</p>}
        <nav className="trip-choices" aria-label="带着这辆车去玩">
          <button
            aria-label="换回黄色皮卡"
            type="button"
            onClick={() => {
              if (id === originalToy) closePicker();
              else choose(originalToy);
            }}
          >
            <Truck />
            小镇皮卡
          </button>
          <a href={href('H03', id)} aria-label="泡泡洗车房">
            <Droplets />
            洗车
          </a>
          <a href={href('M01', id)} aria-label="小车换个家">
            <SquareParking />
            停车
          </a>
          <a href={href('T04', id)} aria-label="大轮小怪车">
            <Cog />
            换轮
          </a>
          <a href={href('H02', id)} aria-label="伙伴修路车">
            <Construction />
            搭桥
          </a>
          <a href={href('atlas', id)} aria-label="小镇地图">
            <MapIcon />
            地图
          </a>
        </nav>
      </section>
    </div>
  );
}
export function Garage({
  favorites: storedFavorites,
  loaded = true,
  favoritesUnavailable = false,
  reloadFavorites,
}: {
  favorites: string[];
  loaded?: boolean;
  favoritesUnavailable?: boolean;
  reloadFavorites?: () => void;
}) {
  const favorites = selectableCarIds(storedFavorites);
  const [creations, setCreations] = useState<Creation[] | 'loading' | 'error'>('loading');
  const [creationAttempt, retryCreations] = useState(0);
  const [exports, setExports] = useState<Record<string, 'busy' | 'error' | 'ready'>>({});
  const exportLocks = useRef(new Set<string>());
  useEffect(() => {
    let active = true;
    void safely<Creation[] | 'error'>(
      () => db.creations.orderBy('createdAt').reverse().toArray(),
      'error',
      'creations:read',
    ).then((result) => {
      if (active) setCreations(result);
    });
    return () => {
      active = false;
    };
  }, [creationAttempt]);
  const downloadCreation = async (creation: Creation) => {
    if (exportLocks.current.has(creation.id)) return;
    exportLocks.current.add(creation.id);
    setExports((current) => ({...current, [creation.id]: 'busy'}));
    try {
      const {exportArtwork} = await import('../services/artwork');
      await exportArtwork(creation);
      setExports((current) => ({...current, [creation.id]: 'ready'}));
    } catch {
      setExports((current) => ({...current, [creation.id]: 'error'}));
    } finally {
      exportLocks.current.delete(creation.id);
    }
  };
  return (
    <div className="picture-garage boat-house">
      <h1 className="port-title">我的车库</h1>
      <section aria-label="我的爱车">
        <div className="cabinet-beam">
          <Heart />
          <h2>我的爱车</h2>
          <a className="wheel-key" aria-label="继续选车" href="#/cars">
            <ArrowRight />
          </a>
        </div>
        {!loaded && (
          <p className="town-empty-copy" role="status">
            正在打开收藏…
          </p>
        )}
        {loaded && favoritesUnavailable && (
          <div className="garage-read-error">
            <p role="status">{favorites.length ? '收藏暂时没能刷新。' : '收藏暂时没能打开。'}</p>
            {reloadFavorites && (
              <button className="vehicle-text-control" onClick={reloadFavorites}>
                重试打开收藏
              </button>
            )}
          </div>
        )}
        {loaded && !favoritesUnavailable && !favorites.length && (
          <p className="town-empty-copy">点亮小车的爱心，把它停在这里。</p>
        )}
        {(favorites.length > 0 || (loaded && !favoritesUnavailable)) && (
          <div className="favorite-grid">
            {(favorites.length ? favorites : content.cars.slice(0, 3).map((c) => c.id)).map((id) => (
              <a
                className={favorites.length ? 'garage-car' : 'garage-invitation'}
                key={id}
                href={`#/cars/${id}`}
                aria-label={`看看 ${getCar(id)?.name}`}
              >
                <ModelBay id={id} />
                <span className="boat-name">{getCar(id) && childCarName(getCar(id)!)}</span>
                {!favorites.length && <Heart aria-hidden="true" />}
              </a>
            ))}
          </div>
        )}
      </section>
      <section className="garage-art" aria-label="我的作品">
        <div className="cabinet-beam">
          <Camera />
          <h2>我的作品</h2>
          <a className="wheel-key" aria-label="去画室" href={href('A01')}>
            <Palette />
          </a>
        </div>
        {creations === 'loading' ? (
          <p className="town-empty-copy" role="status">
            正在打开作品…
          </p>
        ) : creations === 'error' ? (
          <div className="garage-read-error">
            <p role="status">作品暂时没能打开。</p>
            <button
              className="vehicle-text-control"
              onClick={() => {
                setCreations('loading');
                retryCreations((n) => n + 1);
              }}
            >
              重试打开作品
            </button>
          </div>
        ) : creations.length ? (
          <div className="creation-grid">
            {creations.map((c) => (
              <div className="creation-card" key={c.id} aria-busy={exports[c.id] === 'busy'}>
                <ArtworkView creation={c} />
                <button
                  className="wheel-key"
                  aria-label={
                    exports[c.id] === 'busy'
                      ? '正在准备图片'
                      : exports[c.id] === 'error'
                        ? '重试下载图片'
                        : '下载图片'
                  }
                  disabled={exports[c.id] === 'busy'}
                  onClick={() => void downloadCreation(c)}
                >
                  {exports[c.id] === 'error' ? <RotateCcw /> : <Download />}
                </button>
                {exports[c.id] && (
                  <p className="artwork-export-status" role="status">
                    {exports[c.id] === 'busy'
                      ? '正在准备图片…'
                      : exports[c.id] === 'error'
                        ? '图片暂时无法导出，作品仍保存在车库。请点重试按钮再试一次。'
                        : '图片已准备好下载，作品仍保存在车库。'}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="art-invitations">
            <a href={href('A01')}>
              <Palette />
              印一张海报
            </a>
            <a href={href('A02')}>
              <Paintbrush />
              画彩色轮印
            </a>
            <a href="#/cars">
              <Camera />
              给车拍照
            </a>
          </div>
        )}
      </section>
    </div>
  );
}
