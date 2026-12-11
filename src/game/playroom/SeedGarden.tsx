import {useRef, useState} from 'react';
import {symbolImage} from '../../visual/play-symbols';
import {Tree} from './PaperArt';
import {GestureGuide, Model, Target, Toy, at, type PlayProps} from './Stage';
import {distance, restoreNumber, type Point} from './shelf';
import {usePushRail} from './useToyMotion';

const start = 133;
const gate = 469;
const roadY = 237;
const bagHome = {x: 108, y: 351};
const bench = {x: 523, y: 350};
const canHome = {x: 395, y: 350};
const seedHome = {x: 530, y: 349};
const bedsAt = [{x: 405, y: 126}, {x: 549, y: 126}];
const bedNames = ['圆花圃', '长花圃'];
type Bed = {wet: boolean; seeded: boolean};
type Item = 'bag' | 'water' | 'seeds';
const sprouts = (bed: Bed) => bed.wet && bed.seeded;

function Speck({x, y}: Point) {
  return <ellipse cx={x} cy={y} rx="5" ry="3" transform={`rotate(-24 ${x} ${y})`} fill="#f3d7a5"/>;
}

export function SeedGarden({carId, gentle, cue, finish, progress, draft}: PlayProps) {
  const rail = usePushRail(restoreNumber(draft?.initial.carX, start, start - 25, gate));
  const [bag, setBag] = useState<'ground' | 'car' | 'bench'>(() =>
    draft?.initial.bag === 'car' || draft?.initial.bag === 'bench' ? draft.initial.bag : 'ground');
  const [beds, setBeds] = useState<Bed[]>(() => {
    const saved = draft?.initial.beds;
    return bedsAt.map((_, i) => {
      const bed = Array.isArray(saved) ? saved[i] as Partial<Bed> | undefined : undefined;
      return {wet: bed?.wet === true, seeded: bed?.seeded === true};
    });
  });
  const currentBeds = useRef(beds);
  const [selected, selectBed] = useState<number>();
  const [held, hold] = useState<{item: Item; point: Point}>();
  const trunk = {x: rail.x - 52, y: roadY - 56};
  const atGate = rail.x >= gate - 18;

  function pickBag() {
    rail.stop();
    if (bag === 'ground') {
      setBag('car');
      draft?.save({bag: 'car', carX: rail.live.current});
      cue('背包坐稳啦，推车去花圃。');
    } else if (bag === 'car' && rail.live.current >= gate - 18) {
      setBag('bench');
      draft?.save({bag: 'bench', carX: rail.live.current});
      progress?.();
      cue('背包到了，里面有种子。');
    }
  }

  function tend(bed: number, item: 'water' | 'seeds') {
    const old = currentBeds.current;
    const before = old[bed];
    const prop = item === 'water' ? 'wet' : 'seeded';
    if (before[prop]) return;
    const next = {...before, [prop]: true};
    currentBeds.current = old.map((value, i) => i === bed ? next : value);
    setBeds(currentBeds.current);
    draft?.save({beds: currentBeds.current});
    if (sprouts(next)) {
      if (old.some(sprouts)) cue(`${bedNames[bed]}也冒出小芽了！`, 'bell');
      else finish(`${bedNames[bed]}冒出小芽了，另一块土也能继续玩。`);
    } else if (item === 'water') cue('水落下去，这块土变深了。', 'splash');
    else cue('种子留在土里了，给它喝点水吧。');
  }

  function bedAt(point: Point) {
    const first = distance(point, bedsAt[0]);
    const second = distance(point, bedsAt[1]);
    return Math.min(first, second) <= (gentle ? 81 : 64) ? Number(second < first) : undefined;
  }

  function tapTool(item: 'water' | 'seeds') {
    const prop = item === 'water' ? 'wet' : 'seeded';
    const i = selected ?? beds.findIndex(bed => !bed[prop]);
    if (i >= 0) tend(i, item);
  }

  function dropTool(item: 'water' | 'seeds', point: Point) {
    hold(undefined);
    const i = bedAt(point);
    if (i !== undefined) tend(i, item);
  }

  const bagPoint = bag === 'car' ? trunk : bagHome;
  return <>
    <Tree x={68} y={131} s={.76}/><Tree x={278} y={145} s={.62}/>
    <path d="M-5 249h646" stroke="#859890" strokeWidth="70" aria-hidden="true"/>
    <path d="M0 254h640" stroke="#fbedd1" strokeWidth="5" strokeDasharray="19 17" aria-hidden="true"/>
    <path d="M421 229h100v53H421z" stroke="#fff3ce" strokeWidth="3" strokeDasharray="8 6" fill="#f7da9260" aria-hidden="true"/>
    <path d="M383 303h210v67H383z" fill="#ce9c70" opacity=".68" aria-hidden="true"/>
    <path d="M401 367v12m164-12v12" stroke="#9a7450" strokeWidth="9" aria-hidden="true"/>
    {bedsAt.map((p, i) => <Toy key={i} p={p} w={125} h={110} label={bedNames[i]} onTap={() => selectBed(i)}>
      <g data-garden-bed={i} data-wet={beds[i].wet} data-seeded={beds[i].seeded} data-sprouted={sprouts(beds[i])}>
        <rect x="-62" y="-43" width="124" height="84" rx={i ? 14 : 39} fill="#c1905c"
          stroke={selected === i ? '#fff2bd' : '#8d6e46'} strokeWidth={selected === i ? 7 : 3}/>
        <rect x="-54" y="-36" width="108" height="69" rx={i ? 10 : 34} fill={beds[i].wet ? '#654234' : '#9a694b'}/>
        {beds[i].seeded && [{x: -25, y: 12}, {x: 0, y: -6}, {x: 26, y: 14}].map((dot, j) =>
          sprouts(beds[i]) ? <g className="garden-sprout" key={j} transform={at(dot)}>
            <path d="M0 8V-21m0 13q-18 0-20-14 14 0 20 14m0 0q4-14 19-14Q18-9 0-8" fill={i ? '#82b768' : '#a4c86d'} stroke="#b8dc90" strokeWidth="2"/>
          </g> : <Speck key={j} {...dot}/>)}
      </g>
    </Toy>)}
    <Toy label="推小车去花圃" p={{x: rail.x, y: roadY}} w={183} h={105} slide onGrab={rail.grab}
      onTap={() => rail.go(atGate ? start : gate, () => draft?.save({carX: rail.live.current}))}
      onMove={(_, d) => rail.move(d.x, start - 25, gate)}
      onDrop={(_, d) => draft?.save({carX: rail.move(d.x, start - 25, gate)})} onCancel={rail.cancel}>
      <Model carId={carId} w={182}/>
    </Toy>
    {bag !== 'bench' && <>
      <g pointerEvents="none"><Target p={bag === 'car' && atGate ? bench : trunk} w={86} h={53}/></g>
      <Toy label={bag === 'car' ? '拿下车上的种子背包' : '拿起种子背包'} p={held?.item === 'bag' ? held.point : bagPoint}
        w={104} h={102} slide onGrab={rail.stop} onTap={pickBag}
        onMove={point => hold({item: 'bag', point})} onCancel={() => hold(undefined)}
        onDrop={point => {
          hold(undefined);
          if (distance(point, bag === 'ground' ? trunk : bench) <= (gentle ? 86 : 67)) pickBag();
        }}>
        <image href={symbolImage('bag')} x="-42" y="-43" width="84" height="86"/>
      </Toy>
    </>}
    {bag === 'bench' && <>
      <Toy label="拿水壶浇花圃" p={held?.item === 'water' ? held.point : canHome}
        w={106} h={112} slide onTap={() => tapTool('water')}
        onMove={point => {
          hold({item: 'water', point});
          const i = bedAt(point);
          if (i !== undefined && distance(point, bedsAt[i]) < 51) tend(i, 'water');
        }} onCancel={() => hold(undefined)}
        onDrop={point => dropTool('water', point)}>
        <path d="M-31-20q-21-12-26 14 2 15 25 8m50-15 28-22 9 7-30 31" fill="none" stroke="#469da0" strokeWidth="10"/>
        <rect x="-35" y="-29" width="64" height="59" rx="18" fill="#66b6ba" stroke="#3e7d80" strokeWidth="4"/>
        <path d="M-18-14h30" stroke="#c2e7d8" strokeWidth="5" strokeLinecap="round"/>
        {held?.item === 'water' && bedAt(held.point) !== undefined &&
          <path d="M48-24l4 10m-9 2 4 11m8-3 4 11" stroke="#bbeceb" strokeWidth="5" strokeLinecap="round"/>}
      </Toy>
      <Toy label="拿种子放进花圃" p={held?.item === 'seeds' ? held.point : seedHome}
        w={100} h={106} slide onTap={() => tapTool('seeds')}
        onMove={point => hold({item: 'seeds', point})} onCancel={() => hold(undefined)}
        onDrop={point => dropTool('seeds', point)}>
        <path d="M-27-35h54v68h-54z" fill="#f5de9b" stroke="#b38458" strokeWidth="4"/>
        <path d="M-25-24h50M-25 21h50" stroke="#d9a96e" strokeWidth="4"/>
        <ellipse cx="-8" cy="1" rx="7" ry="4" fill="#986745"/><ellipse cx="11" cy="7" rx="6" ry="3" fill="#986745"/>
      </Toy>
    </>}
    {!held && bag !== 'bench' && (!beds.some(sprouts)) && <GestureGuide
      from={bag === 'car' && !atGate ? {x: rail.x, y: roadY} : bagPoint}
      to={bag === 'ground' ? trunk : atGate ? bench : {x: gate, y: roadY}}/>}
    {!held && bag === 'bench' && !beds.some(sprouts) && <GestureGuide from={seedHome} to={bedsAt[0]}/>}
  </>;
}
