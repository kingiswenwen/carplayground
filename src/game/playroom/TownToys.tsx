import {useRef, useState} from 'react';
import {symbolImage} from '../../visual/play-symbols';
import type {Mark} from '../../services/storage';
import {Badge, Dash, GestureGuide, GroundCar, Target, Toy, at, type PlayProps} from './Stage';
import {Cabin, Face, Friend, Stamp, Van, Wheel} from './PaperArt';
import {distance, limit, nearestSlot, restoreNumber, paintColors, paintShapes, sampleTrip, snap, type Point} from './shelf';

import {choosePair, type Pick} from './pairing';
import {usePushRail} from './useToyMotion';

const colors = ['#de8055', '#41898b', '#ddb04e'];
function Token({i, size = 1}: {i: number; size?: number}) {
  return (
    <g transform={`scale(${size})`}>
      <Stamp index={i % 3} color={colors[i % 3]} />
    </g>
  );
}
export function Garage({id, gentle, cue, finish, progress, round, draft}: PlayProps) {
  const stencil = id === 'M02',
    long = id === 'M03' || id === 'D02';
  const total = stencil ? 3 : 2;
  const [parked, setParked] = useState<number[]>(() => [0, 1].filter(i =>
    Array.isArray(draft?.initial.parked) && draft.initial.parked.includes(i))),
    [held, hold] = useState<{i: number; p: Point}>(),
    [selected, select] = useState<Pick>(),
    [rest, setRest] = useState<Record<number, Point>>(() => {
      const saved = draft?.initial.rest;
      const points: Record<number, Point> = {};
      if (Array.isArray(saved)) saved.slice(0, 2).forEach((p, i) => {
        if (p && Number.isFinite(p.x) && Number.isFinite(p.y))
          points[i] = {x: limit(p.x, 72, 568), y: limit(p.y, 135, 355)};
      });
      return points;
    });
  const grip = useRef<Point>({x: 0, y: 0});
  const stall = (i: number) => ({x: total === 3 ? 119 + i * 201 : 154 + i * 329, y: 218});
  const home = (i: number) => stall((i + 1 + (draft ? 0 : round % total)) % total);
  const start = (i: number) => ({x: total === 3 ? 108 + i * 207 : 155 + i * 331, y: 326});
  const first = [...Array(total).keys()].find((i) => !parked.includes(i));
  function park(i: number) {
    if (parked.includes(i)) return;
    hold(undefined);
    select(undefined);
    setParked((b) => [...b, i]);
    draft?.commit?.({parked: [...parked, i]});
    if (parked.length + 1 === total)
      finish(id === 'L03' ? '晚安！两座小房子的灯亮起来了。' : '车车都有自己的位置啦。');
    else {
      if (!parked.length) progress?.();
      cue(stencil ? '刷！一个车位画好了。' : '叮！小车到家啦。', 'roll');
    }
  }
  function pick(side: Pick['side'], i: number) {
    if (parked.includes(i)) return;
    if (stencil && side === 'bay') {
      park(i);
      return;
    }
    const pair = choosePair(selected, {side, i});
    if (pair.match) {
      park(i);
      return;
    }
    select(pair.pick);
    cue(side === 'bay' ? '车棚开门了，点点它的车。' : '车顶的图案，和哪座车棚一样？', 'click');
  }
  const heldPoint = (d: Point) => ({
    x: limit(grip.current.x + d.x, 72, 568),
    y: limit(grip.current.y + d.y, 135, 355),
  });
  return (
    <>
      {Array.from({length: total}, (_, i) => {
        const p = home(i),
          done = parked.includes(i);
        return (
          <g key={i}>
            <Toy
              p={p}
              w={171}
              h={135}
              hint={!done && (stencil ? first === i : selected?.side === 'car' && selected.i === i)}
              label={stencil ? `印出第${i + 1}个车位` : `${i === 0 ? '星星' : '叶子'}车棚`}
              onTap={() => pick('bay', i)}
            >
              {!stencil ? (
                <Cabin x={0} y={0} s={long && i === 0 ? 1.55 : 1.16} color={colors[i]} />
              ) : (
                <Target p={{x: 0, y: 0}} w={154} h={84} />
              )}
              {!done && selected?.i === i && (
                <path d="M-51 6h102" stroke="#fff19c" strokeWidth="8" strokeLinecap="round" />
              )}
              {stencil ? (
                <>
                  <rect
                    x="-68"
                    y="-34"
                    width="136"
                    height="68"
                    rx="9"
                    fill="none"
                    stroke={done ? '#fff6db' : '#a9a387'}
                    strokeDasharray={done ? undefined : '9 8'}
                    strokeWidth="5"
                  />
                  {!done && (
                    <g transform="rotate(-20)">
                      <Plaster />
                    </g>
                  )}
                </>
              ) : (
                <g transform="translate(0 -88)">
                  <circle r="21" fill="#fff4d7" />
                  <Token i={i} size={0.65} />
                </g>
              )}
              {done && id === 'L03' && <circle cx="40" cy="-36" r="9" fill="#ffe26e" />}
            </Toy>
          </g>
        );
      })}
      {Array.from({length: total}, (_, i) => {
        const done = parked.includes(i),
          p = done ? home(i) : held?.i === i ? held.p : (rest[i] ?? start(i));
        return (
          <g
            key={i}
            className={held?.i === i || (draft && !done) ? '' : 'toy-moving'}
            style={{transform: `translate(${p.x}px,${p.y}px)`}}
          >
            {done ? (
              <Van color={colors[i]} s={0.57} />
            ) : (
              <Toy
                p={{x: 0, y: 0}}
                w={total === 3 ? 166 : 216}
                h={120}
                label={`送${i === 0 ? '星星' : i === 1 ? '叶子' : '花花'}车回家`}
                hint={
                  !held &&
                  ((!stencil && first === i && !selected) || (selected?.side === 'bay' && selected.i === i))
                }
                slide
                onTap={() => pick('car', i)}
                onGrab={() => {
                  grip.current = rest[i] ?? start(i);
                }}
                onMove={(_, d) => {
                  select({side: 'car', i});
                  hold({i, p: heldPoint(d)});
                }}
                onDrop={(_, d) => {
                  const pt = heldPoint(d);
                  hold(undefined);
                  if (snap(pt, home(i), gentle)) park(i);
                  else {
                    setRest((old) => ({...old, [i]: pt}));
                    draft?.commit?.({rest: [0, 1].map(k => k === i ? pt : rest[k])});
                    select({side: 'car', i});
                    cue('停在这里。想回家，就找同样的图案。');
                  }
                }}
                onCancel={() => {hold(undefined); select(undefined);}}
              >
                <Van color={colors[i]} s={long && i === 0 ? 0.98 : 0.75} />
                <g transform="translate(-43 -38)">
                  <circle r="20" fill="#fff2cc" />
                  <Token i={i} size={0.65} />
                </g>
              </Toy>
            )}
          </g>
        );
      })}
      {selected && !held && <Dash from={rest[selected.i] ?? start(selected.i)} to={home(selected.i)} />}
    </>
  );
}
function Plaster() {
  return (
    <g>
      <path d="m0 5 22 17" stroke="#af7953" strokeWidth="10" strokeLinecap="round" />
      <rect x="-27" y="-13" width="55" height="15" rx="5" fill="#f4e8b7" stroke="#a78e6f" strokeWidth="3" />
    </g>
  );
}
const loads: Record<string, string[]> = {
  E02: ['rabbit'],
  C02: ['cake'],
  C03: ['dinosaur', 'ball', 'bear'],
  H01: ['apple', 'bag'],
  L01: ['rabbit', 'water'],
  S03: ['paper'],
};
const names: Record<string, string> = {
  rabbit: '兔兔',
  cake: '蛋糕',
  dinosaur: '恐龙玩偶',
  ball: '皮球',
  bear: '小熊',
  apple: '苹果',
  bag: '野餐包',
  water: '水壶',
  paper: '彩纸',
};
function Cargo({name}: {name: string}) {
  if (name === 'rabbit' || name === 'bear') return <Face animal={name} s={0.85} />;
  if (name === 'apple')
    return (
      <g>
        <path d="M0-14q-29-14-27 13 1 18 15 25 8 4 13-1 13 8 24-8 14-22-1-30-9-5-24 1" fill="#dc6850" />
        <path d="M0-13q1-16 12-21" fill="none" stroke="#786c48" strokeWidth="4" />
        <ellipse transform="rotate(24 -8 -20)" cx="-8" cy="-20" rx="10" ry="5" fill="#78a16a" />
      </g>
    );
  if (name === 'cake')
    return (
      <g>
        <rect x="-31" y="-13" width="62" height="40" rx="7" fill="#e59a76" />
        <path d="M-31-11q4-14 16-8 15-13 23-5 25-6 23 11v6q-8 13-14-1-8 14-17 0-17 14-31-1z" fill="#fff2c9" />
        <circle cy="-26" r="8" fill="#d96653" />
      </g>
    );
  return <image href={symbolImage(name)} x="-35" y="-35" width="70" height="70" />;
}
export function Picnic({id, gentle, cue, finish, progress, tone, draft}: PlayProps) {
  const options = loads[id] ?? loads.H01,
    need = id === 'C03' ? 1 : options.length,
    rain = id === 'S03',
    passenger = id === 'E02' || id === 'L01';
  const guests = !!draft && id === 'C03';
  const [visitors, welcome] = useState<number[]>(() => {
    const saved = draft?.initial.visitors;
    return Array.isArray(saved) ? saved.filter((i, n) => [0, 1, 2].includes(i) && saved.indexOf(i) === n) : [];
  });
  const [bag, pack] = useState<number[]>(() => {
    const saved = draft?.initial.guest;
    return typeof saved === 'number' && [0, 1, 2].includes(saved) ? [saved] : [];
  }),
    [shelter, cover] = useState(false),
    [delivered, deliver] = useState(false),
    [drag, hold] = useState<{i: number; p: Point}>(),
    [asking, ask] = useState(false);
  const rail = usePushRail(restoreNumber(draft?.initial.x, 184, 91, 459)),
    end = 459,
    atDoor = rail.x >= end - 18,
    ready = bag.length >= need && (!rain || shelter);
  const max = rain && !shelter ? 246 : end,
    trunk = {x: rail.x - 59, y: 219};
  const spare = options.findIndex((_, i) => !bag.includes(i) && !visitors.includes(i));
  const itemAt = (i: number) => ({x: 112 + i * 117, y: 348});
  function request() {
    ask(true);
    cue(guests ? '给车顶挑一位客人吧。' : bag.length < need ? '车上还空着呢，带上旅伴或包裹吧。' : '前面下雨啦，给彩纸撑把伞吧。', 'pop');
  }
  function load(i: number) {
    if (bag.length >= need || bag.includes(i)) return;
    rail.stop();
    hold(undefined);
    pack((old) => [...old, i]);
    draft?.commit?.({x: rail.live.current, guest: i});
    if (bag.length + 1 === need && (!rain || shelter)) progress?.();
    ask(false);
    cue(names[options[i]] + (options[i] === 'rabbit' ? '坐到窗边啦！' : '装上车啦！'), 'pop');
  }
  function unload() {
    if (!ready || delivered || !atDoor) return;
    rail.stop();
    if (guests) {
      const next = [...visitors, ...bag];
      draft?.commit?.({x: rail.live.current, guest: null, visitors: next});
      welcome(next);
      pack([]);
      if (!visitors.length) finish('第一位客人到了！');
      else cue('格子垫上又多了一位客人！', 'bell');
      return;
    }
    deliver(true);
    finish(
      rain
        ? '画室收到干干的彩纸啦！'
        : id === 'E02'
          ? '小兔到家啦！'
          : id === 'C02'
            ? '小熊收到蛋糕啦！'
            : '小熊收到了！一起野餐吧。',
    );
  }
  function arrived() {
    draft?.commit?.({x: end});
    if (guests) {
      cue('到啦！点点车，请玩具下车。', 'roll');
      return;
    }
    cue(rain ? '到画室啦，点点车，把彩纸送给朋友。' : passenger ? '到啦！点点朋友，请它下车。' : '到啦！点点车或野餐垫卸货。', 'roll');
  }
  function send() {
    if (delivered || (guests && !bag.length && visitors.length)) {
      const x = atDoor ? 184 : end;
      rail.go(x, () => draft?.commit?.({x}));
      tone?.('roll');
      return;
    }
    if (!ready) {
      request();
      return;
    }
    if (atDoor) {
      unload();
      return;
    }
    rail.go(end, arrived);
  }
  const guideItem = bag.length < need ? itemAt(Math.max(0, spare)) : {x: 286, y: 347};
  return (
    <>
      {rain && (
        <>
          <g stroke="#79a8b7" strokeWidth="3" strokeLinecap="round" className="toy-rain">
            {Array.from({length: 19}, (_, i) => (
              <path key={i} d={`M${270 + ((i * 37) % 350)} ${28 + ((i * 47) % 165)}l-7 16`} />
            ))}
          </g>
          <path d="M51 124h194l19 27H35z" fill="#7faaaa" />
          <path d="M51 151v109" stroke="#937858" strokeWidth="7" />
        </>
      )}
      <Cabin x={532} y={221} s={0.85} color={rain ? "#9874b8" : undefined} />
      <Friend x={548} y={224} s={0.73} wave={delivered || visitors.length > 0} />
      <Toy p={{x: 451, y: 329}} w={205} h={100} label={rain ? '给画室送彩纸' : '去野餐垫交给朋友'} onTap={send}>
        <path d="m-82-30 162 2 26 60H-108z" fill="#d99172" stroke="#f6d9a5" strokeWidth="5" />
        <path
          d="m-69-30-12 60m49-60-5 60m46-60 3 60m38-60 13 60m-157-42h184m-190 22h198"
          fill="none"
          stroke="#f2c7a0"
          strokeWidth="4"
        />
        {(delivered || guests) &&
          (guests ? visitors : bag).map((i, k) => (
            <g key={i} transform={`translate(${-43 + k * 68} -3) scale(.84)`}>
              <Cargo name={options[i]} />
            </g>
          ))}
      </Toy>
      <Toy
        p={{x: rail.x, y: 241}}
        w={210}
        h={116}
        label={delivered ? '推车再兜一圈' : ready && atDoor ? '让伙伴下车或卸货' : rain ? '推车去画室' : '推着小车去野餐'}
        hint={ready && !delivered}
        slide={!atDoor}
        onGrab={rail.grab}
        onTap={send}
        onMove={(_, d) => {
          const x = rail.move(d.x, 91, max);
          if (x === max && !ready && !visitors.length) ask(true);
        }}
        onDrop={(_, d) => {
          const x = rail.move(d.x, 91, max);
          if (ready && !delivered && x >= end - 18) {
            rail.put(end);
            arrived();
          } else {
            draft?.commit?.({x});
            if (!ready && !visitors.length) request();
          }
        }}
        onCancel={rail.cancel}
      >
        <Van color="#629b85" />
        {!delivered &&
          bag.map((i, k) => (
            <g
              key={i}
              transform={
                options[i] === 'rabbit'
                  ? 'translate(-53 -25) scale(.49)'
                  : `translate(${-59 + k * 39} -66) scale(.63)`
              }
            >
              <Cargo name={options[i]} />
            </g>
          ))}
        {shelter && (
          <g transform="translate(-45 -82)">
            <path d="M-53 4q11-57 58-35 29 8 35 38-25-10-44-2-24-12-49-1z" fill="#e7b74e" />
            <path d="M0 3v36" stroke="#806b47" strokeWidth="5" />
          </g>
        )}
        {asking && !ready && (
          <g transform="translate(39 -83)">
            <path
              d="M-28-23h55q8 0 8 9v30h-28l-10 10v-10h-32v-28q0-11 7-11z"
              fill="#fff7da"
              stroke="#b3aa88"
              strokeWidth="2"
            />
            <g transform="scale(.54)">
              <Cargo name={bag.length < need ? options[spare] : 'umbrella'} />
            </g>
          </g>
        )}
      </Toy>
      {bag.length < need && (
        <>
          <g pointerEvents="none">
            <Target p={trunk} w={80} h={57} />
          </g>
          {options.map((name, i) =>
            bag.includes(i) || visitors.includes(i) ? null : (
              <Toy
                key={name}
                p={drag?.i === i ? drag.p : itemAt(i)}
                label={`让${names[name]}上车`}
                hint={!drag && i === spare}
                slide
                onGrab={rail.stop}
                onTap={() => load(i)}
                onMove={(p) => hold({i, p})}
                onCancel={() => hold(undefined)}
                onDrop={(pt) => {
                  hold(undefined);
                  if (snap(pt, trunk, gentle) || distance(pt, {x: rail.x, y: 240}) < 101) load(i);
                  else cue('车停在那里，再把它放到车边。');
                }}
              >
                <ellipse cy="23" rx="40" ry="10" fill="#72684a" opacity=".17" />
                <Cargo name={name} />
              </Toy>
            ),
          )}
        </>
      )}
      {rain && !shelter && (
        <Toy
          p={{x: 286, y: 347}}
          label="撑起雨伞"
          hint={bag.length >= need}
          onTap={() => {
            cover(true);
            if (bag.length >= need) progress?.();
            ask(false);
            cue('嗒！雨点落在伞上啦。', 'splash');
          }}
        >
          <Cargo name="umbrella" />
        </Toy>
      )}
      {!ready && !drag && spare >= 0 && <GestureGuide from={guideItem} to={trunk} />}
      {ready && !atDoor && !delivered && <GestureGuide from={{x: rail.x, y: 241}} to={{x: end, y: 241}} />}
    </>
  );
}
export function Wheels({id, gentle, cue, finish, progress}: PlayProps) {
  const [fitted, setFitted] = useState<{wheel: number; slot: number}[]>([]),
    [loose, setLoose] = useState<{i: number; p: Point}>(),
    [run, setRun] = useState(false);
  const slots = [
    {x: 238, y: 231},
    {x: 386, y: 231},
  ];
  const body = id === 'T04' ? '#e5a546' : '#669e95';
  function fit(wheel: number, slot: number) {
    setLoose(undefined);
    setFitted([...fitted, {wheel, slot}]);
    if (fitted.length === 1) progress?.();
    cue(fitted.length ? '装好了，推推小车去试跑。' : '咔嗒！轮子扣上啦。', 'click');
  }
  function test() {
    setRun(true);
    finish(id === 'T04' ? '大轮子穿过小门，越过台阶啦！' : '轮子转得真顺！');
  }
  const wheel = (i: number, r: number) => (
    <>
      <Wheel r={r} />
      <circle r={r * 0.37} fill={i ? '#dc805e' : '#659e9b'} />
      <circle r={3} fill="#fff3c3" />
    </>
  );
  const available = [0, 1].filter((i) => !fitted.some((f) => f.wheel === i));
  return (
    <>
      <rect x="152" y="251" width="320" height="14" rx="7" fill="#bc8c60" />
      <path d="m224 264 173 32m0-32-173 32" stroke="#967953" strokeWidth="10" />
      <path d="M452 289h49v-19h67" stroke="#a38465" strokeWidth="12" fill="none" />
      {id === 'T04' && <path d="M429 267V139h83v128" stroke="#ab8470" strokeWidth="10" fill="none" />}
      <g className={run ? 'toy-test-drive' : ''}>
        <Van x={312} y={195} s={1.28} wheels={false} color={body} />
        {slots.map((p, i) => {
          const f = fitted.find((v) => v.slot === i);
          return (
            <g key={i} transform={at(p)}>
              {f ? (
                wheel(f.wheel, id === 'T04' ? 28 : 24)
              ) : (
                <circle r="25" fill="#66685a" stroke="#fff0be" strokeWidth="5" strokeDasharray="6 4" />
              )}
            </g>
          );
        })}
      </g>
      {available.map((i) => (
        <Toy
          key={i}
          p={loose?.i === i ? loose.p : {x: 211 + i * 184, y: 349}}
          w={112}
          h={100}
          label={`装上第${i + 1}个轮胎`}
          hint={!loose && available[0] === i}
          slide
          onTap={() =>
            fit(
              i,
              slots.findIndex((_, j) => !fitted.some((f) => f.slot === j)),
            )
          }
          onMove={(pt) => setLoose({i, p: pt})}
          onDrop={(pt) => {
            setLoose(undefined);
            const target = nearestSlot(
              pt,
              slots,
              fitted.map((f) => f.slot),
              gentle,
            );
            if (target !== undefined) fit(i, target);
            else cue('圆圆的轮子要找圆圆的洞。');
          }}
          onCancel={() => setLoose(undefined)}
        >
          {wheel(i, 35)}
        </Toy>
      ))}
      {fitted.length === 2 && !run && (
        <Toy p={{x: 310, y: 189}} label="让小车试跑" w={230} h={124} hint slide onTap={test} onDrop={test}>
          <Badge r={27} />
        </Toy>
      )}
    </>
  );
}
export {Crossing} from './CrossingToy';

