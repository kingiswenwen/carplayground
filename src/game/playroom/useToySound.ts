import {gameVolume} from '../../services/audio';
import {useEffect, useRef} from 'react';
import type {Beat} from './Stage';
// Short, locally synthesized toy sounds; no network and no sound before an action.
const notes: Record<Beat, number[]> = {
  pop: [480, 630],
  splash: [730, 460, 820],
  roll: [130, 172, 220],
  bell: [523, 659, 784],
  click: [290, 420],
  low: [392],
  middle: [494],
  high: [587],
};
export function useToySound(enabled: boolean) {
  const active = useRef(enabled);
  active.current = enabled; // A ride already in flight also obeys a newly pressed mute button.
  const ctx = useRef<AudioContext | null>(null),
    last = useRef(0);
  useEffect(() => {
    function stop() {
      if (ctx.current) {
        void ctx.current.close().catch(() => {});
        ctx.current = null;
      }
    }
    function hidden() {
      if (document.hidden) stop();
    }
    if (!enabled) stop();
    document.addEventListener('visibilitychange', hidden);
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      stop();
    };
  }, [enabled]);
  return (beat: Beat) => {
    if (
      !active.current || gameVolume() === 0 ||
      document.hidden ||
      typeof AudioContext === 'undefined' ||
      performance.now() - last.current < 70
    )
      return;
    last.current = performance.now();
    try {
      const c = (ctx.current ??= new AudioContext());
      if (c.state === 'suspended') void c.resume().catch(() => {});
      notes[beat].forEach((freq, i) => {
        const t = c.currentTime + i * 0.065,
          o = c.createOscillator(),
          g = c.createGain();
        o.type = beat === 'roll' ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(freq, t);
        o.frequency.exponentialRampToValueAtTime(freq * (beat === 'splash' ? 0.72 : 1.08), t + 0.11);
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(0.065 * gameVolume(), t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
        o.connect(g);
        g.connect(c.destination);
        o.start(t);
        o.stop(t + 0.18);
        o.onended = () => {
          o.disconnect();
          g.disconnect();
        };
      });
    } catch {
      /* Picture feedback works without an audio device. */
    }
  };
}
