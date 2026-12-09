import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {Model, Toy, type PlayProps} from './Stage';
import {Face, Flag, Spark, Van} from './PaperArt';
import {distance, jumpDistance, limit, type Point} from './shelf';

export {Wash} from './WashToy';
export {Bridge} from './BridgeToy';

export function Ramp({id, carId, cue, finish}: PlayProps) {
  const [pull, setPull] = useState(0),
    [sand, setSand] = useState(id === 'P01'),
    [flights, setFlights] = useState<{x: number; sand: boolean; start: number}[]>([]),
    [flying, setFlying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function launch(strength: number, release = 0) {
    if (flying) return;
    const run = {x: 164 + jumpDistance(strength, sand), sand, start: release};
    setPull(0);
    setFlying(true);
    setFlights((old) => [...old.slice(-1), run]);
    cue('嗖——小车飞起来啦！', 'roll');
    timer.current = setTimeout(() => {
      setFlying(false);
      if (flights.length) finish('两面小旗，留下了两次落脚的地方。');
      else cue('小旗留下来了，再拉一次试试。', 'bell');
    }, 1320);
  }
  const last = flights.at(-1);
  return (
    <>
      <path d="M74 281q119 0 168-53l4 56z" fill="#bd8154" />
      <path d="M70 277q112 3 173-53" fill="none" stroke="#ffe6ab" strokeWidth="9" strokeLinecap="round" />
      <path d="M268 279h350" stroke={sand ? '#dca769' : '#839a92'} strokeWidth="22" strokeLinecap="round" />
      {flights.map((f, i) => (
        <Flag key={i} x={f.x} y={283} s={0.57} color={i === 0 ? '#dc6f56' : '#378f94'} />
      ))}
      {!flying && (
        <>
          <path
            d={`M192 256Q${166 - pull} ${270 + pull / 5} ${148 - pull} 250`}
            stroke="#d17558"
            strokeWidth="8"
            fill="none"
          />
          <Toy
            label="拉小车，松手起跳"
            p={{x: 164 - pull, y: 237 + (pull < 0 ? pull * 0.28 : pull * 0.08)}}
            w={195}
            h={135}
            hint={pull === 0}
            slide
            onMove={(_, d) => setPull(limit(-d.x, -75, 95))}
            onDrop={(_, d) => {
              if (Math.abs(d.x) < 5) {
                setPull(0);
                return;
              }
              launch(limit(Math.abs(d.x), 4, 120), limit(-d.x, -75, 95));
            }}
            onCancel={() => setPull(0)}
            onTap={() => launch(70)}
          >
            <Model carId={carId} w={187} />
          </Toy>
        </>
      )}
      {flying && last && (
        <g transform="translate(164 237)">
          <g
            className="toy-fly"
            style={
              {
                '--release-x': `${-last.start}px`,
                '--release-y': `${last.start * (last.start < 0 ? 0.28 : 0.08)}px`,
                '--jump-x': `${last.x - 164}px`,
                '--half-x': `${(last.x - 164) * 0.5}px`,
              } as CSSProperties
            }
          >
            <Model carId={carId} w={187} />
          </g>
        </g>
      )}
      {([true, false] as const).map((soft, i) => (
        <Toy
          key={String(soft)}
          p={{x: 388 + i * 115, y: 349}}
          w={103}
          h={90}
          label={soft ? '换成软沙路面' : '换成光滑路面'}
          onTap={() => {
            if (flying) return;
            setSand(soft);
            cue(soft ? '换上软沙路。' : '换上光滑路。', 'click');
          }}
        >
          <rect
            x="-47"
            y="-27"
            width="94"
            height="54"
            rx="24"
            fill={sand === soft ? '#f7d28c' : '#fff1d0'}
            stroke={sand === soft ? '#967a47' : '#c5b38b'}
            strokeWidth={sand === soft ? 4 : 2}
          />
          {soft ? (
            <path d="M-23 9q16-30 45 0z" fill="#b98b59" />
          ) : (
            <path d="M-21 6h42m-36-10h30" stroke="#76958e" strokeWidth="6" strokeLinecap="round" />
          )}
        </Toy>
      ))}
    </>
  );
}
const friends = [
  {x: 133, y: 213},
  {x: 325, y: 157},
  {x: 512, y: 227},
];
export function Night({cue, finish}: PlayProps) {
  const [lamp, setLamp] = useState<Point>({x: 218, y: 295}),
    [seen, setSeen] = useState<number[]>([]),
    [shadows, setShadows] = useState<number[]>([]);
  const shadowAt = (p: Point) => limit(142 - distance(p, {x: 382, y: 235}) * 0.38, 32, 138);
  const found = useRef(new Set<number>());
  function shine(p: Point) {
    setLamp(p);
    const i = friends.findIndex((f) => distance(f, p) < 66);
    if (i < 0 || found.current.has(i)) return;
    found.current.add(i);
    setSeen([...found.current]);
    setShadows((old) => [...old.slice(-1), shadowAt(p)]);
    if (found.current.size === 3) finish('三位朋友都找到了！萤火虫来带路啦。');
    else cue('找到啦！再照照一闪一闪的地方。', 'bell');
  }
  return (
    <>
      <path
        d={`M167 299 L${lamp.x - 66} ${lamp.y} Q${lamp.x} ${lamp.y - 109} ${lamp.x + 66} ${lamp.y} Z`}
        fill="#fff2b3"
        opacity=".34"
      />
      <circle cx={lamp.x} cy={lamp.y} r="68" fill="#ffe9a5" opacity=".23" />
      <Toy
        p={{x: 320, y: 158}}
        label="移动光束"
        w={640}
        h={305}
        onTap={(pt) => shine(pt ?? friends[0])}
        onMove={shine}
        onDrop={shine}
      >
        <rect x="-320" y="-153" width="640" height="305" fill="transparent" />
      </Toy>
      <g pointerEvents="none">
        <path d={`M375 279l${shadowAt(lamp)} -14 16 4-${shadowAt(lamp)} 16z`} fill="#435a60" />
        <path d="M379 279v-43" stroke="#cab184" strokeWidth="6" />
        <path d="M359 227h39l10 10-10 10h-39z" fill="#e3c686" />
        {shadows.map((l, i) => (
          <path
            key={i}
            d={`M382 ${289 + i * 6}l${l} -10`}
            stroke="#b2b6a1"
            strokeWidth="2"
            strokeDasharray="4 5"
          />
        ))}
      </g>
      {friends.map((f, i) => (
        <Toy
          key={i}
          p={f}
          w={122}
          h={116}
          label={`照亮第${i + 1}位朋友`}
          hint={!seen.length && i === 0}
          onTap={() => shine(f)}
          onMove={shine}
          onDrop={(p) => shine(p)}
        >
          <g opacity={seen.includes(i) ? 1 : 0.28}>
            <Face animal={i === 0 ? 'bear' : i === 1 ? 'rabbit' : 'duck'} s={0.96} />
          </g>
          {seen.includes(i) ? (
            <Spark x={31} y={-32} s={0.6} />
          ) : (
            <g className="toy-twinkle">
              <Spark x={-15} y={-2} s={0.55} />
              <circle cx="10" cy="-4" r="3" fill="#ffdc7d" />
            </g>
          )}
        </Toy>
      ))}
      <Toy
        p={{x: 136, y: 310}}
        label="拖动车灯找朋友"
        w={200}
        h={116}
        slide
        hint={!seen.length}
        onTap={() => shine(friends[[0, 1, 2].find((i) => !seen.includes(i)) ?? 0])}
        onMove={shine}
        onDrop={shine}
      >
        <Van s={0.82} color="#659692" />
        <circle cx="71" cy="6" r="8" fill="#ffe996" />
      </Toy>
    </>
  );
}
export {Tow} from './TowToy';
