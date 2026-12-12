import {useState} from 'react';
import {GestureGuide, Target, Toy, at, type PlayProps} from './Stage';
import {Cabin, Face, Van, Wheel} from './PaperArt';
import {distance, nearestSlot, restoreNumber, type Point} from './shelf';
import {usePushRail} from './useToyMotion';

const village = 170;
const darkBend = 306;
const theatre = 478;
const road = 246;
const curb = {x: 117, y: 350};
const doorstep = {x: 544, y: 344};

export function Ride({gentle, cue, finish, progress, draft}: PlayProps) {
  const [lit, setLit] = useState(draft?.initial.lit === true);
  const [rabbit, setRabbit] = useState<'curb' | 'riding' | 'theatre'>(() =>
    draft?.initial.rabbit === 'riding' || draft?.initial.rabbit === 'theatre' ? draft.initial.rabbit : 'curb');
  const [held, hold] = useState<Point>();
  const rail = usePushRail(restoreNumber(draft?.initial.carX, village, 100, theatre));
  const atTheatre = rail.x >= theatre - 15;
  const windowAt = {x: rail.x - 34, y: road - 49};
  const limit = () => lit ? theatre : Math.max(darkBend, rail.live.current);

  function handoff() {
    rail.stop();
    if (rabbit === 'curb') {
      setRabbit('riding');
      draft?.save({rabbit: 'riding', carX: rail.live.current});
      progress?.();
      cue('小兔坐到窗边啦。');
    } else if (rabbit === 'riding' && rail.live.current >= theatre - 15) {
      setRabbit('theatre');
      draft?.save({rabbit: 'theatre', carX: rail.live.current});
      finish('小兔在剧场门口下车了。');
    }
  }

  function park(x: number) {
    draft?.save({carX: x});
    if (x >= theatre - 15 && rabbit === 'riding') cue('到剧场了，车窗边的小兔想下车。');
    else if (x >= darkBend - 2 && !lit) cue('前面黑了，摸摸小车的车灯。', 'click');
  }

  function toggleLamp() {
    rail.stop();
    setLit(!lit);
    draft?.save({lit: !lit, carX: rail.live.current});
    cue(lit ? '车灯关上了。' : '车灯照亮了暗弯。', 'click');
  }

  const rabbitPoint = rabbit === 'riding' ? windowAt : curb;
  return <>
    <Cabin x={542} y={225} s={1.19} color="#a38dbf"/>
    <path d="M476 191h132l-14-15H490z" fill="#b5cfbc"/>
    <circle cx="494" cy="189" r="6" fill="#ffe299"/><circle cx="591" cy="189" r="6" fill="#ffe299"/>
    <path d="M0 248h640" stroke="#56656b" strokeWidth="71" aria-hidden="true"/>
    <path d="M0 253h640" stroke="#adb6ad" strokeWidth="4" strokeDasharray="18 16" aria-hidden="true"/>
    <path d="M305 214h112v67H305z" fill="#2d4353" opacity={lit ? .18 : .59} aria-hidden="true"/>
    {lit && <path d={`M${rail.x + 75} 247l154-39v79z`} fill="#ffe49a" opacity=".63" pointerEvents="none"/>}
    <Toy label="推着小车去剧场" p={{x: rail.x, y: road}} w={168} h={92} slide
      onGrab={rail.grab}
      onTap={() => rail.go(atTheatre ? village : limit(), () => park(rail.live.current))}
      onMove={(_, d) => rail.move(d.x, 100, limit())}
      onDrop={(_, d) => park(rail.move(d.x, 100, limit()))}
      onCancel={rail.cancel}>
      <Van color="#629b85" animal={null}/>
    </Toy>
    <Toy label={lit ? '关上小车的车灯' : '点亮小车的车灯'} p={{x: rail.x + 79, y: road - 7}}
      w={76} h={86} hint={!lit && rail.x >= darkBend - 3} onTap={toggleLamp}>
      <ellipse rx="11" ry="8" fill={lit ? '#fff4b6' : '#a0c5b8'} stroke="#546762" strokeWidth="2"/>
    </Toy>
    {rabbit === 'theatre' ? <g transform={at(doorstep)}><Face animal="rabbit" s={.9}/></g> : <>
      <g pointerEvents="none">
        {rabbit === 'curb' ? <Target p={windowAt} w={70} h={49}/> : atTheatre && <Target p={doorstep} w={90} h={55}/>}
      </g>
      <Toy label={rabbit === 'curb' ? '抱小兔上车' : '抱小兔下车'} p={held ?? rabbitPoint}
        w={98} h={rabbit === 'riding' ? 78 : 96} slide onTap={handoff} onMove={hold} onGrab={rail.stop} onCancel={() => hold(undefined)}
        onDrop={point => {
          hold(undefined);
          if (distance(point, rabbit === 'curb' ? windowAt : doorstep) <= (gentle ? 88 : 65)) handoff();
        }}>
        <Face animal="rabbit" s={rabbit === 'riding' && !held ? .67 : .96}/>
      </Toy>
    </>}
    {!held && rabbit === 'curb' && <GestureGuide from={curb} to={windowAt}/>}
    {!held && rabbit === 'riding' && atTheatre && <GestureGuide from={windowAt} to={doorstep}/>}
  </>;
}

