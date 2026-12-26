import {useId} from 'react';

// Draw the four characters as sign painter's strokes. Every layer shares the
// same centre lines, so the lettering survives both tiny phones and big tablets.
const glyphs = [
  'M8 9l9 7M6 37l11 5M8 78l13-20M44 5L29 26M40 14H84M39 31H78M32 49H70Q69 76 80 79Q84 81 87 70',
  'M8 17H81M39 5L16 44H77M49 32V81M6 62H84',
  'M45 7V69Q46 82 26 77M19 33Q17 47 6 61M69 32Q80 46 84 61',
  'M16 3L5 25M14 14H26M9 31H25M6 49H26M17 32V76L27 68M36 10H82M57 0L55 22M40 63V23H77V63M40 36H77M40 50H77M32 64H86M49 70L35 80M67 70L83 79',
];
const pose = [
  'translate(89 38) rotate(-7 41 38)',
  'translate(192 21) rotate(-2 40 41)',
  'translate(296 20) rotate(4 45 33)',
  'translate(394 32) rotate(7 45 42)',
];

export function Insignia() {
  const id = useId().replace(/[^a-z0-9]/gi, '');
  const url = (s: string) => 'url(#' + id + s + ')';
  const layer = (dy: number, width: number, a: string, b = a) => (
    <g transform={'translate(0 ' + dy + ')'}>
      {glyphs.map((d, i) => (
        <path
          key={i}
          d={d}
          transform={pose[i]}
          stroke={i < 2 ? a : b}
          strokeWidth={i === 3 ? width - 4 : width}
        />
      ))}
    </g>
  );
  return (
    <svg
      className="harbour-logo"
      role="img"
      aria-label="汽车小镇"
      viewBox="0 0 570 163"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id={id + 'sun'} x2="0" y2="1">
          <stop stopColor="#ffffb9" />
          <stop offset=".32" stopColor="#ffef62" />
          <stop offset="1" stopColor="#ffab0d" />
        </linearGradient>
        <linearGradient id={id + 'sky'} x2="0" y2="1">
          <stop stopColor="white" />
          <stop offset=".47" stopColor="#fffef9" />
          <stop offset="1" stopColor="#acecff" />
        </linearGradient>
        <pattern
          id={id + 'check'}
          width="26"
          height="26"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-21)"
        >
          <path fill="#fff9dc" d="M0 0H26V26H0Z" />
          <path fill="#164567" d="M0 0H13V13H0ZM13 13H26V26H13Z" />
        </pattern>
      </defs>
      {[-1, 1].map((s) => (
        <g key={s} transform={s < 0 ? 'translate(570 0) scale(-1 1)' : ''}>
          <path
            d="M98 74Q76 46 53 43T12 29Q35 59 20 84Q44 99 54 96Q82 90 89 108"
            stroke="#ffffff"
            strokeWidth="10"
            fill={url('check')}
          />
          <path
            d="M98 74Q76 46 53 43T12 29Q35 59 20 84Q44 99 54 96Q82 90 89 108"
            stroke="#144160"
            strokeWidth="4"
            fill={url('check')}
          />
          <path d="M39 111L54 108M48 124L67 118" stroke="#fffbcb" strokeWidth="7" />
        </g>
      ))}
      {layer(8, 45, '#fffefa')}
      {layer(2, 45, '#fffefa')}
      {layer(10, 34, '#102e51')}
      {layer(2, 33, '#134365')}
      {layer(5, 13, '#bf481a', '#138fbb')}
      {layer(3, 13, '#f47a1b', '#49bdd6')}
      {layer(-1, 13, '#fffce5', '#f8ffff')}
      {layer(0, 12, url('sun'), url('sky'))}
      <path
        d="M218 131Q285 114 351 131L308 137L285 150L261 137Z"
        fill="#f14927"
        strokeWidth="6"
        stroke="#fffefa"
      />
      <path
        d="M285 112L292 124L307 127L295 137L298 151L285 144L272 151L275 137L264 127L279 124Z"
        fill={url('sun')}
        strokeWidth="4"
        stroke="#853e21"
      />
    </svg>
  );
}

