import {previewModel} from '../../three/showroom-request';
import {useEffect, useState} from 'react';
import {useTouchButton} from '../../hooks/useTouchButton';
import {Settings, Volume2, VolumeX} from 'lucide-react';
import {Insignia, Token} from './Insignia';
import {overlook, quay} from './coast';
import {friend} from './friends';
import {prepareOverview} from './atlas';
import {max, min, cos, preloadMap} from './kit';
import {bump, player} from './motor';
import {href, loadValue, saveValue} from './trip';
import type {World} from './world';
import './harbour.css';

export async function welcome(w: World) {
  const {k} = w;
  const car = await player(w, 1.086);
  overlook(w);
  quay(w);
  w.aperture = 0.574;
  w.scene.environmentIntensity = 0.625;
  k.sun.position.set(-6.836, 9, 5.955);
  k.sun.intensity = 2.51;
  k.sun.color.set(0xfff0d9);
  k.fill.color.set(0xfff5eb);
  k.fill.intensity = 1.436;
  k.fill.position.set(3.627, 5.458, -6.34);
  k.ambient.groundColor.set(0xffdebf);
  car.place(0, 0, -0.611, 0.001);
  const rider = friend(k, car.body, 'bear', 'driver');
  rider.root.scale.setScalar(0.854);
  rider.root.position.set(-1.661, 1.032, 0.427);
  rider.root.rotation.y = 0.672;
  // No steering controls or journey timer here. Touching the model only flashes the lamps.
  let wave = 0;
  w.bind({
    id: 'greeting',
    label: '和小车打招呼',
    object: car.group,
    local: [0, 1, 0],
    tap() {
      wave = w.time + 1.5;
      car.light(true);
      bump(w, car, 0.036);
      w.cb.ring('spring');
      w.later(0.36, () => {
        car.light(false);
        w.invalidate();
      });
    },
  });
  w.update((t) => {
    rider?.animate(t, t < wave, false, w.quiet);
    if (rider && !w.quiet) rider.head.rotation.y = 0.16 * cos(t * 0.83);
  });
  w.cameraPose = () => {
    const d = max(14.6, 10.1 / w.aspect);
    return [d, 0, w.portrait ? 0.166 : 0.128, 0, min(2.8, car.roof * 0.455 + 0.066 * d), 0];
  };
  w.data.mode = 'parked';
}

export function WelcomeControls({
  model,
  sound,
  menu,
  toggle,
}: {
  model: string;
  sound: boolean;
  menu: () => void;
  toggle: () => void;
}) {
  // This component mounts after the lakeside frame is visible. Prepare only
  // the two modules and miniature map without opening a second GL context.
  useEffect(() => {
    const network = (navigator as Navigator & {connection?: {saveData?: boolean; effectiveType?: string}})
      .connection;
    if (network?.saveData || network?.effectiveType?.includes('2g')) return;
    let stop: (() => void) | undefined;
    const prepare = () => {
      if (document.hidden) return;
      if (typeof requestIdleCallback === 'function') stop = prepareOverview();
      else void preloadMap();
      void Promise.allSettled([import('../../pages/Browse'), import('../../three/VehicleStage')]);
    };
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(prepare);
      return () => { cancelIdleCallback(id); stop?.(); };
    }
    const id = setTimeout(prepare, 650);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    // The toy pickup is already in the welcome scene's byte cache.
    if (model === 'pickup') return;
    let cancel: (() => void) | undefined;
    const timer = setTimeout(() => { cancel = previewModel(model); }, 950);
    return () => {
      clearTimeout(timer);
      if (!location.hash.startsWith('#/explore/motors')) cancel?.();
    };
  }, [model]);
  const open = (destination: 'motors' | 'fork' | 'atlas') => {
    window.location.hash = href(destination, model);
  };
  const motors = useTouchButton(() => open('motors'));
  const start = useTouchButton(() => open('fork'));
  const map = useTouchButton(() => open('atlas'));
  const settings = useTouchButton(menu);
  const [guide, setGuide] = useState(() => !sound && !loadValue('sound-intro', false));
  useEffect(() => {
    if (sound) {
      setGuide(false);
      saveValue('sound-intro', true);
    }
  }, [sound]);
  const volume = useTouchButton(() => {
    saveValue('sound-intro', true);
    setGuide(false);
    toggle();
  });
  return (
    <div className="harbour-menu">
      <Insignia />
      <section className="home-board" aria-labelledby="home-heading">
        <header>
          <h1 id="home-heading">主菜单</h1>
          <button type="button" className="harbour-end" data-invite={guide && !sound} aria-label={sound ? '关闭声音' : '开启声音'}
            aria-pressed={sound} {...volume}>
            {guide && !sound ? <><Volume2 />点我开声音</> : <>{sound ? <Volume2 /> : <VolumeX />}声音{sound ? '开' : '关'}</>}
          </button>
        </header>
        <nav className="departure" aria-label="汽车小镇">
          <button type="button" className="depart" {...start} aria-label="出发去小镇">
            <Token kind="go" /><span>出发去小镇</span><small>玩游戏</small>
          </button>
          <button type="button" className="home-cars" {...motors} aria-label="挑一辆车">
            <Token kind="cars" /><span>亲子看车</span>
          </button>
          <button type="button" className="home-map" {...map} aria-label="小镇地图">
            <Token kind="map" /><span>地图选关</span>
          </button>
          <a href="#/stories" className="harbour-books" aria-label="故事绘本和故事接龙">
            <Token kind="book" /><span>讲故事</span>
          </a>
          <button type="button" className="home-settings" {...settings}>
            <Settings aria-hidden="true" /><span>声音与设置</span>
          </button>
        </nav>
      </section>
    </div>
  );
}
