import {useEffect, useRef, useState, type PointerEvent} from 'react';
import {ArrowBigDown, ArrowBigUp} from 'lucide-react';
import type {Steering, Pedal} from './driving';
import {clamp} from './kit';

export function Driver({input}: {input: Steering}) {
  const [angle, set] = useState(0);
  const [pedal, gear] = useState<Pedal>(0);
  const steering = useRef<number>(undefined);
  const foot = useRef<number>(undefined);
  const turn = (v: number) => {
    set((input.steer = clamp(v, -1, 1)));
  };
  const drive = (v: Pedal) => {
    gear((input.pedal = v));
  };
  const centre = () => {
    steering.current = undefined;
    turn(0);
  };
  const stop = () => {
    foot.current = undefined;
    drive(0);
  };
  useEffect(() => {
    const held = new Set<string>();
    const clear = () => {
      held.clear();
      stop();
      centre();
    };
    function keys(e: KeyboardEvent) {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target instanceof Element && e.target.closest('.valley-access,dialog'))
      )
        return;
      const code = e.key.toLowerCase(),
        value = (
          {
            w: 'up',
            a: 'left',
            s: 'down',
            d: 'right',
            arrowup: 'up',
            arrowdown: 'down',
            arrowleft: 'left',
            arrowright: 'right',
          } as Record<string, string>
        )[code];
      if (!value) return;
      e.preventDefault();
      if (e.type === 'keydown') held.add(value);
      else held.delete(value);
      turn(Number(held.has('right')) - Number(held.has('left')));
      drive((Number(held.has('up')) - Number(held.has('down'))) as Pedal);
    }
    window.addEventListener('keydown', keys);
    window.addEventListener('keyup', keys);
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    return () => {
      input.pedal = 0;
      input.steer = 0;
      window.removeEventListener('keydown', keys);
      window.removeEventListener('keyup', keys);
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
    };
  }, [input]);
  const twist = (e: PointerEvent<HTMLElement>) => {
    if (steering.current !== e.pointerId) return;
    const b = e.currentTarget.getBoundingClientRect();
    turn((e.clientX - b.left - b.width * 0.5) / (b.width * 0.363));
  };
  return (
    <div className="driver" role="group" aria-label="跟车驾驶">
      <div
        className="helm"
        role="slider"
        tabIndex={0}
        aria-label="方向盘"
        aria-valuemin={-100}
        aria-valuemax={100}
        aria-valuenow={Math.round(angle * 100)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          steering.current = e.pointerId;
          twist(e);
        }}
        onPointerMove={twist}
        onLostPointerCapture={(e) => {
          if (steering.current === e.pointerId) centre();
        }}
        onPointerCancel={centre}
        onPointerUp={centre}
      >
        <svg viewBox="0 0 100 100" style={{transform: 'rotate(' + angle * 104 + 'deg)'}} aria-hidden="true">
          <circle cx="50" cy="50" r="42" fill="#102c465c" stroke="#082940" strokeWidth="14" />
          <path d="M9 43L50 51L91 43M50 51V94" stroke="#ffecd1" strokeWidth="12" fill="none" />
          <circle cx="50" cy="50" r="42" fill="none" stroke="#16738a" strokeWidth="10" />
          <circle cx="50" cy="50" r="42" fill="none" stroke="#e9ffed" strokeWidth="3" />
          <path d="M44 9Q50 8 56 9" stroke="#ffbd27" strokeWidth="10" fill="none" />
          <circle cx="50" cy="51" r="19" fill="#ffc327" stroke="#8d471d" strokeWidth="3" />
          <path
            d="M50 37L54 46L64 47L56 54L59 64L50 58L41 64L44 54L36 47L46 46Z"
            fill="#fff9db"
            stroke="#a15313"
            strokeWidth="1.5"
          />
        </svg>
      </div>
      <div className="pedals">
        {([-1, 1] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-label={v === 1 ? '按住前进' : '按住倒车'}
            aria-pressed={pedal === v}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              foot.current = e.pointerId;
              drive(v);
            }}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                drive(v);
              }
            }}
            onKeyUp={(e) => {
              if (e.key === ' ' || e.key === 'Enter') stop();
            }}
            onBlur={() => {
              if (foot.current === undefined) stop();
            }}
            onLostPointerCapture={(e) => {
              if (foot.current === e.pointerId) stop();
            }}
            onPointerUp={(e) => {
              if (foot.current === e.pointerId) stop();
            }}
            onPointerCancel={stop}
          >
            {v === 1 ? <ArrowBigUp /> : <ArrowBigDown />}
          </button>
        ))}
      </div>
    </div>
  );
}
