import {useId} from 'react';
import {symbolImage} from '../../visual/play-symbols';
import {stationInfo, type Station, type ToyId} from './shelf';

const outline = '#304e4b';
export function Wheel({x = 0, y = 0, r = 16}: {x?: number; y?: number; r?: number}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#344848" />
      <circle r={r * 0.63} fill="#fcdeb0" />
      <circle r={r * 0.31} fill="#7a8c7f" />
      <path
        d={`M ${-r * 0.42} ${-r * 0.65} l ${r * 0.24} ${-r * 0.1}`}
        stroke="#71827b"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </g>
  );
}
export function Face({
  animal = 'rabbit',
  x = 0,
  y = 0,
  s = 1,
}: {
  animal?: 'rabbit' | 'bear' | 'duck';
  x?: number;
  y?: number;
  s?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {animal === 'duck' ? (
        <>
          <ellipse cy="2" rx="24" ry="22" fill="#ffda69" />
          <path d="M13 1q28-5 24 4-8 8-24 7" fill="#e38145" />
          <circle cx="10" cy="-4" r="2.6" fill={outline} />
          <path d="M-7-16q-12-15-1-12l7 8" fill="#ffda69" />
        </>
      ) : (
        <>
          {animal === 'rabbit' ? (
            <>
              <g transform="rotate(-12 -10 -17)">
                <rect x="-16" y="-65" width="14" height="49" rx="8" fill="#fff2d6" />
                <rect x="-12" y="-58" width="5" height="28" rx="3" fill="#eba892" />
              </g>
              <g transform="rotate(9 8 -20)">
                <rect x="4" y="-65" width="14" height="49" rx="8" fill="#fff2d6" />
                <rect x="8" y="-58" width="5" height="28" rx="3" fill="#eba892" />
              </g>
            </>
          ) : (
            <>
              {[-18, 18].map((x) => (
                <g key={x}>
                  <circle cx={x} cy="-20" r="12" fill="#ac7148" />
                  <circle cx={x} cy="-20" r="7" fill="#e1a277" />
                </g>
              ))}
            </>
          )}
          <ellipse rx="28" ry="25" fill={animal === 'rabbit' ? '#fff2d6' : '#bb8258'} />
          <ellipse cy="7" rx="13" ry="10" fill={animal === 'rabbit' ? '#fff2d6' : '#f4d5a2'} />
          {[-9, 9].map((x) => (
            <circle key={x} cx={x} cy="-3" r="2.6" fill={outline} />
          ))}
          <path d="M-4 3q4-3 8 0l-4 4z" fill={outline} />
          <path d="M0 7q-2 5-5 2m5-2q2 5 5 2" stroke={outline} strokeWidth="1.5" fill="none" />
          <ellipse cx="-18" cy="5" rx="5" ry="3" fill="#ea9c85" />
        </>
      )}
    </g>
  );
}
export function Friend({
  animal = 'bear',
  x = 0,
  y = 0,
  s = 1,
  wave = false,
}: {
  animal?: 'bear' | 'rabbit' | 'duck';
  x?: number;
  y?: number;
  s?: number;
  wave?: boolean;
}) {
  const fur = animal === 'rabbit' ? '#fff2d6' : animal === 'duck' ? '#ffda69' : '#b88058';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cy="39" rx="30" ry="5" fill="#3d5849" opacity=".16" />
      {animal === 'duck' ? (
        <>
          <path
            d="m-9 27-5 10h12m13-10-4 10h11"
            stroke="#d18246"
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path d="M-26 12q29-20 47 1 9 19-20 20-29 2-37-18z" fill={fur} />
          <ellipse cx="-5" cy="17" rx="14" ry="6" fill="#eebc52" />
          <Face x={11} y={-5} s={0.8} animal="duck" />
        </>
      ) : (
        <>
          <ellipse cx="-13" cy="35" rx="10" ry="6" fill={fur} />
          <ellipse cx="12" cy="35" rx="10" ry="6" fill={fur} />
          <path d="M-19 8q19-10 38 0l5 23q-21 12-47 0z" fill="#6a9b8c" />
          <path d="m-10 11 11 11 11-11" fill="#e8bf65" />
          <ellipse cx="-23" cy="19" rx="6" ry="11" fill={fur} />
          <g transform="translate(21 16)">
            <g className={wave ? 'toy-wave' : ''}>
              <path d="M0 7q-3-7 5-20" fill="none" stroke={fur} strokeWidth="10" strokeLinecap="round" />
            </g>
          </g>
          <Face y={-9} animal={animal} />
        </>
      )}
    </g>
  );
}
export function Van({
  x = 0,
  y = 0,
  s = 1,
  color = '#e56c48',
  animal = 'rabbit',
  luggage = false,
  wheels = true,
}: {
  x?: number;
  y?: number;
  s?: number;
  color?: string;
  animal?: 'rabbit' | 'bear' | null;
  luggage?: boolean;
  wheels?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="1" cy="40" rx="100" ry="8" fill="#334e4e" opacity=".14" />
      <path
        d="M-91 13l3-48q1-16 19-17l83-1q15 0 23 12l21 30 25 6q13 3 14 18l-1 15q-1 8-12 8H-80q-17 0-16-14z"
        fill={color}
      />
      <path d="M-84-32q0-9 9-9h46v33h-56zm68-9h26q10 0 16 10L42-8h-58z" fill="#c9e9dc" />
      <path d="M-75-37h12l-18 23h-4v-10zm63 2h10l-12 17v-14" fill="#eff5d8" opacity=".85" />
      {animal && <g transform="translate(8 -16) scale(.48)">
        <Face animal={animal} />
      </g>}
      <path d="M-92 1h162v8H-93z" fill="#ffe2a6" />
      <path d="M-21-42h1v65h-2zM49-4l2 24" fill="none" stroke={outline} opacity=".3" strokeWidth="2" />
      <rect x="-12" y="-3" width="10" height="3" rx="1.5" fill={outline} />
      <rect x="80" y="2" width="12" height="8" rx="3" fill="#fff1b4" />
      <rect x="-97" y="20" width="17" height="7" rx="3" fill="#f7d8ae" />
      <rect x="78" y="20" width="21" height="7" rx="3" fill="#f7d8ae" />
      {wheels && (
        <>
          <Wheel x={-59} y={29} r={19} />
          <Wheel x={57} y={29} r={19} />
        </>
      )}
      {luggage && (
        <g>
          <path d="M-77-52h81" stroke={outline} strokeWidth="4" strokeLinecap="round" />
          <rect x="-67" y="-76" width="49" height="22" rx="5" fill="#e4ac51" />
          <path d="M-56-75v20m24-20v20" stroke="#986c48" strokeWidth="5" />
          <rect x="-17" y="-68" width="23" height="14" rx="5" fill="#739a85" />
        </g>
      )}
    </g>
  );
}
export function Tree({x, y, s = 1, color = '#649a7f'}: {x: number; y: number; s?: number; color?: string}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-4 3l1-57h7l2 57z" fill="#926e4c" />
      <path
        d="M-29-45q-6-13 5-21-3-23 12-26 1-19 17-19 13 0 15 16 17 2 15 19 14 9 8 23-3 13-22 13h-30q-15 0-20-5"
        fill={color}
      />
      <path
        d="M1-38v-42m1 23 12-13m-13 21-11-11"
        stroke="#426d5f"
        strokeWidth="3"
        fill="none"
        opacity=".56"
        strokeLinecap="round"
      />
    </g>
  );
}
export function Spark({x, y, s = 1, color = '#ffdf72'}: {x: number; y: number; s?: number; color?: string}) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0-12Q2-2 11 0 2 2 0 12-2 2-11 0-2-2 0-12Z"
      fill={color}
    />
  );
}
export function Plank({color = '#d99356', w = 74}: {color?: string; w?: number}) {
  return (
    <g>
      <rect x={-w / 2} y="-17" width={w} height="36" rx="6" fill="#845e42" />
      <rect x={-w / 2} y="-20" width={w} height="33" rx="6" fill={color} />
      <path
        d={`M${-w * 0.32} -7q12-5 26-1m-16 9 17-1`}
        stroke="#fff5c6"
        opacity=".55"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      {[-1, 1].map((n) => (
        <circle key={n} cx={n * (w / 2 - 7)} cy="4" r="2.5" fill="#805d47" />
      ))}
    </g>
  );
}
export function Bubble({x, y, r = 14}: {x: number; y: number; r?: number}) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#e9fffa" fillOpacity=".78" stroke="#6eafbd" strokeWidth="2" />
      <path
        d={`M${x - r * 0.58} ${y - r * 0.12}q1 ${-r * 0.45} ${r * 0.47} ${-r * 0.5}`}
        stroke="white"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}
