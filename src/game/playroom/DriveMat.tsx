import {memo, useEffect, useId, useRef, useState} from 'react';
import {Bubble, Spark, Tree} from './PaperArt';
import {Diorama} from '../../components/Diorama';
import {GroundCar, Hint, Toy, at} from './Stage';
import {boundMat, matStops, rollMat, startMat, type MatState, type MatStop} from './drive-mat';
import {toyHref, type Point} from './shelf';
import {useToyGlide} from './useToyMotion';
import {useToySound} from './useToySound';
import './drive-mat.css';
import {matFrame} from './mat-projection';
import {useStreetLayer} from './StreetLayer';

import {matRoadPath as road, planMatTrip, travelMat} from './mat-road';
const stopNames: Record<MatStop, string> = {mud: '开进泥坑', wash: '开去冲水', mill: '开去转风车'};
const reply: Record<MatStop, string> = {
  mud: '噗嗤！车轮沾上泥了。',
  wash: '哗啦啦，车轮洗干净了！',
  mill: '呼——风车跟着小车转！',
};
function Washhouse() {
  return (
    <g>
      <ellipse cy="9" rx="66" ry="14" fill="#799986" opacity=".28" />
      <rect x="-55" y="-65" width="110" height="71" rx="11" fill="#f7dfaf" />
      <path d="M-39 4v-29q0-23 38-23t39 23V4z" fill="#6ba1a1" />
      <path d="M-63-56l12-29h103l12 29z" fill="#539795" />
      <path d="M-62-55H63" stroke="#376c71" strokeWidth="7" strokeLinecap="round" />
      {[-41, -14, 13, 40].map((x) => (
        <path key={x} d={`M${x} -84l-8 27`} stroke="#9dd3ba" strokeWidth="8" />
      ))}
      <rect x="-22" y="-99" width="44" height="29" rx="11" fill="#fff4ce" stroke="#6d9183" strokeWidth="3" />
      <path d="M0-95q-14 17-4 19 16 3 4-19" fill="#549eaf" />
      <Bubble x={-47} y={-4} r={9} />
      <Bubble x={-55} y={-19} r={6} />
    </g>
  );
}
function Mill({angle}: {angle: number}) {
  return (
    <g>
      <ellipse cy="6" rx="58" ry="11" fill="#889b74" opacity=".28" />
      <path d="m-29 3 7-78h42l14 78z" fill="#f5d99f" />
      <path d="M-32-74l33-36 30 36z" fill="#b56c4c" />
      <path d="M-7 2v-17q7-11 14 0V2z" fill="#9e805b" />
      <g transform={`translate(0 -77) rotate(${angle})`}>
        {[0, 90, 180, 270].map((n) => (
          <g key={n} transform={`rotate(${n})`}>
            <path d="M0 0v-56" stroke="#7b684f" strokeWidth="5" strokeLinecap="round" />
            <path d="M3-52h17L15-21H3z" fill="#fff1c6" stroke="#b99a66" strokeWidth="2.5" />
            <path d="M4-44h14m-15 10h12" stroke="#cfaf7d" strokeWidth="2" />
          </g>
        ))}
        <circle r="8" fill="#d58953" stroke="#876f48" strokeWidth="3" />
      </g>
    </g>
  );
}
const Meadow = memo(function Meadow() {
  const id = useId();
  return (
    <g aria-hidden="true">
      <defs>
        <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".8" fill="#3d694e" opacity=".11" />
        </pattern>
      </defs>
      <rect width="600" height="423" fill="#b8dcd1" />
      <circle cx="383" cy="44" r="22" fill="#ffebaf" />
      {[22, 210, 508].map((x, i) => (
        <path
          key={x}
          transform={`translate(${x} ${34 + (i % 2) * 16})`}
          d="M0 6Q2-4 14-3q9-18 22-6 11-7 22 7 11 0 12 8z"
          fill="#fff3d9"
        />
      ))}
      <path d="M0 100q69-79 158-32t128 5q75-61 165-12t149-9v97H0z" fill="#91baa0" />
      <path d="M0 108q85-40 189-12t174-2q99-25 237-10v339H0z" fill="#c4d59e" />
      {[
        [26, 130, 0.5],
        [221, 116, 0.34],
        [283, 109, 0.25],
        [565, 128, 0.51],
        [590, 138, 0.35],
      ].map(([x, y, s]) => (
        <Tree key={x} x={x} y={y} s={s} />
      ))}
      <path d="M-14 298q91-45 152-16t150-36q97-67 194-38t144-3v218H0z" fill="#b4c995" />
      <path d={road} fill="none" stroke="#94a384" strokeWidth="67" />
      <path d={road} fill="none" stroke="#e9d8b4" strokeWidth="63" />
      <path d={road} fill="none" stroke="#fff0ce" strokeWidth="4" strokeDasharray="15 14" strokeLinecap="round" />
      {Array.from({length: 30}, (_, i) => {
        const x = 13 + ((i * 89) % 580),
          y = 364 + ((i * 43) % 53);
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="m-4 0 3 5 3-8" fill="none" stroke="#7e9d76" strokeWidth="2.5" />
            {i % 5 === 0 && <circle cy="-4" r="4" fill="#f6d48b" />}
          </g>
        );
      })}
      <rect width="600" height="423" fill={`url(#${id})`} />
    </g>
  );
});

