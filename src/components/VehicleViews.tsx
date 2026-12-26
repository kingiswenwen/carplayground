import {lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import {
  Camera,
  Aperture,
  Images,
  CarFront,
  ChevronsLeft,
  ChevronsRight,
  Paintbrush,
  Layers,
  Plus,
  Minus,
  RotateCcw,
  Droplets,
  LoaderCircle,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {db, safely} from '../services/storage';
import {newSessionId} from '../domain/session-id';
import {getCar} from '../domain/content';
import {vehicleModel} from '../domain/vehicle-models';
import {factoryPaint, savePaint, href, originalToy} from '../game/valley/trip';
import {Token} from '../game/valley/Insignia';
import {MotorPrint} from './MotorPrint';
import {VehiclePaintControls} from './VehiclePaintControls';
import type {ShowroomPaint} from '../domain/showroom-paint';
import {
  MIN_VEHICLE_ZOOM,
  MAX_VEHICLE_ZOOM,
  VEHICLE_ZOOM_STEP,
  type VehicleViewActions,
} from '../domain/vehicle-view';

const Model = lazy(() => import('../three/VehicleStage').then((module) => ({default: module.VehicleStage})));

interface Viewer {
  carId: string;
  children: ReactNode;
  order: string[];
  choose: (id: string) => void;
  openPicker: () => void;
}

function StepButton({by, step}: {by: -1 | 1; step: (offset: number) => void}) {
  const touch = useRef<{id: number; x: number; y: number} | null>(null);
  const consumed = useRef(false);
  return (
    <button
      type="button"
      className={'wheel-key ' + (by > 0 ? 'tour-next' : 'tour-prev')}
      aria-label={by > 0 ? '下一辆车' : '上一辆车'}
      onPointerDown={(event) => {
        if (!event.isPrimary) return;
        consumed.current = false;
        touch.current =
          event.button === 0 && event.pointerType === 'touch'
            ? {id: event.pointerId, x: event.clientX, y: event.clientY}
            : null;
      }}
      onPointerCancel={() => {
        touch.current = null;
      }}
      onPointerUp={(event) => {
        const start = touch.current;
        if (!start || start.id !== event.pointerId) return;
        touch.current = null;
        consumed.current = true;
        const {left, top, right, bottom} = event.currentTarget.getBoundingClientRect();
        const {clientX: x, clientY: y} = event;
        if (x < left || x > right || y < top || y > bottom || Math.hypot(x - start.x, y - start.y) > 16)
          return;
        // iPad can omit the synthesized click when the 3D view is busy.
        // Commit on release and consume the corresponding compatibility click.
        step(by);
      }}
      onClick={(event) => {
        const handled = consumed.current;
        consumed.current = false;
        if (!handled || event.detail === 0) step(by);
      }}
    >
      {by > 0 ? <ChevronsRight /> : <ChevronsLeft />}
    </button>
  );
}

// Drag the actual mesh to turn it. Swiping this separate conveyor advances the fleet.
function Conveyor({carId, order, choose}: {carId: string; order: string[]; choose: Viewer['choose']}) {
  const grab = useRef<{id: number; x: number; y: number; slid: boolean}>(undefined);
  const belt = useRef<HTMLDivElement>(null);
  const index = Math.max(0, order.indexOf(carId));
  const at = (offset: number) => order[(index + (offset % order.length) + order.length) % order.length];
  return (
    <div
      ref={belt}
      className="showcase-belt"
      role="group"
      aria-label="滑动选车"
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        grab.current = {id: e.pointerId, x: e.clientX, y: e.clientY, slid: false};
      }}
      onPointerMove={(e) => {
        const g = grab.current;
        if (!g || g.id !== e.pointerId) return;
        const dx = e.clientX - g.x;
        if (!g.slid && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(e.clientY - g.y)) {
          e.currentTarget.setPointerCapture(g.id);
          g.slid = true;
        }
        if (g.slid) e.currentTarget.style.setProperty('--pull', Math.max(-126, Math.min(dx, 126)) + 'px');
      }}
      onPointerCancel={(e) => {
        grab.current = undefined;
        e.currentTarget.style.removeProperty('--pull');
      }}
      onPointerUp={(e) => {
        const g = grab.current;
        if (!g || g.id !== e.pointerId) return;
        const dx = g.x - e.clientX;
        e.currentTarget.style.removeProperty('--pull');
        if (g.slid && Math.abs(dx) > 28)
          choose(at(Math.sign(dx) * Math.min(4, Math.ceil(Math.abs(dx) / 110))));
        grab.current = undefined;
      }}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        choose(at(e.key === 'ArrowLeft' ? -1 : 1));
      }}
    >
      {[-2, -1, 0, 1, 2].map((n) => {
        const id = at(n),
          car = getCar(id);
        return (
          <button
            key={n}
            type="button"
            className="roller"
            data-step={n}
            aria-pressed={n === 0}
            aria-label={n === 0 ? '正在看' + (car?.name ?? '小镇皮卡') : '换成' + (car?.name ?? '小镇皮卡')}
            onClick={() => choose(id)}
          >
            <MotorPrint id={id} key={id} />
          </button>
        );
      })}
    </div>
  );
}

