import {useEffect, useMemo, useRef, useState} from 'react';
import {dirtSpots, newMud, washStroke, type Patch, type WashTool} from './handling';
import {Bubble, Spark} from './PaperArt';
import {at, GestureGuide, GroundCar, Toy, type PlayProps} from './Stage';
import {limit, type Point} from './shelf';

const rack = {sponge: {x: 155, y: 352}, hose: {x: 487, y: 349}};
function Sponge() {
  return (
    <g transform="rotate(-10)">
      <rect x="-47" y="-20" width="94" height="44" rx="16" fill="#cc8f43" />
      <rect x="-47" y="-25" width="94" height="41" rx="16" fill="#f4c965" />
      <g fill="#dca34a">
        <ellipse cx="-29" cy="-9" rx="6" ry="4" />
        <circle cx="-4" cy="3" r="4" />
        <ellipse cx="18" cy="-12" rx="7" ry="4" />
        <circle cx="32" cy="5" r="3" />
      </g>
      <Bubble x={-35} y={-23} r={11} />
      <Bubble x={-18} y={-28} r={8} />
    </g>
  );
}
function Sprayer() {
  return (
    <g transform="rotate(-21)">
      <path
        d="M-19 24v-28q0-13 17-13h23"
        fill="none"
        stroke="#427e80"
        strokeWidth="17"
        strokeLinecap="round"
      />
      <path d="M1-23q19-17 31-5l7 21-33 9z" fill="#6eb6ae" stroke="#488e8a" strokeWidth="3" />
      <path d="m7 4 34-10" stroke="#f0d28c" strokeWidth="9" strokeLinecap="round" />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`m${13 + i * 10} ${11 - i * 3} 2 7`}
          stroke="#83c4cc"
          strokeWidth="4"
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}
function Mud({index, patch}: {index: number; patch: Patch}) {
  return (
    <g transform={`rotate(${[-12, 19, -23, 8][index % 4]})`}>
      {patch === 'clean' ? (
        <Spark x={0} y={0} s={0.54} color="#fff5bf" />
      ) : patch === 'foam' ? (
        <g className="toy-pop">
          <Bubble x={-6} y={0} r={14} />
          <Bubble x={8} y={5} r={10} />
          <Bubble x={5} y={-11} r={6} />
        </g>
      ) : (
        <g fill={patch === 'wet' ? '#795c48' : '#9c754e'}>
          <path d="M-21-1q-3-11 9-13 5-12 15-4 15-4 15 8 13 9 1 16-3 12-15 7-17 9-22-4-10-2-3-10z" />
          <path
            d="M-12-5q4-5 11-5"
            stroke={patch === 'wet' ? '#baaf90' : '#c59865'}
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="23" cy="-12" r="3.5" />
        </g>
      )}
    </g>
  );
}
function Jet({to, from}: {to: Point; from: Point}) {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {[-1, 0, 1].map((i) => (
        <path
          key={i}
          d={`M${from.x + 8 * i} ${from.y} Q${(from.x + to.x) / 2 + i * 8} ${(from.y + to.y) / 2 - 9} ${to.x + i * 13} ${to.y + Math.abs(i) * 4}`}
          fill="none"
          stroke={i ? '#d9faf3' : '#b0e4e7'}
          strokeWidth={i ? 4 : 7}
          strokeLinecap="round"
          className="wash-stream"
        />
      ))}
      <g transform={at(to)}>
        {[-1, 1].map((i) => (
          <path
            key={i}
            d={`M${i * 14} -1q${i * 11} -16 ${i * 19} -11`}
            fill="none"
            stroke="#e7fff5"
            strokeWidth="4"
            strokeLinecap="round"
          />
        ))}
      </g>
    </g>
  );
}

