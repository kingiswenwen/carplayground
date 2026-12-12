import {useState} from 'react';
import {Face, Flag, Friend, Van} from './PaperArt';
import {GestureGuide, Model, Toy, type PlayProps} from './Stage';
import {usePushRail} from './useToyMotion';
import {restoreNumber} from './shelf';
const start = 119,
  stopLine = 185,
  far = 535,
  across = 116;
export function Crossing({id, carId, cue, finish, replayRound, draft, progress}: PlayProps) {
  const parade = id === 'M04',
    goal = parade ? 3 : 1;
  const [clear, setClear] = useState(parade || draft?.initial.clear === true),
    [runs, setRuns] = useState(draft?.initial.parked === true ? goal : 0),
    [waiting, setWait] = useState(false);
  const car = usePushRail(restoreNumber(draft?.initial.carX, start, 80, clear ? far : stopLine)),
    flock = usePushRail(clear ? across : restoreNumber(draft?.initial.flock, 0, 0, across));
  const done = runs >= goal;
  function clearStreet() {
    if (clear) return;
    flock.put(across);
    setClear(true);
    setWait(false);
    draft?.save({flock: across, clear: true});
    progress?.();
    cue('鸭宝宝都到草地上了。轮到小车啦！', 'bell');
  }
  function walk() {
    if (clear) {
      cue('嘎嘎！小鸭在草地上等朋友。', 'pop');
      return;
    }
    cue('嘎嘎，跟着鸭妈妈走。', 'pop');
    flock.go(across, clearStreet);
  }
  function park() {
    if (done) return;
    const n = runs + 1;
    setRuns(n);
    if (n >= goal) {
      draft?.save({parked: true, carX: far});
      finish(parade ? '三辆彩车都开过啦！' : '小鸭过了街，小车也到家啦。');
    } else {
      car.put(start);
      cue('下一辆彩车来了！', 'roll');
    }
  }
  function sendCar() {
    if (done) {
      if (draft) car.go(car.x > (start + far) / 2 ? start : far, () => draft.save({carX: car.live.current}));
      else replayRound();
      return;
    }
    const target = clear ? far : stopLine;
    car.go(target, () => {
      draft?.save({carX: target});
      if (clear) park();
      else {
        setWait(true);
        cue('车停在白线前。请小鸭先走。', 'click');
      }
    });
  }
  const lampLabel = done && !draft ? '迎接下一队' : clear ? '放行小车' : '让小鸭过街';
  return (
    <>
      <path d="M22 239h586v94H22z" fill="#b8b9a0" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`m${251 + i * 32} 244 19 0-29 83h-24z`} fill="#fff4d6" />
      ))}
      <path d="M235 246l-24 78" stroke="#fff6d7" strokeWidth="7" />
      {parade && (
        <g aria-label={`经过了${runs}辆彩车`}>
          <path d="M164 118q120 26 239 0" fill="none" stroke="#9e8262" strokeWidth="3" />
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`m${200 + i * 72} ${124 + (i === 1 ? 6 : 0)}h30l-15 21z`}
              stroke="#fff4cc"
              strokeWidth="2"
              fill={i < runs ? (i === 1 ? '#438d98' : '#de8055') : '#e7e3c6'}
            />
          ))}
        </g>
      )}
      <Flag x={574} y={242} s={0.65} color="#db9a50" />
      <Toy
        p={{x: car.x, y: 275}}
        w={172}
        h={102}
        label="推小车过路口"
        hint={clear && !done}
        slide
        onGrab={car.grab}
        onTap={sendCar}
        onMove={(_, d) => {
          if (done && !draft) return;
          const x = car.move(d.x, 80, clear ? far : stopLine);
          setWait(!clear && x >= stopLine);
        }}
        onDrop={(_, d) => {
          if (done && !draft) return;
          const x = car.move(d.x, 80, clear ? far : stopLine);
          draft?.save({carX: x});
          if (clear && x >= far - 17) {
            car.put(far);
            park();
          } else if (!clear && x >= stopLine) {
            setWait(true);
            cue('轮子停在线前啦。', 'click');
          }
        }}
        onCancel={car.cancel}
      >
        {parade ? <Van s={0.8} color={parade && runs % 2 ? '#438d98' : '#de8055'} /> : <Model carId={carId} w={148}/> }
        {parade && <Flag x={-38} y={-37} s={0.55} color={runs % 2 ? '#438d98' : '#de8055'} />}{' '}
        {waiting && !clear && (
          <g transform="translate(-4 -69)">
            <rect
              x="-31"
              y="-23"
              width="62"
              height="43"
              rx="15"
              fill="#fff7dc"
              stroke="#9da888"
              strokeWidth="2"
            />
            <Face animal="duck" s={0.62} />
          </g>
        )}
      </Toy>
      {!parade && (
        <Toy
          p={{x: 350, y: 327 - flock.x}}
          w={154}
          h={90}
          label="带鸭宝宝过斑马线"
          hint={!clear}
          slide
          onGrab={flock.grab}
          onTap={walk}
          onMove={(_, d) => {
            if (!clear) flock.move(-d.y, 0, across);
          }}
          onDrop={(_, d) => {
            if (clear) return;
            const moved = flock.move(-d.y, 0, across);
            if (moved >= across - 14) clearStreet();
            else draft?.save({flock: moved});
          }}
          onCancel={flock.cancel}
        >
          {[0, 1, 2].map((i) => (
            <Friend key={i} x={-45 + i * 44} y={(i % 2) * 13} animal="duck" s={i === 0 ? 0.75 : 0.55} />
          ))}
        </Toy>
      )}
      <path d="M461 244v-86" stroke="#6e7664" strokeWidth="10" />
      <Toy
        p={{x: 461, y: 148}}
        label={lampLabel}
        w={110}
        h={140}
        onTap={done && !draft ? replayRound : clear ? sendCar : walk}
      >
        <rect
          x="-35"
          y="-54"
          width="70"
          height="115"
          rx="26"
          fill="#405f5a"
          stroke="#fff1c8"
          strokeWidth="4"
        />
        <circle cy="-25" r="20" fill={clear ? '#906d5d' : '#eb9074'} />
        <circle cy="29" r="21" fill={clear ? '#a6d599' : '#668a77'} />
        {clear ? <path d="m-6 18 17 11-17 11z" fill="#365c52" /> : <Face animal="duck" y={-24} s={0.48} />}
      </Toy>
      {!done && (
        <GestureGuide
          from={clear ? {x: car.x, y: 276} : {x: 350, y: 327 - flock.x}}
          to={clear ? {x: far, y: 276} : {x: 350, y: 211}}
        />
      )}
    </>
  );
}