export function Sky({station}: {station: Station}) {
  const night = station === 'light',
    sand = station === 'ramp',
    work = ['garage', 'wheels', 'wash'].includes(station);
  return (
    <g aria-hidden="true">
      <rect width="640" height="420" fill={stationInfo[station].sky} />
      {night ? (
        <>
          <circle cx="522" cy="65" r="35" fill="#ffe69b" />
          <circle cx="537" cy="54" r="32" fill={stationInfo.light.sky} />
          {Array.from({length: 20}, (_, i) => (
            <Spark
              key={i}
              x={16 + ((i * 79) % 615)}
              y={23 + ((i * 53) % 147)}
              s={i % 4 === 0 ? 0.45 : 0.18}
              color="#ece2ac"
            />
          ))}
        </>
      ) : (
        <>
          <circle cx="535" cy="64" r="36" fill="#fff0ad" />
          {[
            [92, 65, 1],
            [404, 41, 0.78],
            [600, 115, 0.6],
          ].map(([x, y, s]) => (
            <path
              key={x}
              transform={`translate(${x} ${y}) scale(${s})`}
              d="M-45 6q0-15 17-15 4-20 24-14 16-16 34 7 19 0 17 19z"
              fill="#fff8dc"
              opacity=".88"
            />
          ))}
        </>
      )}
      <path
        d="M0 185Q90 96 198 163T385 146q96-65 255 12v119H0z"
        fill={night ? '#566980' : sand ? '#dda875' : '#93bca1'}
      />
      <path
        d="M0 191q113-50 223-6t235-4q93-38 182-22v139H0z"
        fill={night ? '#486871' : sand ? '#bc9468' : '#78a38b'}
      />
      {[
        [25, 225, 0.7],
        [92, 210, 0.42],
        [396, 189, 0.34],
        [589, 215, 0.68],
        [638, 216, 0.51],
      ].map(([x, y, s]) => (
        <Tree key={x} {...{x, y, s}} color={night ? '#3b5968' : sand ? '#8e9971' : '#5d927b'} />
      ))}
      <path
        d="M0 218q107-11 221 3t215-7q103-11 204 0v206H0z"
        fill={night ? '#607575' : sand ? '#e9be85' : work ? '#d5cba7' : '#bfd29b'}
      />
      <path d="M0 264q161-15 302-2t338-3v85H0z" fill={night ? '#808788' : work ? '#e7d9bd' : '#e7ce9e'} />
      <path
        d="M0 342q180-11 316-2t324-3"
        fill="none"
        stroke={night ? '#a2a498' : '#eddaaf'}
        strokeWidth="5"
      />
      {Array.from({length: 26}, (_, i) => {
        const x = (24 + i * 89) % 637,
          y = 355 + ((i * 31) % 59);
        return (
          <path
            key={i}
            d={`M${x} ${y}l-3-6m4 6 3-8`}
            stroke={night ? '#465e62' : '#829a72'}
            strokeWidth="2.5"
            opacity=".55"
            fill="none"
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
}
export function CreekBank() {
  return (
    <g>
      <path d="M230 207q40 30 8 60t-28 63q20 49-100 90h345q74-44 4-83t-36-77q29-33-15-51z" fill="#79bdb5" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <path
          key={i}
          d={`M${234 + ((i * 47) % 150)} ${252 + ((i * 39) % 153)}q14 6 31-1`}
          fill="none"
          stroke="#d1e8cc"
          opacity=".8"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}
export function Flag({x, y, color = '#e66748', s = 1}: {x: number; y: number; color?: string; s?: number}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0v-84" stroke="#775f48" strokeWidth="6" strokeLinecap="round" />
      <path d="M2-82q13-8 24 0t24-1l-6 26q-13 6-24-1t-18-1z" fill={color} />
      <circle cy="-85" r="5" fill="#ffe2a0" />
    </g>
  );
}
export function Cabin({x, y, color = '#d77b51', s = 1}: {x: number; y: number; color?: string; s?: number}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-53" y="-60" width="106" height="65" rx="4" fill="#ffe7b4" />
      <path d="M-63-57l14-38h90l23 38z" fill={color} />
      <path d="M-60-58H60" stroke="#8a6d55" strokeWidth="5" />
      <path d="M-31 5v-35q0-19 30-19t30 19V5" fill="#617362" />
      <rect x="-22" y="-86" width="42" height="19" rx="7" fill="#ffefc7" />
      <circle cy="-77" r="5" fill={color} />
    </g>
  );
}
export function Gift({color = '#e99953'}: {color?: string}) {
  return (
    <g>
      <rect x="-27" y="-16" width="54" height="39" rx="4" fill={color} />
      <rect x="-31" y="-22" width="62" height="12" rx="3" fill={color} />
      <rect x="-5" y="-22" width="10" height="45" fill="#fff1b9" />
      <path
        d="M0-22q-29 0-21-12 8-10 21 12 8-21 18-14 11 10-18 14"
        fill="none"
        stroke="#ffefb9"
        strokeWidth="5"
      />
    </g>
  );
}
const coverProps: Partial<Record<ToyId, string>> = {
  T02: 'cube',
  H02: 'plank',
  A01: 'camera',
  C01: 'flower',
  D01: 'signal',
  D02: 'parking',
  D03: 'tool',
  T01: 'tool',
  L03: 'moon',
  P01: 'flag',
  E01: 'flag',
};
export function Cover({station, hero = false, toy}: {station: Station; hero?: boolean; toy?: ToyId}) {
  const id = useId();
  return (
    <svg
      className="motor-cover"
      aria-hidden="true"
      viewBox={hero ? '0 0 640 400' : '60 75 520 280'}
      preserveAspectRatio="xMidYMid slice"
    >
      <Sky station={toy === 'L03' ? 'light' : station} />
      {toy === 'M02' ? (
        <>
          {[0, 1, 2].map((i) => (
            <rect
              key={i}
              x={107 + i * 147}
              y="222"
              width="128"
              height="66"
              rx="10"
              fill="none"
              stroke="#fff7d7"
              strokeWidth="7"
            />
          ))}
          <Van x={320} y={233} s={0.66} />
          <g transform="translate(173 179) rotate(-24)">
            <rect x="-38" y="-16" width="76" height="28" rx="8" fill="#fff2ca" />
            <path d="M32-2h12v22H0v27" stroke="#8a7456" strokeWidth="7" fill="none" />
          </g>
        </>
      ) : toy === 'M01' || toy === 'M04' ? (
        <>
          {[0, 1, 2].slice(0, toy === 'M01' ? 2 : 3).map((i) => (
            <g
              key={i}
              transform={`translate(${toy === 'M01' ? 196 + i * 235 : 156 + i * 155} ${246 - (i % 2) * 33}) scale(${i === 1 && toy === 'M01' ? -0.85 : 0.8} .8)`}
            >
              <Van color={i === 1 ? '#4b9299' : '#e0845e'} />
              <Flag x={-51} y={-53} s={0.62} color={i === 1 ? '#4b9299' : '#e0845e'} />
            </g>
          ))}
        </>
      ) : station === 'bridge' ? (
        <>
          <CreekBank />
          <path d="M146 273q155-28 325-3" fill="none" stroke="#895d40" strokeWidth="19" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <g key={i} transform={`translate(${170 + i * 44} ${270 - Math.sin((i / 6) * Math.PI) * 14})`}>
              <Plank w={45} color={['#f7b851', '#d9895c', '#caa475'][i % 3]} />
            </g>
          ))}
          <Flag x={491} y={245} />
          <Van x={298} y={202} s={1.25} luggage />
          <Friend x={529} y={238} s={0.83} wave />
        </>
      ) : station === 'wash' ? (
        <>
          <rect x="120" y="115" width="400" height="166" rx="40" fill="#4b9393" />
          <rect x="138" y="140" width="364" height="135" rx="26" fill="#9fcebc" />
          <path d="M143 137h352" stroke="#ffcf70" strokeWidth="12" strokeLinecap="round" />
          <Van x={324} y={236} s={1.22} color="#e97c51" />
          {[
            [180, 215, 23],
            [214, 170, 15],
            [378, 180, 18],
            [435, 218, 24],
            [465, 183, 11],
          ].map(([x, y, r]) => (
            <Bubble key={x} {...{x, y, r}} />
          ))}
        </>
      ) : station === 'ramp' ? (
        <>
          <path d="M56 292q125-9 222-85v87z" fill="#cc8955" />
          <path d="M54 289q127-10 224-85" stroke="#fff0bd" fill="none" strokeWidth="11" />
          <g transform="rotate(-13 356 173)">
            <Van x={356} y={173} color="#36888b" />
          </g>
          <Flag x={502} y={291} s={0.85} />
        </>
      ) : station === 'light' ? (
        <>
          <path d="M260 228 529 117v151z" fill="#ffe7a0" opacity=".6" />
          <Face x={467} y={207} animal="bear" />
          <Van x={203} y={237} s={0.92} color="#65a4aa" />
          {[0, 1, 2, 3].map((i) => (
            <Spark key={i} x={330 + i * 38} y={164 + (i % 2) * 80} s={0.42} />
          ))}
        </>
      ) : station === 'studio' ? (
        <>
          <rect x="82" y="102" width="482" height="222" rx="10" fill="#fff0d2" />
          <path
            d="M106 236q110 93 180-20t106-15"
            stroke="#e68265"
            strokeWidth="17"
            strokeDasharray="7 6"
            fill="none"
          />
          <Van x={386} y={186} color="#e0ad45" />
          <Spark x={174} y={163} s={1.8} color="#6ba09c" />
        </>
      ) : station === 'tow' ? (
        <>
          <ellipse cx="445" cy="275" rx="92" ry="20" fill="#9e7b5a" />
          <path d="M227 255q45 20 118 1" stroke="#876c49" fill="none" strokeWidth="6" />
          <Van x={175} y={238} s={0.84} color="#448c95" luggage />
          <Van x={420} y={250} s={0.8} color="#e6a447" animal="bear" />
        </>
      ) : station === 'crossing' ? (
        <>
          <path d="M258 244h74l7 15h-82zm-6 27h94l8 17H245zm-9 30h119l10 19H232z" fill="#fff2c8" />
          <Van x={169} y={222} s={0.8} />
          {[0, 1, 2].map((i) => (
            <Friend key={i} x={330 + i * 53} y={220 + (i % 2) * 28} animal="duck" s={0.7} />
          ))}
        </>
      ) : station === 'garage' ? (
        <>
          <Cabin x={420} y={263} s={1.55} color={toy === 'L03' ? '#7c9b91' : '#d77b51'} />
          <Van x={218} y={255} s={toy === 'M03' ? 1.27 : 1} color={toy === 'D02' ? '#e6ae54' : '#d77b51'} />
        </>
      ) : station === 'wheels' ? (
        <>
          <Van x={290} y={221} color="#df9f3c" s={1.25} wheels={false} />
          <Wheel x={213} y={265} r={34} />
          <Wheel x={421} y={282} r={35} />
        </>
      ) : (
        <>
          <Van x={286} y={225} s={1.23} luggage color="#599781" />
          <g transform="translate(463 249)">
            {toy === 'E02' ? (
              <Friend animal="rabbit" />
            ) : toy === 'C02' ? (
              <Gift />
            ) : (
              <image
                href={symbolImage(
                  toy === 'S03' ? 'umbrella' : toy === 'L01' ? 'water' : toy === 'C03' ? 'dinosaur' : 'bag',
                )}
                x="-51"
                y="-51"
                width="102"
                height="102"
              />
            )}
          </g>
          <Friend x={148} y={238} animal="bear" s={0.85} />
        </>
      )}
      {toy === 'T03' && (
        <g transform="translate(474 136)">
          <path d="M0 14q-31 43 6 60" fill="none" stroke="#fff3c3" strokeWidth="3" />
          <path d="m0-30 34 24-33 36-32-31z" fill="#df775d" />
          <path d="m0-30 1 60 33-36z" fill="#edc063" />
        </g>
      )}
      {toy && coverProps[toy] && (
        <image x="106" y="119" width="81" height="81" href={symbolImage(coverProps[toy]!)} />
      )}
      <defs>
        <pattern id={id} width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".7" fill="#375440" opacity=".17" />
        </pattern>
      </defs>
      <rect width="640" height="420" fill={`url(#${id})`} pointerEvents="none" />
    </svg>
  );
}
export function Stamp({index, color}: {index: number; color: string}) {
  return index === 0 ? (
    <path d="m0-24 7 15 16 2-12 12 3 16L0 14l-15 8 3-17-12-12 17-2z" fill={color} />
  ) : index === 1 ? (
    <g>
      <path d="M-20 18q-8-40 43-40 1 42-43 40" fill={color} />
      <path d="m-19 17 29-27" stroke="#fff1c8" strokeWidth="3" />
    </g>
  ) : (
    <g>
      {[0, 60, 120, 180, 240, 300].map((n) => (
        <ellipse key={n} transform={`rotate(${n})`} cy="-13" rx="8" ry="12" fill={color} />
      ))}
      <circle r="8" fill="#ffe293" />
    </g>
  );
}
