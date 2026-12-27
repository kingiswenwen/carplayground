import {supersedesCue} from '../domain/scene-voice';
import type {SpokenCue} from '../domain/discovery';
import {useEffect, useRef} from 'react';
import {audio} from '../services/audio';

// A drag can cross several positions in one breath. Keep only the latest
// update, with priority for a change in what the player can do. Explicit replay always wins.
export function useSpokenClue(cue: SpokenCue | undefined, enabled: boolean) {
  const queue = useRef<{epoch: number; busy: boolean; current?: SpokenCue; next?: SpokenCue}>({
    epoch: 0,
    busy: false,
  });
  function stop() {
    queue.current = {epoch: queue.current.epoch + 1, busy: false};
    audio.stop();
  }
  async function read(key: SpokenCue, manual: boolean) {
    if (queue.current.busy && queue.current.current !== key && supersedesCue(key)) stop();
    const q = queue.current;
    if (q.busy) {
      q.next = key === q.current ? undefined : key;
      return;
    }
    q.busy = true;
    q.current = key;
    try {
      const id = 'talk-' + key;
      await (manual ? audio.playRequested(id) : audio.play(id));
    } finally {
      if (q.epoch === queue.current.epoch) {
        q.busy = false;
        q.current = undefined;
        const follow = q.next;
        q.next = undefined;
        if (follow && enabled && !document.hidden) void read(follow, false);
      }
    }
  }
  useEffect(() => {
    function hide() {
      if (document.hidden) stop();
    }
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      stop();
    };
  }, []);
  useEffect(() => {
    if (!enabled) return;
    return stop;
  }, [enabled]);
  const delayed = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (!enabled || !cue) return;
    queue.current.next = undefined;
    if (supersedesCue(cue)) {
      void read(cue, false);
      return;
    }
    delayed.current = setTimeout(() => void read(cue, false), 230);
    return () => clearTimeout(delayed.current);
  }, [enabled, cue]);
  return () => {
    clearTimeout(delayed.current);
    const repeat = queue.current.current !== cue;
    stop();
    if (cue && repeat) void read(cue, true);
  };
}
