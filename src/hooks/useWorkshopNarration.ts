import {useCallback, useEffect, useRef, useState} from 'react';
import {audio} from '../services/audio';

// Let the current sentence finish while the player keeps moving. If several
// steps happen during it, only the latest one still applies.
export function useWorkshopNarration(clip: string, autoplay: boolean) {
  const [listening, setListening] = useState(false);
  const playing = useRef<string | undefined>(undefined);
  const pending = useRef<string | undefined>(undefined);
  const stopped = useRef(false);
  const generation = useRef(0);

  const play = useCallback(async function play(id: string, requested: boolean) {
    const token = ++generation.current;
    playing.current = id;
    setListening(true);
    await (requested ? audio.playRequested(id) : audio.play(id));
    if (token !== generation.current) return;
    playing.current = undefined;
    setListening(false);
    const next = pending.current;
    pending.current = undefined;
    if (next && next !== id && !document.hidden) void play(next, false);
  }, []);

  useEffect(() => {
    pending.current = undefined;
    if (!autoplay || stopped.current) return;
    if (playing.current) pending.current = clip;
    else void play(clip, false);
  }, [clip, autoplay, play]);

  useEffect(() => () => {
    generation.current++;
    playing.current = undefined;
    pending.current = undefined;
    audio.stop();
  }, []);

  function toggle() {
    if (playing.current) {
      stopped.current = true;
      generation.current++;
      playing.current = undefined;
      pending.current = undefined;
      audio.stop();
      setListening(false);
    } else {
      stopped.current = false;
      void play(clip, true);
    }
  }
  return {listening, toggle};
}
