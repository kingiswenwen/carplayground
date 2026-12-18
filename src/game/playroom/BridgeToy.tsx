import {useEffect, useRef, useState} from 'react';
import {boardUnderWheel, bridgeSlots, deck, driveLimit} from './handling';
import {CreekBank, Face, Flag, Friend, Plank, Stamp, Wheel} from './PaperArt';
import {at, GestureGuide, Model, Target, Toy, type PlayProps} from './Stage';
import {limit, restoreNumber, nearestSlot, type Point} from './shelf';

const boards = [
  {name: '太阳', color: '#efaf43', ink: '#a96c29', note: 'low'},
  {name: '叶子', color: '#72b2a0', ink: '#398175', note: 'middle'},
  {name: '星星', color: '#e58770', ink: '#a45747', note: 'high'},
] as const;
const tray = (i: number) => ({x: 155 + i * 165, y: 355});
function Keycap({id, road = false}: {id: number; road?: boolean}) {
  const b = boards[id];
  return (
    <>
      <Plank color={b.color} w={80} />
      {road ? (
        <path d="M-32-2h64" fill="none" stroke="#fff3bb" strokeWidth="6" strokeDasharray="11 6" />
      ) : (
        <g transform="translate(0 -4) scale(.47)">
          <Stamp index={[2, 1, 0][id]} color={b.ink} />
        </g>
      )}
    </>
  );
}
function RequestBoard({i}: {i: number}) {
  return (
    <g aria-hidden="true" pointerEvents="none" transform="translate(-14 -53)">
      <path
        d="M-33-26h66q10 0 10 10v18q0 9-10 9H8L-2 23l-2-12h-29q-10 0-10-10v-16q0-11 10-11z"
        fill="#fff8de"
        stroke="#9b946e"
        strokeWidth="2"
      />
      <g transform="translate(0 -7) scale(.64)">
        <Keycap id={i} />
      </g>
    </g>
  );
}

