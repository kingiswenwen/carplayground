import {useRef, useState} from 'react';
import {GroundCar, Toy, type PlayProps} from './Stage';
import {distance, limit, restoreNumber, type Point} from './shelf';

const ponds = [
  {x: 211, y: 134, color: '#db6645'},
  {x: 435, y: 279, color: '#277f9c'},
];
type Mark = Point & {ink: number; angle: number};
type Drawing = {car: Point; marks: Mark[]; ink: number; printed: number};

function restore(data: Record<string, unknown> = {}): Drawing {
  const marks = Array.isArray(data.marks) ? data.marks.slice(-300).filter(m =>
    m && [0, 1].includes(m.ink) && [m.x, m.y, m.angle].every(Number.isFinite)) : [];
  return {
    marks,
    car: {x: restoreNumber(data.x, 100, 90, 550), y: restoreNumber(data.y, 254, 74, 342)},
    ink: data.ink === 0 || data.ink === 1 ? data.ink : -1,
    printed: data.printed === 3 ? 3 : marks.reduce((mask, m) => mask | (1 << m.ink), 0),
  };
}

// Sample the path between events as well, so a fast swipe still picks up the paint.
export function rollInk(start: Drawing, point: Point): Drawing {
  const car = {x: limit(point.x, 90, 550), y: limit(point.y, 74, 342)};
  const dx = car.x - start.car.x, dy = car.y - start.car.y;
  const steps = Math.ceil(distance(start.car, car) / 8);
  const marks = start.marks.slice();
  let {ink, printed} = start;
  for (let i = 1; i <= steps; i++) {
    const p = {x: start.car.x + dx * i / steps, y: start.car.y + dy * i / steps};
    const hit = ponds.findIndex(pond => distance(p, pond) < 51);
    if (hit >= 0) ink = hit;
    else if (ink >= 0 && (!marks.length || distance(marks.at(-1)!, p) >= 10)) {
      marks.push({...p, ink, angle: Math.atan2(dy, dx) * 180 / Math.PI});
      printed |= 1 << ink;
    }
  }
  return {car, marks: marks.slice(-300), ink, printed};
}

export function InkLetter({draft, carId, cue, progress, finish}: PlayProps) {
  const [drawing, show] = useState(() => restore(draft?.initial));
  const current = useRef(drawing), origin = useRef(drawing);
  function move(point: Point) {
    const next = rollInk(current.current, point);
    if (next.ink !== current.current.ink) cue('车轮蘸上颜料啦！', 'splash');
    current.current = next;
    show(next);
  }
  function stop(point: Point) {
    move(point);
    const {marks, car, ink, printed} = current.current;
    draft?.commit?.({...car, ink, marks, printed});
    if (printed === 3 && origin.current.printed !== 3) finish('两色轮印都留在信上啦！');
    else if (printed) progress?.();
    else if (ink >= 0) cue('再开出一点，看看车轮后面。');
  }
  const drive = {
    onGrab: () => {origin.current = current.current;},
    onMove: move,
    onDrop: stop,
    onCancel: () => {current.current = origin.current; show(origin.current);},
  };
  return <>
    <rect x="25" y="32" width="590" height="366" rx="25" fill="#bd9165" />
    <rect x="25" y="24" width="590" height="366" rx="25" fill="#fff6db" />
    <path d="M46 67V46h548v21M46 345v21h548v-21" fill="none" stroke="#e2b98a" strokeWidth="6" strokeDasharray="22 10"/>
    <g pointerEvents="none">{drawing.marks.map((m, i) =>
      <path key={i} data-ink={m.ink} transform={`translate(${m.x} ${m.y}) rotate(${m.angle})`}
        d="M0-16v9M0 7v9" stroke={ponds[m.ink].color} strokeWidth="7" strokeLinecap="round"/>
    )}</g>
    <Toy label="推车写回信" p={{x: 320, y: 205}} w={590} h={365} {...drive}
      onTap={p => stop(!p || distance(p, drawing.car) < 35
        ? drawing.ink < 0 ? ponds[0] : drawing.ink === 0 ? ponds[1] : {x: 535, y: 105}
        : p)}>
      <rect x="-295" y="-182" width="590" height="365" fill="transparent"/>
    </Toy>
    {ponds.map((pond, i) =>
      <Toy key={i} p={pond} w={114} h={110} label={i ? '开过蓝颜料' : '开过红颜料'}
        {...drive} onTap={() => {move(pond); stop({x: i ? 245 : 405, y: pond.y});}}>
        <path d="M-52 2Q-66-34-24-35Q2-58 22-35Q65-30 52 7Q61 38 22 36Q0 59-24 35Q-63 35-52 2Z" fill={pond.color}/>
        <path d="M-36-9q6-12 19-12" fill="none" stroke="white" strokeWidth="7" opacity=".66" strokeLinecap="round"/>
      </Toy>
    )}
    <g pointerEvents="none">
      {drawing.ink >= 0 && <ellipse cx={drawing.car.x} cy={drawing.car.y + 18} rx="53" ry="9" fill={ponds[drawing.ink].color}/>}
      <GroundCar p={drawing.car} carId={carId} w={135}/>
    </g>
  </>;
}
