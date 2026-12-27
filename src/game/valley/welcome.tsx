import {useEffect} from 'react';
import {useTouchButton} from '../../hooks/useTouchButton';
import {Settings, Volume2, VolumeX} from 'lucide-react';
import {Insignia, Token} from './Insignia';
import {overlook, quay} from './coast';
import {friend} from './friends';
import {max, min, cos, preloadMap} from './kit';
import {bump, player} from './motor';
import {href, originalToy} from './trip';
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
  const original = w.trip.model === originalToy;
  car.place(0, 0, original ? -0.611 : -0.708, 0.001);
  const rider = original ? friend(k, car.body, 'bear', 'driver') : null;
  if (rider) {
    rider.root.scale.setScalar(0.854);
    rider.root.position.set(-1.661, 1.032, 0.427);
    rider.root.rotation.y = 0.672;
  }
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
    const d = max(9.654, 8.769 / w.aspect);
    return [d, 0, w.portrait ? 0.166 : 0.128, 0, min(1.49, car.roof * 0.455 + 0.007 * d), 0];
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
  // the two modules, without opening a second GL context or fetching any cars.
  useEffect(() => {
    const network = (navigator as Navigator & {connection?: {saveData?: boolean; effectiveType?: string}})
      .connection;
    if (network?.saveData || network?.effectiveType?.includes('2g')) return;
    const prepare = () => {
      if (document.hidden) return;
      void Promise.allSettled([preloadMap(), import('../../pages/Browse'), import('../../three/VehicleStage')]);
    };
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(prepare);
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(prepare, 650);
    return () => clearTimeout(id);
  }, []);
  const open = (destination: 'motors' | 'fork' | 'atlas') => {
    window.location.hash = href(destination, model);
  };
  const motors = useTouchButton(() => open('motors'));
  const start = useTouchButton(() => open('fork'));
  const map = useTouchButton(() => open('atlas'));
  return (
    <div className="harbour-menu">
      <Insignia />
      <button className="valley-disc harbour-start" aria-label="小镇菜单" onClick={menu}>
        <Settings />
      </button>
      <button
        className="valley-disc harbour-end"
        aria-label={sound ? '关闭声音' : '开启声音'}
        data-caption={sound ? '声音开' : '声音关 · 点此开启'}
        aria-pressed={sound}
        onClick={toggle}
      >
        {sound ? <Volume2 /> : <VolumeX />}
      </button>
      <a href="#/stories" aria-label="故事绘本和故事接龙" className="harbour-books">
        <Token kind="book" />
        <span>讲故事</span>
      </a>
      <nav className="departure" aria-label="汽车小镇">
        <button type="button" className="token-button" data-caption="选车" {...motors} aria-label="挑一辆车">
          <Token kind="cars" /><span className="entry-label">选车</span>
        </button>
        <button
          type="button"
          className="token-button depart" data-caption="出发"
          {...start}
          aria-label="出发去小镇"
        >
          <Token kind="go" /><span className="entry-label">出发</span>
        </button>
        <button type="button" className="token-button" data-caption="地图" {...map} aria-label="小镇地图">
          <Token kind="map" /><span className="entry-label">地图</span>
        </button>
      </nav>
    </div>
  );
}