export function Token({kind}: {kind: 'cars' | 'map' | 'go' | 'dice' | 'house' | 'book'}) {
  const id = useId().replace(/[^a-z0-9]/gi, '');
  return (
    <svg
      className={'town-token token-' + kind}
      viewBox="0 0 88 88"
      aria-hidden="true"
      strokeWidth="3.2"
      strokeLinejoin="round"
      strokeLinecap="round"
      stroke="#153e56"
    >
      <defs>
        <linearGradient id={id + 'g'} x2="0" y2="1">
          <stop stopColor="#fffaca" />
          <stop offset="1" stopColor="#ffb417" />
        </linearGradient>
        <linearGradient id={id + 'm'} x2="0" y2="1">
          <stop stopColor="white" />
          <stop offset="1" stopColor="#ade6fb" />
        </linearGradient>
        <linearGradient id={id + 'p'} x2="0" y2="1">
          <stop stopColor="#ff8450" />
          <stop offset="1" stopColor="#e03522" />
        </linearGradient>
      </defs>
      {kind === 'go' ? (
        <>
          <path
            d="M24 23Q24 11 36 17L73 39Q84 47 74 54L36 77Q24 83 24 70Z"
            fill="#bb4d0a"
            stroke="#ad4609"
            strokeWidth="5"
          />
          <path
            d="M24 19Q24 7 36 13L73 36Q84 43 74 50L36 72Q24 78 24 65Z"
            fill="white"
            stroke="#cc6507"
            strokeWidth="3"
          />
          <path d="M29 64L70 40Q78 43 71 47L35 68Q29 71 29 64" fill="#ffebbd" stroke="none" />
        </>
      ) : kind === 'cars' || kind === 'house' ? (
        <>
          <path d="M13 33L44 12L75 33V71H13Z" fill={'url(#' + id + 'g)'} />
          <path
            d="M7 31L40 8Q44 4 49 8L81 31Q87 43 73 41L44 20L13 41Q1 42 7 31Z"
            fill={'url(#' + id + 'p)'}
          />
          <path d="M14 31L43 11L52 17" fill="none" stroke="#ffbe74" />
          {kind === 'cars' ? (
            <>
              <path d="M23 71V43Q23 38 29 38H59Q66 38 66 43V71" fill="#1d5871" />
              <rect x="20" y="61" width="12" height="17" rx="4" fill="#243642" />
              <rect x="56" y="61" width="12" height="17" rx="4" fill="#243642" />
              <path
                d="M21 57L27 46Q29 42 35 42H53Q60 42 62 46L68 57Q73 60 71 69H17Q15 61 21 57Z"
                fill={'url(#' + id + 'p)'}
              />
              <path d="M29 55L33 46H55L59 55Z" fill="#9fecff" strokeWidth="2" />
              <g fill="#fffcca" strokeWidth="1.6">
                <circle cx="25" cy="62" r="4" />
                <circle cx="63" cy="62" r="4" />
              </g>
              <path d="M38 63Q44 67 50 63" fill="none" strokeWidth="2.5" />
            </>
          ) : (
            <path d="M32 71V52C32 35 56 35 56 52V71" fill="#069698" />
          )}
        </>
      ) : kind === 'map' ? (
        <>
          <path d="M8 28L32 19L56 28L78 18L83 67L58 78L32 69L6 77Z" fill="#fffbd9" />
          <path d="M12 32L31 25V64L11 71Z" fill="#74cd66" stroke="none" />
          <path d="M32 25L56 33L58 72L32 64Z" fill="#3cb287" stroke="none" />
          <path d="M57 34L74 25L78 63L59 72Z" fill="#92da57" stroke="none" />
          <path d="M14 58Q25 40 36 53T58 56L75 43" stroke="#fff3ce" strokeWidth="6" fill="none" />
          <path d="M47 56Q13 26 33 12Q46 1 59 11Q81 27 47 56Z" fill={'url(#' + id + 'p)'} />
          <circle cx="46.5" cy="25" r="8" fill="white" stroke="#bf381d" />
        </>
      ) : kind === 'dice' ? (
        <g transform="rotate(13 44 44)">
          <path d="M11 25L42 9L76 25V62L44 79L11 62Z" fill={'url(#' + id + 'm)'} />
          <path d="M44 42L76 25V62L44 79Z" fill="#4ba9d2" />
          <path d="M11 25L44 42L76 25L42 9Z" fill="white" />
          <g fill="#195378" stroke="none">
            <circle cx="21" cy="41" r="4" />
            <circle cx="34" cy="62" r="4" />
            <circle cx="55" cy="47" r="4" />
            <circle cx="67" cy="41" r="4" />
            <circle cx="55" cy="62" r="4" />
            <circle cx="67" cy="55" r="4" />
          </g>
          <ellipse cx="43" cy="25" rx="8" ry="5" fill="#ef4f2a" stroke="none" />
        </g>
      ) : (
        <>
          <path d="M7 22Q25 17 44 26Q60 17 81 22V71Q66 67 44 76Q22 66 7 71Z" fill="#f36a36" />
          <path d="M12 16Q25 12 44 21Q61 12 76 16V62Q60 61 44 69Q26 60 12 62Z" fill="#fffbdb" />
          <path d="M44 21V67" stroke="#c28a54" />
          <path d="M20 32L36 35M20 41L35 45M20 50L34 53" stroke="#eb6935" />
          <path d="M52 49L53 34L61 27L69 34V49Z" fill="#3ecbaa" />
        </>
      )}
    </svg>
  );
}