export function VehicleViews({carId, children, choose, order, openPicker}: Viewer) {
  const car = getCar(carId);
  const spec = vehicleModel(carId);
  const [readyCar, setReadyCar] = useState('');
  const [failedCar, setFailedCar] = useState('');
  const [paint, setPaint] = useState<ShowroomPaint | null>(() => factoryPaint(carId));
  const [palette, openPalette] = useState(false),
    [fine, adjust] = useState(false);
  const view = useRef<VehicleViewActions>(null);
  const ready = readyCar === carId;
  const [surprise, toss] = useState(0);
  const [booth, setBooth] = useState(false);
  const [shot, saveShot] = useState<'idle' | 'busy' | 'saved' | 'error'>('idle');
  const revision = useRef(0);
  useLayoutEffect(() => {
    revision.current++;
    saveShot('idle');
    view.current?.photoMode(booth);
  }, [booth, ready, paint, carId]);
  const snap = async () => {
    if (shot === 'busy') return;
    const rev = revision.current;
    saveShot('busy');
    const saved = await safely(
      async () => {
        const proof = view.current?.capture();
        if (!proof) return false;
        await db.creations.put({
          id: newSessionId(),
          kind: 'poster',
          carId: car?.id ?? 'CAR01',
          truck: carId === originalToy || undefined,
          background: '#e3f5fa',
          caption: car?.name ?? '小镇皮卡',
          marks: [],
          version: 1,
          createdAt: new Date().toISOString(),
          proof,
        });
        return true;
      },
      false,
      'studio:photo',
    );
    if (revision.current === rev) saveShot(saved ? 'saved' : 'error');
  };
  const [attempt, setAttempt] = useState(0);
  const [zoom, setZoom] = useState(100);
  const failed = (!spec && carId !== originalToy) || failedCar === carId;
  const original = spec && /^#[0-9a-f]{6}$/i.test(spec.color) ? spec.color : '#ffb119';
  const index = order.indexOf(carId);
  const step = (by: number) => choose(order[(index + by + order.length) % order.length]);
  const bag = useRef<string[]>([]);
  const surpriseMe = () => {
    if (bag.current.length < 1 || bag.current.some((x) => !order.includes(x))) {
      const next = order.filter((x) => x !== carId && x !== originalToy);
      for (let j = next.length - 1; j > 0; j--) {
        const i = Math.floor(Math.random() * (j + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      bag.current = next;
    }
    if (bag.current.at(-1) === carId && bag.current.length > 1) bag.current.reverse();
    const pick = bag.current.pop();
    if (pick) {
      toss((x) => x + 1);
      choose(pick);
    }
  };
  useLayoutEffect(() => {
    setReadyCar('');
    setFailedCar('');
    setPaint(factoryPaint(carId));
    setAttempt(0);
    setZoom(100);
  }, [carId]);
  const poster = <MotorPrint id={carId} key={carId} poster />;
  const openPaint = (next: boolean) => {
    adjust(false);
    openPalette(next);
  };
  return (
    <div
      className="vehicle-views"
      data-mode="model"
      data-car={carId}
      data-ready={ready}
      data-painting={palette}
      data-adjustment={fine}
      data-booth={booth}
    >
      <div className="vehicle-frame">
        {failed ? (
          poster
        ) : (
          <Suspense
            fallback={
              <div className="vehicle-stage" data-ready="false">
                {poster}
                <span className="stage-loading" aria-hidden="true">
                  <LoaderCircle />
                </span>
              </div>
            }
          >
            <Model
              key={attempt}
              carId={carId}
              paint={paint}
              actionsRef={view}
              onZoom={setZoom}
              onUnavailable={() => {
                setFailedCar(carId);
                setReadyCar('');
              }}
              onReady={() => setReadyCar(carId)}
            />
          </Suspense>
        )}
      </div>
      {children}
      {failed ? (
        <div className="no-mesh" role="status">
          <span>立体模型暂时没打开{car ? '，先看看这辆车的图片。' : '。'}</span>
          <button
            type="button"
            className="wheel-key"
            aria-label="重试立体模型"
            onClick={() => {
              setFailedCar('');
              setReadyCar('');
              setZoom(100);
              setAttempt((value) => value + 1);
            }}
          >
            <RotateCcw />
          </button>
        </div>
      ) : !ready ? (
        <span className="sr-only" role="status">
          正在加载立体车…
        </span>
      ) : null}
      <StepButton by={-1} step={step} />
      <StepButton by={1} step={step} />
      {ready && (
        <div className="studio-lens" role="group" aria-label="车模视角">
          <div role="group" aria-label="车模缩放">
            <button
              type="button"
              aria-label="缩小车模"
              disabled={zoom <= MIN_VEHICLE_ZOOM}
              onClick={() => view.current?.adjustZoom(-VEHICLE_ZOOM_STEP)}
            >
              <Minus />
            </button>
            <button type="button" aria-label="默认视角" onClick={() => view.current?.resetView()}>
              <RotateCcw />
              <span className="sr-only" aria-label={`当前缩放 ${zoom}%`}>
                {zoom}%
              </span>
            </button>
            <button
              type="button"
              aria-label="放大车模"
              disabled={zoom >= MAX_VEHICLE_ZOOM}
              onClick={() => view.current?.adjustZoom(VEHICLE_ZOOM_STEP)}
            >
              <Plus />
            </button>
          </div>
          {!booth && (
            <a href={href('H03', carId)} aria-label="带它去洗车">
              <Droplets />
            </a>
          )}
          <button
            type="button"
            aria-pressed={booth}
            aria-label={booth ? '回到彩色展厅' : '进入摄影棚'}
            onClick={() => setBooth(!booth)}
          >
            {booth ? <X /> : <Camera />}
          </button>
          {booth && (
            <button
              className="print-shutter"
              type="button"
              disabled={shot === 'busy'}
              aria-label={shot === 'error' ? '重新拍照' : '拍下这辆车'}
              onClick={() => void snap()}
            >
              <Aperture />
            </button>
          )}
          {booth && shot === 'saved' && (
            <a href="#/garage" aria-label="查看刚保存的作品">
              <Images />
            </a>
          )}
          {shot === 'error' && (
            <span className="shot-error" role="alert">
              照片没能保存，请重试。
            </span>
          )}
        </div>
      )}
      <div className="control-rail">
        <button
          className="wheel-key showroom-picker-shortcut"
          type="button"
          onClick={openPicker}
          aria-controls="showroom-picker"
          aria-label="换辆车"
        >
          <Layers />
          <span>{order.length - 1}</span>
        </button>
        <button type="button" className="wheel-key surprise" aria-label="抽一辆惊喜车" onClick={surpriseMe}>
          <Token key={surprise} kind="dice" />
        </button>
        {!palette || failed ? (
          <Conveyor order={order} carId={carId} choose={choose} />
        ) : ready ? (
          <div className="paint-caddy" data-adjusting={fine}>
            <VehiclePaintControls
              key={carId}
              paint={paint}
              original={original}
              change={(value) => {
                setPaint(value);
                savePaint(carId, value);
              }}
            />
            <button
              type="button"
              className="mix-key"
              aria-label="精细调色"
              aria-expanded={fine}
              onClick={() => adjust(!fine)}
            >
              {fine ? <X /> : <SlidersHorizontal />}
            </button>
          </div>
        ) : (
          <div />
        )}
        <button
          type="button"
          className="wheel-key brush-key"
          disabled={!ready}
          aria-pressed={palette}
          aria-label={palette ? '回到选车带' : '打开车漆盒'}
          onClick={() => openPaint(!palette)}
        >
          {palette ? <CarFront /> : <Paintbrush />}
        </button>
        <a className="wheel-key road-key" href={href('fork', carId)} aria-label="开这辆车出发">
          <Token kind="go" />
        </a>
      </div>
    </div>
  );
}
