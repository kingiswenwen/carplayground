import {useCallback, useEffect, useRef, useState} from 'react';
import {limit} from './shelf';

// Tap-to-travel uses the same position as dragging. Re-grabbing, leaving the page or
// hiding the tab interrupts travel without running its arrival callback later.
export function useToyGlide() {
  const frame = useRef<number | undefined>(undefined);
  const stop = useCallback(() => {
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    frame.current = undefined;
  }, []);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', hide);
    };
  }, [stop]);
  function run(ms: number, step: (fraction: number) => void, arrive?: () => void) {
    stop();
    if (document.hidden) return;
    if (ms < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      step(1);
      arrive?.();
      return;
    }
    const start = performance.now();
    const tick = (time: number) => {
      const t = limit((time - start) / ms, 0, 1);
      step(t * t * (3 - 2 * t));
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else {
        frame.current = undefined;
        arrive?.();
      }
    };
    frame.current = requestAnimationFrame(tick);
  }
  return {stop, run};
}
export function usePushRail(start: number) {
  const [x, setX] = useState(start);
  const live = useRef(start),
    origin = useRef(start);
  const glide = useToyGlide();
  const put = (n: number) => {
    live.current = n;
    setX(n);
  };
  function grab() {
    glide.stop();
    origin.current = live.current;
  }
  function move(dx: number, min: number, max: number) {
    const n = limit(origin.current + dx, min, max);
    put(n);
    return n;
  }
  function go(n: number, arrive?: () => void) {
    const a = live.current;
    glide.run(
      Math.abs(n - a) < 1 ? 0 : 240 + Math.min(650, Math.abs(n - a) * 1.55),
      (t) => put(a + (n - a) * t),
      arrive,
    );
  }
  function cancel() {
    glide.stop();
    put(origin.current);
  }
  return {x, live, put, grab, move, go, cancel, stop: glide.stop};
}
