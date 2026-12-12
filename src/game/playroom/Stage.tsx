import {useRef, type ReactNode, type CSSProperties, type PointerEvent as PE} from 'react';
import {assetUrl, getCar} from '../../domain/content';
import type {Mark} from '../../services/storage';
import {distance, type Point, type ToyId} from './shelf';
import {Van} from './PaperArt';
import {gestureSlop} from './handling';

export type Beat = 'pop' | 'splash' | 'roll' | 'bell' | 'click' | 'low' | 'middle' | 'high';
export type ToyDraft = {initial: Record<string, unknown>; save: (change: Record<string, unknown>) => void};
export type PlayProps = {
  progress?: () => void;
  draft?: ToyDraft;
  id: ToyId;
  carId: string;
  gentle: boolean;
  cue: (message: string, beat?: Beat) => void;
  finish: (message: string) => void;
  tone?: (beat: Beat) => void;
  saveArt?: (marks: Mark[], poster: boolean) => void;
  changedArt?: () => void;
  round: number;
  replayRound: () => void;
};
export const at = (p: Point) => `translate(${p.x} ${p.y})`;
export function localPoint(e: PE<SVGElement>): Point {
  const svg = e.currentTarget.ownerSVGElement!;
  const m = svg.getScreenCTM();
  return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : {x: 0, y: 0};
}
export function Hint({x = 0, y = 0, drag = false}: {x?: number; y?: number; drag?: boolean}) {
  return (
    <g transform={`translate(${x} ${y})`} className="toy-hint" pointerEvents="none" aria-hidden="true">
      <g className={drag ? 'toy-hand slide' : 'toy-hand'}>
        <path
          d="M-8 3v-17q0-7 6-7t6 7v13l1-5q3-5 7-1l3 3q4-4 8 1l5 6q3 5 0 11l-7 13H1L-14 13q-5-7-2-10 3-4 8 0z"
          fill="#fff9e8"
          stroke="#5e564b"
          strokeWidth="2.7"
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
}
// A demonstration is its own decorative layer. It cannot fire an action, change progress or intercept a touch.
export function GestureGuide({from, to}: {from: Point; to: Point}) {
  return (
    <g
      className="toy-demo"
      aria-hidden="true"
      pointerEvents="none"
      style={{'--guide-dx': `${to.x - from.x}px`, '--guide-dy': `${to.y - from.y}px`} as CSSProperties}
    >
      <path
        d={`M${from.x} ${from.y}L${to.x} ${to.y}`}
        stroke="#496b62"
        strokeWidth="5"
        strokeDasharray="2 11"
        strokeLinecap="round"
        opacity=".68"
      />
      <circle cx={to.x} cy={to.y} r="18" stroke="#fff6c9" strokeWidth="4" fill="none" />
      <g transform={at(from)}>
        <g className="toy-demo-travel">
          <Hint y={12} />
        </g>
      </g>
    </g>
  );
}
// Every movable object can also be activated by tap, Enter or Space. Drag coordinates
// are always in the fixed illustration, not CSS pixels (including rotated phones).
export function Toy({
  p,
  label,
  children,
  w = 90,
  h = 90,
  hint = false,
  slide = false,
  onTap,
  onGrab,
  onMove,
  onDrop,
  onCancel,
  className = '',
}: {
  p: Point;
  label: string;
  children: ReactNode;
  w?: number;
  h?: number;
  hint?: boolean;
  slide?: boolean;
  onTap: (point?: Point) => void;
  onGrab?: () => void;
  onMove?: (point: Point, delta: Point) => void;
  onDrop?: (point: Point, delta: Point) => void;
  onCancel?: () => void;
  className?: string;
}) {
  const drag = useRef<{id: number; start: Point; screen: Point; moved: boolean} | undefined>(undefined),
    skip = useRef(false);
  function end(e: PE<SVGGElement>, cancel: boolean) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    drag.current = undefined;
    // Own the pointer release; mobile browsers may omit click after a small drift.
    // Keep click for assistive technology, but never perform the same pointer turn twice.
    skip.current = true;
    if (cancel) {
      onCancel?.();
      return;
    }
    const end = localPoint(e);
    const moved =
      g.moved ||
      distance(g.screen, {x: e.clientX, y: e.clientY}) > gestureSlop(e.pointerType, !!(onMove || onDrop));
    if (moved) onDrop?.(end, {x: end.x - g.start.x, y: end.y - g.start.y});
    else onTap(end);
  }
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      transform={at(p)}
      className={`toy-hit ${className}`}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          onTap();
        }
      }}
      onClick={(e) => {
        if (skip.current && e.detail !== 0) {
          skip.current = false;
          return;
        }
        const m = e.currentTarget.ownerSVGElement?.getScreenCTM();
        onTap(e.detail && m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : undefined);
      }}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        skip.current = false;
        drag.current = {
          id: e.pointerId,
          start: localPoint(e),
          screen: {x: e.clientX, y: e.clientY},
          moved: false,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        onGrab?.();
      }}
      onPointerMove={(e) => {
        const g = drag.current;
        if (!g || g.id !== e.pointerId) return;
        const pt = localPoint(e);
        g.moved ||=
          distance(g.screen, {x: e.clientX, y: e.clientY}) > gestureSlop(e.pointerType, !!(onMove || onDrop));
        if (g.moved) onMove?.(pt, {x: pt.x - g.start.x, y: pt.y - g.start.y});
      }}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onLostPointerCapture={(e) => {
        if (drag.current) end(e, true);
      }}
    >
      <rect className="toy-focus" x={-w / 2} y={-h / 2} width={w} height={h} rx="22" fill="transparent" />
      {children}
      {hint && <Hint x={Math.min(w * 0.31, 45)} y={Math.min(h * 0.26, 28)} drag={slide} />}
    </g>
  );
}
export function Model({carId, w = 200}: {carId: string; w?: number}) {
  const id = getCar(carId)?.game?.side;
  return id ? (
    <image
      href={assetUrl(id)}
      x={-w / 2}
      y={-w * 0.27}
      width={w}
      height={w * 0.54}
      preserveAspectRatio="xMidYMid meet"
      pointerEvents="none"
    />
  ) : (
    <Van s={w / 200} />
  );
}
export function Badge({
  symbol = 'arrow',
  color = '#387e70',
  r = 34,
}: {
  symbol?: 'arrow' | 'camera' | 'hook' | 'rain' | 'turn';
  color?: string;
  r?: number;
}) {
  return (
    <g>
      <circle cy="3" r={r} fill="#5f634b" opacity=".5" />
      <circle r={r} fill={color} stroke="#fff2ca" strokeWidth="4" />
      {symbol === 'arrow' ? (
        <path d="M-8-13 13 0-8 13z" fill="#fff3ce" />
      ) : symbol === 'camera' ? (
        <g fill="#fff2ca">
          <rect x="-19" y="-11" width="38" height="26" rx="5" />
          <rect x="-10" y="-16" width="16" height="8" rx="2" />
          <circle r="8" fill={color} />
        </g>
      ) : symbol === 'hook' ? (
        <path
          d="M1-18v12q0 6 7 9 8 5 1 13-13 11-21-4"
          fill="none"
          stroke="#fff2ca"
          strokeWidth="6"
          strokeLinecap="round"
        />
      ) : symbol === 'turn' ? (
        <path
          d="M14 1A15 15 0 1 1-4-13m0-5 9 6-11 4"
          fill="none"
          stroke="#fff2ca"
          strokeWidth="4"
          strokeLinecap="round"
        />
      ) : (
        <path d="M0-20q-26 31-4 36 25 3 4-36" fill="#e3f6ea" />
      )}
    </g>
  );
}
export function Target({p, w = 100, h = 68}: {p: Point; w?: number; h?: number}) {
  return (
    <rect
      x={p.x - w / 2}
      y={p.y - h / 2}
      width={w}
      height={h}
      rx="14"
      fill="#fff3ca"
      fillOpacity=".4"
      stroke="#fff6d9"
      strokeWidth="4"
      strokeDasharray="8 6"
    />
  );
}
export function Dash({from, to}: {from: Point; to: Point}) {
  return (
    <path
      d={`M${from.x} ${from.y}Q${from.x} ${to.y} ${to.x} ${to.y}`}
      fill="none"
      stroke="#fff7d3"
      opacity=".88"
      strokeDasharray="5 10"
      strokeLinecap="round"
      strokeWidth="5"
      pointerEvents="none"
    />
  );
}
export function GroundCar({p, carId, w = 200}: {p: Point; carId: string; w?: number}) {
  return (
    <g transform={at(p)}>
      <ellipse cy={w * 0.16} rx={w * 0.43} ry={w * 0.035} fill="#3d5849" opacity=".18" />
      <Model carId={carId} w={w} />
    </g>
  );
}
export function Confetti() {
  return (
    <g aria-hidden="true" pointerEvents="none" className="toy-confetti">
      {Array.from({length: 20}, (_, i) => (
        <g
          key={i}
          transform={`translate(${24 + ((i * 97) % 590)} ${39 + ((i * 79) % 226)}) rotate(${i * 31})`}
        >
          <rect width="8" height="15" rx="3" fill={['#dc6e56', '#ffdc78', '#fff2ce', '#579d9a'][i % 4]} />
        </g>
      ))}
    </g>
  );
}
