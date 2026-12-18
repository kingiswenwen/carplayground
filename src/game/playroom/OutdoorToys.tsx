import {useRef, useState} from 'react';
import {Model, Toy, type PlayProps} from './Stage';
import {Face, Spark, Van} from './PaperArt';
import {distance, limit, restoreNumber, type Point} from './shelf';

export {Wash} from './WashToy';
export {Bridge} from './BridgeToy';

export {Ramp} from './RampToy';

const friends = [
  {x: 133, y: 213},
  {x: 325, y: 157},
  {x: 512, y: 227},
];
export function Night({cue, finish, progress, draft, carId}: PlayProps) {
  const initial = draft?.initial;
  const [lamp, setLamp] = useState<Point>(() => ({
    x: restoreNumber(initial?.x, 218, 0, 640), y: restoreNumber(initial?.y, 295, 0, 420),
  }));
  const [seen, setSeen] = useState<number[]>(() => friends.flatMap((_, i) =>
    Array.isArray(initial?.seen) && initial.seen.includes(i) ? [i] : []));
  const [shadows, setShadows] = useState<number[]>(() => Array.isArray(initial?.shadows)
    ? initial.shadows.slice(-2).map(n => restoreNumber(n, 32, 32, 138)) : []);
  const shadowAt = (p: Point) => limit(142 - distance(p, {x: 382, y: 235}) * 0.38, 32, 138);
  const found = useRef(new Set(seen));
  const origin = useRef({lamp, seen, shadows});
  const lengths = useRef(shadows);
  function sweep(point: Point) {
    const p = {x: limit(point.x, 0, 640), y: limit(point.y, 0, 420)};
    setLamp(p);
    const i = friends.findIndex((f) => distance(f, p) < 66);
    if (i < 0 || found.current.has(i)) return;
    found.current.add(i);
    setSeen([...found.current]);
    lengths.current = [...lengths.current.slice(-1), shadowAt(p)];
    setShadows(lengths.current);
    if (found.current.size < 3) cue('找到啦！再照照一闪一闪的地方。', 'bell');
  }
  function shine(p: Point) {
    sweep(p);
    const next = [...found.current];
    draft?.commit?.({x: p.x, y: p.y, seen: next, shadows: lengths.current});
    if (next.length === origin.current.seen.length) return;
    origin.current = {...origin.current, seen: next};
    if (next.length === 3) finish('三位朋友都找到了！');
    else progress?.();
  }
  const beam = {
    onMove: draft ? sweep : shine,
    onDrop: shine,
    onGrab: () => {origin.current = {lamp, seen, shadows};},
    onCancel: () => {
      if (!draft) return;
      const previous = origin.current;
      found.current = new Set(previous.seen);
      lengths.current = previous.shadows;
      setLamp(previous.lamp);
      setSeen(previous.seen);
      setShadows(previous.shadows);
    },
  };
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
        {...beam}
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
          {...beam}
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
        {...beam}
      >
        {draft ? <Model carId={carId} w={175} /> : <Van s={0.82} color="#659692" />}
        <circle cx="71" cy="6" r="8" fill="#ffe996" />
      </Toy>
    </>
  );
}
export {Tow} from './TowToy';