export function Wash({carId, cue, finish, progress, round, tone, replayRound, draft}: PlayProps) {
  const lap = typeof draft?.initial.lap === 'number' ? draft.initial.lap : round;
  const spots = useMemo(() => dirtSpots(lap), [lap]);
  const [patches, setPatches] = useState<Patch[]>(() => {
    const saved = draft?.initial.patches;
    return Array.isArray(saved) && saved.length === spots.length && saved.every(value => ['mud', 'wet', 'foam', 'clean'].includes(value)) ? saved : newMud();
  }),
    state = useRef(patches);
  const [held, show] = useState<{tool: WashTool; tip: Point} | null>(null),
    [selected, select] = useState<WashTool>('sponge');
  const last = useRef<Point | undefined>(undefined),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const dirty = patches.some((v) => v === 'mud' || v === 'wet'),
    foamy = patches.includes('foam'),
    shiny = patches.every((v) => v === 'clean');
  function release() {
    clearTimeout(timer.current);
    last.current = undefined;
    show(null);
  }
  function scrub(tool: WashTool, a: Point, b: Point, r: number) {
    const prev = state.current,
      next = washStroke(prev, spots, tool, a, b, r);
    if (!next.some((v, i) => v !== prev[i])) return;
    state.current = next;
    setPatches(next);
    draft?.save({patches: next, lap});
    if (next.includes('foam')) progress?.();
    if (next.every((v) => v === 'clean')) finish('亮晶晶！要不要再去踩个泥坑？');
    else if (tool === 'sponge')
      cue(
        next.some((v) => v === 'mud' || v === 'wet')
          ? '沙沙！海绵擦到哪里，哪里就起泡。'
          : '一车泡泡！拿花洒冲冲看。',
        'splash',
      );
    else
      cue(
        next.some((v, i) => v === 'clean' && prev[i] === 'foam')
          ? '哗——这里的车漆露出来啦！'
          : '泥巴湿了，拿海绵揉一揉。',
        'splash',
      );
  }
  function apply(tool: WashTool, p: Point, from: Point, r: number) {
    clearTimeout(timer.current);
    const tip = {x: limit(p.x, 32, 608), y: limit(p.y, 66, 379)};
    select(tool);
    show({tool, tip});
    scrub(tool, from, tip, r);
  }
  function stroke(tool: WashTool, p: Point, d: Point) {
    apply(tool, p, last.current ?? {x: p.x - d.x, y: p.y - d.y}, tool === 'hose' ? 30 : 34);
    last.current = p;
  }
  function washGesture(tool: WashTool) {
    return {
      onMove: (p: Point, delta: Point) => stroke(tool, p, delta),
      onDrop: (p: Point, delta: Point) => {
        stroke(tool, p, delta);
        release();
      },
      onCancel: release,
    };
  }
  function press(tool: WashTool, p: Point) {
    last.current = undefined;
    apply(tool, p, p, 54);
    timer.current = setTimeout(release, 620);
  }
  function tryTool(tool: WashTool) {
    const i =
      tool === 'sponge'
        ? state.current.findIndex((v) => v === 'mud' || v === 'wet')
        : state.current.findIndex((v) => v === 'foam');
    const fallback = state.current.findIndex((v) => v !== 'clean');
    const j = i >= 0 ? i : fallback >= 0 ? fallback : 4;
    const group = Math.floor(j / 4);
    press(tool, center(group));
  }
  function center(group: number) {
    const first = spots[group * 4];
    return {x: first.x + 21, y: first.y + 4};
  }
  function again() {
    release();
    replayRound();
  }
  const toolPos = (tool: WashTool) =>
    held?.tool === tool
      ? tool === 'sponge'
        ? held.tip
        : {x: limit(held.tip.x - 49, 35, 603), y: limit(held.tip.y - 70, 42, 346)}
      : rack[tool];
  const nozzle = toolPos('hose');
  return (
    <>
      <path d="M73 248v-94q0-70 70-70h337q70 0 70 70v90" fill="none" stroke="#478989" strokeWidth="22" />
      <path d="M74 246v-90q0-66 65-66h343" fill="none" stroke="#9bd5ba" strokeWidth="6" />
      <g transform="translate(320 86)">
        <rect
          x="-67"
          y="-24"
          width="134"
          height="44"
          rx="20"
          fill="#fff1cb"
          stroke="#659b85"
          strokeWidth="3"
        />
        <path d="M-45 6v-10l7-3 5-9h19l10 11 8 1v10z" fill="#dd885c" />
        <circle cx="-35" cy="6" r="5" fill="#5e7062" />
        <circle cx="-4" cy="6" r="5" fill="#5e7062" />
        <Bubble x={27} y={-3} r={10} />
        <Bubble x={42} y={-11} r={6} />
      </g>
      <ellipse cx="320" cy="274" rx="237" ry="27" fill="#75b6af" opacity=".7" />
      <GroundCar carId={carId} p={{x: 320, y: 214}} w={451} />
      <Toy
        label="在车身上擦洗"
        p={{x: 320, y: 216}}
        w={469}
        h={144}
        onTap={(p) => {
          if (p) press(selected, p);
          else tryTool(selected);
        }}
        {...washGesture(selected)}
      >
        <rect x="-230" y="-69" width="460" height="138" rx="38" fill="transparent" />
      </Toy>
      {spots.map((pt, i) => (
        <g key={i} transform={at(pt)} data-wash-patch={patches[i]} pointerEvents="none">
          <Mud index={i} patch={patches[i]} />
        </g>
      ))}
      {[0, 1, 2].map((i) => {
        const mixed = patches.slice(i * 4, i * 4 + 4);
        const tool = mixed.some((v) => v === 'mud' || v === 'wet') ? 'sponge' : 'hose';
        return (
          <Toy
            key={i}
            label={`清洗第${i + 1}处车身`}
            p={center(i)}
            w={108}
            h={102}
            onTap={() => {
              if (mixed.every((v) => v === 'clean')) tone?.('bell');
              press(tool, center(i));
            }}
            {...washGesture(selected)}
          >
            <rect x="-51" y="-49" width="102" height="98" fill="transparent" />
          </Toy>
        );
      })}
      <rect x="58" y="307" width="524" height="85" rx="31" fill="#8fbab1" />
      <rect x="58" y="302" width="524" height="84" rx="31" fill="#dceede" stroke="#8ab4a9" strokeWidth="3" />
      <path
        d={`M567 281C606 354 577 395 520 375Q${nozzle.x - 21} 390 ${nozzle.x - 11} ${nozzle.y + 18}`}
        fill="none"
        stroke="#4e9293"
        strokeWidth="10"
        strokeLinecap="round"
      />
      {shiny ? (
        <Toy label="再玩一次泥巴" p={{x: 320, y: 350}} w={161} h={95} hint onTap={again}>
          <ellipse rx="66" ry="22" fill="#947058" />
          <ellipse cx="-10" cy="-4" rx="38" ry="8" fill="#b49068" />
          <path d="M8-19q16-25 21-16 5 7-21 16" fill="#957051" />
        </Toy>
      ) : (
        <g fill="#85aca2" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={294 + i * 25} cy="348" r={4} />
          ))}
        </g>
      )}
      {(['sponge', 'hose'] as const).map((tool) => (
        <Toy
          key={tool}
          label={tool === 'sponge' ? '拿海绵擦泥巴' : '拿花洒冲泡泡'}
          p={rack[tool]}
          w={152}
          h={98}
          slide
          hint={!held && !shiny && (tool === 'sponge' ? dirty : !dirty && foamy)}
          onTap={() => tryTool(tool)}
          {...washGesture(tool)}
        >
          {held?.tool === tool ? (
            <ellipse rx="50" ry="15" fill="#b8d3c8" />
          ) : tool === 'sponge' ? (
            <Sponge />
          ) : (
            <Sprayer />
          )}
        </Toy>
      ))}
      {!held && !shiny && (
        <GestureGuide
          from={dirty ? rack.sponge : rack.hose}
          to={center(
            Math.floor(patches.findIndex((v) => (dirty ? v === 'mud' || v === 'wet' : v === 'foam')) / 4),
          )}
        />
      )}
      {held && (
        <g pointerEvents="none">
          {held.tool === 'hose' && <Jet from={{x: nozzle.x + 28, y: nozzle.y - 6}} to={held.tip} />}
          <g transform={at(toolPos(held.tool))}>{held.tool === 'sponge' ? <Sponge /> : <Sprayer />}</g>
        </g>
      )}
    </>
  );
}