export function Studio({id, carId, cue, finish, progress, saveArt, changedArt}: PlayProps) {
  const tracks = id === 'A02',
    poster = !tracks;
  const [ink, setInk] = useState(0),
    [marks, setMarks] = useState<Mark[]>([]),
    [pos, setPos] = useState<Point>({x: 321, y: 201}),
    [flash, setFlash] = useState(0);
  const last = useRef<Point | undefined>(undefined),
    work = useRef<Mark[]>([]),
    recorded = useRef(false);
  function draw(raw: Point, force = false) {
    const pt = {x: limit(raw.x, 62, 578), y: limit(raw.y, 51, 282)};
    if (!force && last.current && distance(last.current, pt) < (tracks ? 12 : 37)) return;
    changedArt?.();
    last.current = pt;
    setPos(pt);
    const mark: Mark = {
      x: (pt.x - 39) / 562,
      y: (pt.y - 25) / 283,
      color: paintColors[ink],
      shape: tracks ? 'stripe' : paintShapes[ink],
    };
    work.current = [...work.current.slice(-299), mark];
    setMarks(work.current);
    if (work.current.length === 1) progress?.();
    // In the picture book the camera is the last action of both stories.
    if (tracks && !progress && !recorded.current && work.current.length >= 3) {
      recorded.current = true;
      finish('这条彩色小路，是你画出来的！');
    }
  }
  function picture() {
    setFlash((n) => n + 1);
    finish(tracks ? '轮印画好啦！' : '咔嚓！小车和你的布景在一起啦。');
    saveArt?.(sampleTrip(work.current, 100), poster);
  }
  return (
    <>
      <rect x="38" y="29" width="564" height="282" rx="17" fill="#c89f79" />
      <rect x="38" y="23" width="564" height="282" rx="17" fill="#fff0d2" />
      <path d="m65 47 47-14m413 261 43-16" stroke="#ead9b9" strokeWidth="11" strokeLinecap="round" />
      {marks.map((m, i) => (
        <g
          key={i}
          transform={`translate(${39 + m.x * 562} ${25 + m.y * 283}) scale(${tracks ? 0.58 : 0.82})`}
        >
          {tracks ? (
            <g fill={m.color}>
              <rect x="-6" y="-13" width="11" height="8" rx="2" />
              <rect x="-6" y="5" width="11" height="8" rx="2" />
            </g>
          ) : (
            <Stamp index={paintShapes.indexOf(m.shape as (typeof paintShapes)[number])} color={m.color} />
          )}
        </g>
      ))}
      <GroundCar carId={carId} p={tracks ? pos : {x: 320, y: 183}} w={tracks ? 137 : 212} />
      <Toy
        p={{x: 320, y: 165}}
        label={tracks ? '推车画轮印' : '在纸上印图案'}
        w={560}
        h={280}
        hint={!marks.length}
        slide={tracks}
        onTap={(pt) => {
          const p = pt ?? {
            x: 130 + ((work.current.length * 77) % 392),
            y: 117 + ((work.current.length * 59) % 112),
          };
          if (tracks) {
            const start = pos;
            for (let i = 1; i <= 5; i++)
              draw({x: start.x + ((p.x - start.x) * i) / 5, y: start.y + ((p.y - start.y) * i) / 5}, true);
          } else draw(p, true);
          cue(tracks ? '沙沙，轮印留下啦。' : '啪！印上啦。', 'click');
        }}
        onMove={(pt) => draw(pt)}
        onDrop={() => {
          last.current = undefined;
        }}
      >
        <rect x="-280" y="-140" width="560" height="280" fill="transparent" />
      </Toy>
      {paintColors.map((color, i) => (
        <Toy
          key={color}
          p={{x: 126 + i * 110, y: 361}}
          w={97}
          h={95}
          label={`选${['珊瑚红', '湖蓝', '金黄'][i]}${tracks ? '轮印' : '印章'}`}
          onTap={() => {
            setInk(i);
            cue('换好颜色啦。', 'click');
          }}
        >
          <circle
            r={ink === i ? 37 : 31}
            fill="#fff0cf"
            stroke={ink === i ? '#5c6758' : '#cbb596'}
            strokeWidth={ink === i ? 5 : 2}
          />
          <Stamp index={i} color={color} />
        </Toy>
      ))}
      {marks.length > 0 && (
        <Toy
          p={{x: 514, y: 361}}
          label="拍照存进车库"
          w={110}
          h={95}
          hint={poster && flash === 0}
          onTap={picture}
        >
          <Badge symbol="camera" color="#517c72" />
        </Toy>
      )}
      {flash > 0 && (
        <rect
          key={flash}
          className="toy-flash"
          x="38"
          y="23"
          width="564"
          height="282"
          rx="16"
          fill="#fff9e9"
          pointerEvents="none"
        />
      )}
    </>
  );
}