export function Wheels({gentle, cue, finish, progress, draft}: PlayProps) {
  const [fitted, setFitted] = useState<{wheel: number; slot: number}[]>(() => {
    const saved = draft?.initial.fitted;
    if (!Array.isArray(saved) || saved.length > 2) return [];
    return saved.filter(f => f && (f.wheel === 0 || f.wheel === 1) && (f.slot === 0 || f.slot === 1));
  }),
    [loose, setLoose] = useState<{i: number; p: Point}>(),
    [run, setRun] = useState(draft?.initial.ran === true);
  const end = 527;
  const limit = fitted.length === 2 ? end : fitted.length ? 417 : 354;
  const rail = usePushRail(restoreNumber(draft?.initial.carX, 312, 255, limit));
  const position = rail.x;
  const slots = [
    {x: position - 74, y: 231},
    {x: position + 74, y: 231},
  ];
  function fit(wheel: number, slot: number) {
    setLoose(undefined);
    const next = [...fitted, {wheel, slot}];
    setFitted(next);
    draft?.save({fitted: next, carX: rail.live.current});
    progress?.();
    cue(fitted.length ? '装好了，推推小车去试跑。' : '咔嗒！轮子扣上啦。', 'click');
  }
  function test() {
    if (run) return;
    setRun(true);
    draft?.save({ran: true, carX: rail.live.current});
    finish('轮子转得真顺！');
  }
  function park(x: number) {
    draft?.save({carX: x});
    if (x >= end - 15) test();
    else if (x === limit && fitted.length < 2) cue('车停在这里了，圆槽还缺轮子。', 'click');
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
      <path d="M232 253h328" stroke="#af8a64" strokeLinecap="round" strokeDasharray="11 13" strokeWidth="8" aria-hidden="true"/>
      <g pointerEvents="none">
        <Van x={position} y={195} s={1.28} wheels={false} color="#669e95" />
        {slots.map((p, i) => {
          const f = fitted.find((v) => v.slot === i);
          return (
            <g key={i} transform={at(p)} data-wheel-slot={i} data-fitted={f?.wheel}>
              {f ? (
                <g transform={`rotate(${(position - 312) * 2.38})`}>{wheel(f.wheel, 24)}</g>
              ) : (
                <circle r="25" fill="#66685a" stroke="#fff0be" strokeWidth="5" strokeDasharray="6 4" />
              )}
            </g>
          );
        })}
      </g>
      <Toy label="推工坊小车试试轮子" p={{x: position, y: 192}} w={191} h={104} slide onGrab={rail.grab}
        onTap={() => rail.go(rail.x >= limit - 8 ? 255 : limit, () => park(rail.live.current))}
        onMove={(_, delta) => rail.move(delta.x, 255, limit)}
        onDrop={(_, delta) => park(rail.move(delta.x, 255, limit))} onCancel={rail.cancel}>
        <></>
      </Toy>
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
    </>
  );
}
