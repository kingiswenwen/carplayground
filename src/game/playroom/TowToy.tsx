import {useRef, useState} from 'react';
import {Badge, GestureGuide, Model, Toy, type PlayProps} from './Stage';
import {Cabin, Friend, Van} from './PaperArt';
import {distance, limit, restoreNumber, type Point} from './shelf';
import {useToyGlide, usePushRail} from './useToyMotion';
export const towGeometry = {start: 146, hitch: 292, stuck: 458, dry: 306, cable: 186};
export const towedX = (lead: number, previous: number) => Math.min(previous, lead + towGeometry.cable);
export function Tow({carId, cue, finish, progress, gentle, replayRound, draft}: PlayProps) {
  const g = towGeometry,
    lead = usePushRail(restoreNumber(draft?.initial.x, g.start, 88, g.hitch)),
    glide = useToyGlide();
  const [hook, setHook] = useState<Point>(),
    [connected, latch] = useState(draft?.initial.connected === true),
    [other, setOther] = useState(restoreNumber(draft?.initial.other, g.stuck, 274, g.stuck)),
    [released, setReleased] = useState(draft?.initial.released === true),
    [calling, call] = useState(false);
  const otherRef = useRef(other),
    originOther = useRef(other);
  const friend = {x: other, y: 255},
    winch = {x: lead.x + 75, y: 236};
  const pin = connected ? {x: other - 63, y: 253} : (hook ?? {x: lead.x + 93, y: 247});
  function connect() {
    setHook(undefined);
    latch(true);
    draft?.commit?.({connected: true, x: g.hitch});
    progress?.();
    call(false);
    cue('咔！拖钩扣住了。往干路拉一拉。', 'click');
  }
  function approach() {
    glide.stop();
    call(true);
    lead.go(g.hitch, connect);
    cue('拖车来接你啦。', 'roll');
  }
  function updateTowed(x: number) {
    const n = towedX(x, otherRef.current);
    otherRef.current = n;
    setOther(n);
  }
  function arrive() {
    draft?.commit?.({x: lead.live.current, other: otherRef.current, released: otherRef.current <= g.dry});
    if (otherRef.current <= g.dry && !released) {
      setReleased(true);
      finish('泥坑空啦！两辆车都回到干路了。');
    }
  }
  function grab() {
    glide.stop();
    lead.grab();
    originOther.current = otherRef.current;
  }
  function move(dx: number) {
    if (released) return;
    const x = lead.move(dx, 88, g.hitch);
    if (connected) updateTowed(x);
  }
  function drop(dx: number) {
    move(dx);
    if (released) return;
    if (connected) {
      arrive();
      if (otherRef.current > g.dry) cue('停在这儿。再往左拉一点就能上岸。', 'roll');
    } else if (lead.live.current >= g.hitch - 17) {
      lead.go(g.hitch, connect);
    } else {
      draft?.commit?.({x: lead.live.current});
      call(true);
      cue('拖车可以再靠近一点。');
    }
  }
  function cancel() {
    lead.cancel();
    otherRef.current = originOther.current;
    setOther(originOther.current);
    call(false);
  }
  function rescue() {
    if (released) {
      replayRound();
      return;
    }
    if (!connected) {
      approach();
      return;
    }
    lead.stop();
    const a = lead.live.current;
    glide.run(
      650,
      (t) => {
        const x = a + (99 - a) * t;
        lead.put(x);
        updateTowed(x);
      },
      arrive,
    );
  }
  const safeSag = connected ? limit((g.cable - (other - lead.x)) * 0.75, 0, 35) : 27;
  return (
    <>
      <Cabin x={76} y={198} s={0.66} />
      <ellipse cx="462" cy="284" rx="101" ry="30" fill="#9c7856" />
      <path d="M407 290q39-12 67 0" stroke="#c7a17b" strokeWidth="5" fill="none" />
      <path
        d={`M${winch.x} ${winch.y} Q${(winch.x + pin.x) / 2} ${250 + safeSag} ${pin.x} ${pin.y}`}
        fill="none"
        stroke="#775e45"
        strokeWidth="7"
        strokeDasharray="11 2"
      />
      <Toy
        p={{x: lead.x, y: 239}}
        w={161}
        h={118}
        label="推拖车去救援"
        hint={!connected && !calling}
        slide
        onGrab={grab}
        onTap={rescue}
        onMove={(_, d) => move(d.x)}
        onDrop={(_, d) => drop(d.x)}
        onCancel={cancel}
      >
        <g transform="scale(-1 1)">
          <Van s={0.78} color="#468e93" />
        </g>
        <path d="m27-28 32-27 16 53" fill="none" stroke="#d5a654" strokeWidth="7" strokeLinejoin="round" />
        <circle cx="57" cy="-53" r="6" fill="#f6d382" />
      </Toy>
      <Toy
        p={friend}
        w={178}
        h={102}
        label={connected ? '拉出泥坑' : '请拖车帮忙'}
        hint={connected && !released}
        slide
        onGrab={grab}
        onTap={rescue}
        onMove={(_, d) => {
          if (connected) move(d.x);
          else call(true);
        }}
        onDrop={(_, d) => {
          if (connected) drop(d.x);
          else approach();
        }}
        onCancel={cancel}
      >
        <Model carId={carId} w={180} />
        {calling && !connected && (
          <g transform="translate(19 -63)">
            <Badge symbol="hook" color="#bd8a53" r={24} />
          </g>
        )}
      </Toy>
      {!connected && (
        <Toy
          p={pin}
          label="把拖钩送给伙伴"
          w={90}
          h={90}
          onGrab={() => {
            lead.stop();
            glide.stop();
          }}
          onTap={approach}
          onMove={(p) => setHook(p)}
          onDrop={(p) => {
            setHook(undefined);
            if (distance(p, friend) < (gentle ? 112 : 82)) approach();
            else cue('拖钩找车轮旁边的小伙伴。');
          }}
          onCancel={() => setHook(undefined)}
        >
          <Badge symbol="hook" r={24} color="#b88249" />
        </Toy>
      )}
      {released ? (
        <Friend animal="bear" x={315} y={198} s={0.77} wave />
      ) : (
        <GestureGuide from={{x: lead.x, y: 230}} to={{x: connected ? 100 : g.hitch, y: 230}} />
      )}
    </>
  );
}
