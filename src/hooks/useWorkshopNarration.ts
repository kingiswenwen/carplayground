import {useCallback, useEffect, useRef, useState} from 'react';
import {audio} from '../services/audio';

// Let the current sentence finish while the player keeps moving. If several
// steps happen during it, only the latest one still applies.
export function useWorkshopNarration(clip: string, autoplay: boolean, followStage = false) {
  const [listeningId, setListeningId] = useState<string>();
  const playing = useRef<string | undefined>(undefined);
  const pending = useRef<string | undefined>(undefined);
  const stopped = useRef(false);
  const generation = useRef(0);

  const play = useCallback(async function play(id: string, requested: boolean) {
    const token = ++generation.current;
    playing.current = id;
    setListeningId(id);
    await (requested ? audio.playRequested(id) : audio.play(id));
    if (token !== generation.current) return;
    playing.current = undefined;
    setListeningId(undefined);
    const next = pending.current;
    pending.current = undefined;
    if (next && next !== id && !document.hidden) void play(next, false);
  }, []);

  useEffect(() => {
    pending.current = undefined;
    // Undoable scenes can return to an earlier state mid-sentence.
    if (followStage && playing.current && playing.current !== clip) {
      generation.current++;
      playing.current = undefined;
      setListeningId(undefined);
      audio.stop();
    }
    if (!autoplay || stopped.current) return;
    if (playing.current) pending.current = clip;
    else void play(clip, false);
  }, [clip, autoplay, play, followStage]);

  useEffect(() => () => {
    generation.current++;
    playing.current = undefined;
    pending.current = undefined;
    audio.stop();
  }, []);

  function toggle(requestedClip = clip) {
    if (playing.current === requestedClip) {
      stopped.current = true;
      generation.current++;
      playing.current = undefined;
      pending.current = undefined;
      audio.stop();
      setListeningId(undefined);
    } else {
      stopped.current = false;
      pending.current = undefined;
      void play(requestedClip, true);
    }
  }
  return {listeningId, listening: !!listeningId, toggle};
}