export function DriveMat({sound, carId}: {sound: boolean; carId: string}) {
  const [mat, setMat] = useState(startMat),
    ref = useRef(mat),
    origin = useRef(mat.p),
    intercepted = useRef(false);
  const {host, stage, toggle} = useStreetLayer(carId, mat);
  // If the first model resolves during a drag, finish that gesture in the
  // same projection it started in. The 3D layer still follows the live state.
  const [holdPaper, hold] = useState(false);
  const [touched, setTouched] = useState(false),
    [honk, horn] = useState(0);
  const [target, aim] = useState<Point>();
  const [line, say] = useState('推推小车，或者点想去的地方。');
  const motion = useToyGlide(),
    tone = useToySound(sound);
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) aim(undefined);
    };
    document.addEventListener('visibilitychange', hidden);
    return () => document.removeEventListener('visibilitychange', hidden);
  }, []);
  function commit(s: MatState) {
    const prev = ref.current;
    ref.current = s;
    setMat(s);
    if (s.serial !== prev.serial && s.effect) {
      tone(s.effect === 'mill' ? 'bell' : 'splash');
      say(reply[s.effect]);
    }
  }
  function move(p: Point) {
    commit(rollMat(ref.current, p));
  }
  function grab() {
    intercepted.current = !!target;
    motion.stop();
    aim(undefined);
    origin.current = ref.current.p;
    setTouched(true);
  }
  function drive(p: Point, byRoad = false) {
    motion.stop();
    setTouched(true);
    const b = boundMat(p),
      trip = planMatTrip(ref.current.p, b, byRoad);
    aim(b);
    let last = 0;
    motion.run(
      200 + trip.total * 1.5,
      (t) => {
        commit(travelMat(ref.current, trip, last, t));
        last = t;
      },
      () => aim(undefined),
    );
  }
  function visit(k: MatStop) {
    if (ref.current.zone === k) {
      const s = {
        ...ref.current,
        serial: ref.current.serial + 1,
        effect: k,
        blades: (ref.current.blades + (k === 'mill' ? 60 : 0)) % 360,
      };
      ref.current = s;
      setMat(s);
      tone(k === 'mill' ? 'bell' : 'splash');
      say(reply[k]);
    }
    drive(matStops[k], true);
  }
  const moveHeld = (_p: Point, d: Point) => {
    intercepted.current = false;
    move({x: origin.current.x + d.x, y: origin.current.y + d.y});
  };
  const spatial = stage === 'ready' && !holdPaper;
  const car = (
    <g className="paper-piece" transform={`rotate(${mat.face * mat.tilt}) scale(${mat.face} 1)`}>
      <GroundCar p={{x: 0, y: -15}} carId={carId} w={183} />
      {mat.muddy &&
        [
          [-43, 0, 7],
          [-27, -6, 4],
          [13, -4, 5],
          [41, 0, 7],
        ].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.66} fill="#966b46" />)}
    </g>
  );
  return (
    <section className="mat-home" aria-labelledby="mat-title">
      <div className="mat-board" data-scene={holdPaper && stage === 'ready' ? 'loading' : stage}>
        <header className="mat-heading">
          <span className="mat-tag">兜风玩具毯</span>
          <h1 id="mat-title">今天，开去哪儿？</h1>
        </header>
        <div className="mat-world">
          <div className="mat-street" ref={host} aria-hidden="true" />
          <svg
            className="mat-field"
            onPointerDownCapture={(e) => {
              if (e.isPrimary && stage === 'loading') hold(true);
            }}
            onPointerUpCapture={() => hold(false)}
            onPointerCancelCapture={() => hold(false)}
            onLostPointerCaptureCapture={() => hold(false)}
            viewBox={
              spatial ? `${matFrame.left} ${matFrame.top} ${matFrame.width} ${matFrame.height}` : '0 0 600 423'
            }
            role="group"
            aria-label="自由兜风玩具毯"
            data-muddy={mat.muddy}
            data-zone={mat.zone ?? 'road'}
          >
            {!spatial && <Meadow />}
            <Toy
              p={spatial ? {x: 300, y: matFrame.top + matFrame.height / 2} : {x: 300, y: 211.5}}
              w={spatial ? matFrame.width : 600}
              h={spatial ? matFrame.height : 423}
              label="点草地让小车开过去"
              onTap={(p) => drive(p ?? {x: 305, y: 196})}
            >
              <rect x="-300" y="-211.5" width="600" height="423" fill="transparent" />
            </Toy>
            {!spatial &&
              mat.prints.map((q, i) => (
                <g
                  key={i}
                  transform={`${at(q)} rotate(${q.angle})`}
                  fill="#976e4e"
                  opacity={0.32 + (0.48 * i) / mat.prints.length}
                  pointerEvents="none"
                >
                  <rect x="-4" y="-10" width="9" height="5" rx="2" />
                  <rect x="-4" y="7" width="9" height="5" rx="2" />
                </g>
              ))}
            <Toy
              p={spatial ? {x: 124, y: 119} : matStops.wash}
              w={spatial ? 184 : 131}
              h={spatial ? 139 : 114}
              label={stopNames.wash}
              onTap={() => visit('wash')}
            >
              {!spatial && <Washhouse />}
            </Toy>
            <Toy
              p={spatial ? {x: 465, y: 132} : matStops.mill}
              w={spatial ? 158 : 139}
              h={spatial ? 165 : 143}
              label={stopNames.mill}
              onTap={() => visit('mill')}
            >
              {!spatial && <Mill angle={mat.blades} />}
            </Toy>
            <Toy p={matStops.mud} w={150} h={spatial ? 112 : 94} label={stopNames.mud} onTap={() => visit('mud')}>
              {!spatial && (
                <g>
                  <path
                    d="M-69 0q-7-23 36-22 24-17 53-5 48-4 52 16 17 18-29 19-39 18-79 7-29 3-33-15z"
                    fill="#a68260"
                  />
                  <path
                    d="M-48-4q15-7 29-4m29 14q18 0 29-6"
                    fill="none"
                    stroke="#d3b188"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </g>
              )}
            </Toy>
            {mat.effect && (
              <g pointerEvents="none" transform={at(matStops[mat.effect])} key={mat.serial}>
                {mat.effect === 'wash' ? (
                  <g className="mat-rain">
                    {[-32, -17, 0, 17, 32].map((x) => (
                      <path
                        key={x}
                        d={`M${x} -43l${x * 0.32} 66`}
                        stroke="#ddfffc"
                        strokeWidth="6"
                        strokeDasharray="11 6"
                      />
                    ))}
                  </g>
                ) : (
                  <g className="mat-splash">
                    {mat.effect === 'mud' ? (
                      [-1, 1].map((i) => (
                        <g key={i} fill="#ad8159">
                          <ellipse cx={i * 64} cy="-16" rx="8" ry="5" />
                          <circle cx={i * 75} cy="-32" r="5" />
                          <circle cx={i * 47} cy="-47" r="4" />
                        </g>
                      ))
                    ) : (
                      <>
                        <Spark x={-34} y={-78} />
                        <Spark x={39} y={-54} />
                      </>
                    )}
                  </g>
                )}
              </g>
            )}
            {target && (
              <ellipse
                cx={target.x}
                cy={target.y}
                rx="22"
                ry="10"
                fill="none"
                stroke="#fff9d8"
                strokeWidth="4"
                strokeDasharray="8 6"
                pointerEvents="none"
              />
            )}
            <Toy
              className="mat-car"
              p={mat.p}
              label="推小车自由兜风"
              w={186}
              h={108}
              onGrab={grab}
              onMove={moveHeld}
              onDrop={moveHeld}
              onCancel={() => {
                intercepted.current = false;
                aim(undefined);
              }}
              onTap={() => {
                setTouched(true);
                horn((n) => n + 1);
                tone('roll');
                if (intercepted.current || target) {
                  intercepted.current = false;
                  motion.stop();
                  aim(undefined);
                  say('小车停下啦。');
                  return;
                }
                visit(mat.zone === 'mud' ? 'wash' : mat.zone === 'wash' ? 'mill' : 'mud');
              }}
            >
              {car}
              {!touched && <Hint x={spatial ? 72 : 42} y={spatial ? 35 : 17} drag />}
              {honk > 0 && (
                <g
                  className="mat-honk"
                  key={honk}
                  fill="none"
                  stroke="#d28f36"
                  strokeWidth="4"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="m-66-27-12-6m9 18-14 1m151-14 12-8m-10 20 15-1" />
                </g>
              )}
            </Toy>
          </svg>
        </div>
        <div className="mat-footer">
          <p className="mat-voice" role="status">
            <span aria-hidden="true">●</span>
            {line}
          </p>
          <button type="button" className="mat-toggle" onClick={toggle}>
            {stage === 'failed' ? '重试立体' : stage === 'paper' ? '看立体' : '看平面'}
          </button>
        </div>
      </div>
      <aside className="mat-next">
        <h2>还想去哪儿？</h2>
        {(
          [
            ['creek', 'creek', '去搭桥'],
            ['M01', 'parking', '去停车'],
          ] as const
        ).map(([id, station, title]) => (
          <a
            key={id}
            href={toyHref(id, carId)}
            aria-label={id === 'creek' ? '出发去溪谷彩虹桥' : '开车去小车换个家'}
          >
            <span className="mat-next-art">
              <Diorama id={station} />
            </span>
            <strong>{title}</strong>
            <i aria-hidden="true">›</i>
          </a>
        ))}
      </aside>
    </section>
  );
}