export function Bridge({id, carId, gentle, cue, finish, progress, tone, draft}: PlayProps) {
  const rotate = id === 'T03';
  // A placed plank retains the child's chosen pattern, not the slot's index.
  const [slots, setSlots] = useState<(number | null)[]>(() => {
    const s = draft?.initial.slots;
    return Array.isArray(s) && s.length === 3 && s.every((n, i) =>
      n === null || ([0, 1, 2].includes(n) && s.indexOf(n) === i)) ? s : [null, null, null];
  });
  const [drag, setDrag] = useState<{piece: number; point: Point}>(),
    [x, setX] = useState(() => restoreNumber(draft?.initial.x, deck.start, deck.start, driveLimit(slots))),
    [facing, face] = useState(1);
  const [waiting, wait] = useState(false),
    [greet, hello] = useState(0),
    [bear, setBear] = useState<'west' | 'east' | 'riding'>(() => {
      const side = draft?.initial.bear;
      return side === 'riding' || side === 'west' ? side : 'east';
    });
  const [ring, setRing] = useState({key: -1, seq: 0});
  const position = useRef(x),
    grab = useRef<number | undefined>(undefined),
    frame = useRef<number | undefined>(undefined);
  const reached = useRef(draft?.initial.reached === true),
    note = useRef(-1);
  const next = slots.indexOf(null),
    full = next < 0,
    available = [0, 1, 2].filter((i) => !slots.includes(i));
  const last = driveLimit(slots);
  const openSlotAt = (p: Point) =>
    nearestSlot(
      p,
      bridgeSlots,
      slots.flatMap((v, j) => (v === null ? [] : [j])),
      gentle,
    );
  const previewSlot = drag ? openSlotAt(drag.point) : undefined;
  function stop() {
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    frame.current = undefined;
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);
  function ringBoard(i: number) {
    setRing((old) => ({key: i, seq: old.seq + 1}));
    const piece = slots[i];
    if (piece != null) tone?.(boards[piece].note);
  }
  function move(to: number) {
    const before = position.current;
    const value = limit(to, deck.start, last);
    if (value !== before) face(value > before ? 1 : -1);
    position.current = value;
    setX(value);
    const key = boardUnderWheel(value);
    if (key !== note.current) {
      note.current = key;
      if (key >= 0 && slots[key] !== null) ringBoard(key);
    }
  }
  function arrive() {
    const here = position.current;
    const landed = full && here >= deck.end - 2;
    const side = bear === 'riding' && (here <= deck.start + 2 || landed)
      ? here <= deck.start + 2 ? 'west' : 'east' : bear;
    if (here !== (draft?.initial.x ?? deck.start) || side !== bear)
      draft?.commit?.({x: here, reached: reached.current || landed, bear: side});
    if (!full && here >= last - 1) {
      wait(true);
      cue(rotate ? '前轮停在缺口边，转一转横着的路块。' : '前轮停在缺口边，放一块木板就能往前开。', 'click');
      return;
    }
    if (full && here >= deck.end - 2 && !reached.current) {
      reached.current = true;
      finish(rotate ? '路通了，小车找到风筝啦！' : '到对岸啦！小熊想搭便车。');
      return;
    }
    if (bear === 'riding' && (here <= deck.start + 2 || here >= deck.end - 2)) {
      setBear(here <= deck.start + 2 ? 'west' : 'east');
      hello((n) => n + 1);
      cue('到站！小熊跳下车，挥挥手。', 'bell');
    }
  }
  function tapDrive() {
    stop();
    const from = position.current;
    const to = !full
      ? last
      : from >= deck.end - 2
        ? deck.start
        : from <= deck.start + 2
          ? deck.end
          : facing > 0
            ? deck.end
            : deck.start;
    if (Math.abs(from - to) < 1) {
      arrive();
      return;
    }
    wait(false);
    tone?.('roll');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      move(to);
      arrive();
      return;
    }
    const start = performance.now(),
      duration = 260 + Math.abs(to - from) * 1.3;
    const tick = (now: number) => {
      const t = limit((now - start) / duration, 0, 1);
      move(from + (to - from) * t * t * (3 - 2 * t));
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else {
        frame.current = undefined;
        arrive();
      }
    };
    frame.current = requestAnimationFrame(tick);
  }
  function place(piece: number, slot: number) {
    if (slots[slot] !== null || slots.includes(piece)) return;
    stop();
    const s = [...slots];
    s[slot] = piece;
    setSlots(s);
    draft?.commit?.({slots: s, x: position.current});
    if (s.every((n) => n !== null)) progress?.();
    setDrag(undefined);
    wait(false);
    setRing((old) => ({key: slot, seq: old.seq + 1}));
    cue(
      s.every((n) => n !== null)
        ? '桥接通啦！推车听听你的桥。'
        : rotate
          ? '咔哒！路块转正了。'
          : `${boards[piece].name}木板搭好啦。`,
      boards[piece].note,
    );
  }
  function meetBear() {
    hello((n) => n + 1);
    if (full && ((bear === 'east' && x >= deck.end - 30) || (bear === 'west' && x <= deck.start + 30))) {
      setBear('riding');
      draft?.commit?.({bear: 'riding'});
      cue('小熊上车！载它去对岸吧。', 'pop');
    } else cue('小熊挥挥手：我在这儿等你。', 'bell');
  }
  return (
    <>
      <CreekBank />
      <g aria-hidden="true">
        <path d="M175 261h290m-290 14h290" stroke="#927355" strokeWidth="9" />
        {[184, 456].map((a) => (
          <g key={a}>
            <rect x={a - 5} y="240" width="10" height="56" rx="4" fill="#957454" />
            <circle cx={a} cy="243" r="6" fill="#e7be88" />
          </g>
        ))}
      </g>
      {bridgeSlots.map((p, i) => {
        const tile = slots[i];
        return tile !== null ? (
          <Toy
            key={`key${i}`}
            p={p}
            w={82}
            h={77}
            label={`敲响${boards[tile].name}桥板`}
            onTap={() => ringBoard(i)}
          >
            <g className="deck-placed">
              <Keycap id={tile} road={rotate} />
            </g>
          </Toy>
        ) : rotate ? (
          <Toy
            key={`turn${i}`}
            p={p}
            w={82}
            h={96}
            label={`转动第${i + 1}块路`}
            hint={i === next}
            onTap={() => place(i, i)}
          >
            <g transform="rotate(90)">
              <Keycap id={i} road />
            </g>
          </Toy>
        ) : (
          <g
            key={i}
            transform={at(p)}
            className={i === previewSlot || (waiting && i === next) ? 'deck-wanted' : undefined}
          >
            <Target p={{x: 0, y: 0}} w={76} h={45} />
          </g>
        );
      })}
      {ring.key >= 0 && (
        <g transform={at(bridgeSlots[ring.key])} pointerEvents="none" aria-hidden="true">
          <g className="deck-note" key={ring.seq} fill="#475f58">
            <path d="M2-18v-28l17-4v8L7-39v20c0 8-16 12-17 4-1-6 6-9 12-8z" />
          </g>
        </g>
      )}
      <Flag x={587} y={222} s={0.72} />
      {(rotate || id === 'H02') && (
        <g transform="translate(484 102)">
          <path d="M0 9q-25 39 4 64" fill="none" stroke="#f9e7b7" strokeWidth="3" />
          <path d="m0-23 28 21-26 28-27-27z" fill="#da775d" />
          <path d="m0-23 2 49 26-28z" fill="#efc36e" />
        </g>
      )}
      {bear !== 'riding' && (
        <Toy
          p={{x: bear === 'east' ? 558 : 76, y: 174}}
          w={98}
          h={108}
          label={full ? '请小熊搭便车' : '和小熊打招呼'}
          hint={reached.current && Math.abs(x - (bear === 'east' ? deck.end : deck.start)) < 30}
          onTap={meetBear}
        >
          <Friend s={1.03} wave={greet > 0 || reached.current} key={greet} />
          {greet > 0 && (
            <g className="toy-hello" key={`h${greet}`}>
              <path d="M15-44q-19-17-9-23 6-4 11 4 9-11 15-4 4 7-17 23" fill="#df7a69" />
            </g>
          )}
        </Toy>
      )}
      <Toy
        p={{x, y: 238}}
        w={185}
        h={95}
        label="推车过桥"
        hint={full && !reached.current}
        slide
        onTap={tapDrive}
        onMove={(_, d) => {
          stop();
          grab.current ??= position.current;
          move(grab.current + d.x);
          wait(!full && position.current >= last);
        }}
        onDrop={(_, d) => {
          stop();
          move((grab.current ?? position.current) + d.x);
          grab.current = undefined;
          if (full && position.current > deck.end - 16) move(deck.end);
          if (position.current < deck.start + 16) move(deck.start);
          arrive();
        }}
        onCancel={() => {
          stop();
          if (grab.current !== undefined) {
            position.current = grab.current;
            note.current = boardUnderWheel(grab.current);
            setX(grab.current);
          }
          grab.current = undefined;
          wait(false);
        }}
      >
        <g transform={`scale(${facing} 1)`}>
          <Model carId={carId} w={177} />
          {bear === 'riding' && (
            <g transform="translate(-83 1)">
              <path d="M20 9h22" stroke="#826e4e" strokeWidth="4" />
              <Face animal="bear" y={-7} s={0.65} />
              <rect x="-24" y="3" width="47" height="19" rx="6" fill="#dfa952" />
              <Wheel x={-12} y={22} r={7} />
              <Wheel x={13} y={22} r={7} />
            </g>
          )}
          {id === 'T02' && (
            <g transform="translate(-19 -35)">
              {boards.map((b, i) => (
                <rect key={b.name} x={i * 16 - 21} width="15" height="15" rx="2" fill={b.color} />
              ))}
            </g>
          )}
        </g>
        {waiting && !full && <RequestBoard i={available[0]} />}
      </Toy>
      {!rotate && !full && (
        <g>
          <rect x="70" y="317" width="500" height="78" rx="30" fill="#ad9a74" />
          <rect
            x="70"
            y="312"
            width="500"
            height="76"
            rx="30"
            fill="#f6e5bd"
            stroke="#c9b68d"
            strokeWidth="3"
          />
          {boards.map((_, i) => (
            <g key={i} transform={at(tray(i))}>
              <rect x="-57" y="-25" width="114" height="44" rx="12" fill="#decea7" />
            </g>
          ))}
          {available.map((i) => (
            <Toy
              key={i}
              p={drag?.piece === i ? drag.point : tray(i)}
              w={143}
              h={94}
              label={`铺上${boards[i].name}木板`}
              hint={!drag && i === available[0]}
              slide
              onTap={() => place(i, next)}
              onMove={(p) => setDrag({piece: i, point: p})}
              onDrop={(p) => {
                setDrag(undefined);
                const goal = openSlotAt(p);
                if (goal !== undefined) place(i, goal);
                else cue('换个缺口试试，也可以点一下木板。');
              }}
              onCancel={() => setDrag(undefined)}
            >
              <g transform="scale(1.36)">
                <Keycap id={i} />
              </g>
            </Toy>
          ))}
        </g>
      )}
      {!rotate && !drag && !full && <GestureGuide from={tray(available[0])} to={bridgeSlots[next]} />}
      {full && !reached.current && <GestureGuide from={{x, y: 221}} to={{x: deck.end, y: 221}} />}
    </>
  );
}
