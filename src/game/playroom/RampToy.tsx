import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {Model, Toy, type PlayProps} from './Stage';
import {Flag} from './PaperArt';
import {jumpDistance, limit} from './shelf';

type Flight = {x: number; sand: boolean; start: number};

export function Ramp({id, carId, cue, finish, progress, draft}: PlayProps) {
  const [pull, setPull] = useState(0),
    [sand, setSand] = useState(typeof draft?.initial.sand === 'boolean' ? draft.initial.sand : id === 'P01'),
    [flights, setFlights] = useState<Flight[]>(() => {
      const saved = draft?.initial.flights;
      if (!Array.isArray(saved) || saved.length > 2) return [];
      return saved.filter(f => f && typeof f.x === 'number' && f.x >= 200 && f.x <= 550 && typeof f.sand === 'boolean' && typeof f.start === 'number');
    }),
    [flying, setFlying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function launch(strength: number, release = 0) {
    if (flying) return;
    const run = {x: 164 + jumpDistance(strength, sand), sand, start: release};
    setPull(0);
    setFlying(true);
    const next = [...flights.slice(-1), run];
    setFlights(next);
    cue('嗖——小车飞起来啦！', 'roll');
    timer.current = setTimeout(() => {
      setFlying(false);
      draft?.save({flights: next, sand});
      if (flights.length && (!progress || Math.abs(run.x - flights.at(-1)!.x) >= 12)) finish('两面小旗，留下了两次落脚的地方。');
      else if (flights.length) cue('两面小旗挨得很近。换点力气，或者换一块路面试试。', 'bell');
      else cue('小旗留下来了，再拉一次试试。', 'bell');
      progress?.();
    }, progress && matchMedia('(prefers-reduced-motion: reduce)').matches ? 140 : 1320);
  }
  const last = flights.at(-1);
  return (
    <>
      <path d="M74 281q119 0 168-53l4 56z" fill="#bd8154" />
      <path d="M70 277q112 3 173-53" fill="none" stroke="#ffe6ab" strokeWidth="9" strokeLinecap="round" />
      <path d="M268 279h350" stroke={sand ? '#dca769' : '#839a92'} strokeWidth="22" strokeLinecap="round" />
      {(progress && flying ? flights.slice(0, -1) : flights).map((f, i) => (
        <g key={i} data-landing={f.x}><Flag x={f.x} y={283} s={0.57} color={i === 0 ? '#dc6f56' : '#378f94'} /></g>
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
            draft?.save({sand: soft});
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
