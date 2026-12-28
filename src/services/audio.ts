import {narratorFor, type Narrator} from '../domain/narrators';
import {cancelLabel, labelFinished, recordedLabel, speakLabel} from './town-speech';
import {Howl, Howler} from 'howler';
import {assetUrl} from '../domain/content';
import {voiceAssetId, type Voice} from '../domain/voice-lines';

// Resolve synchronously during the tap. Only the chosen island downloads.
const islandFiles = import.meta.glob<string>('../assets/talk/island-*.mp3', {
  eager: true, query: '?url', import: 'default',
});

function resolveVoice(id: string) {
  if (id.startsWith('talk-')) {
    const clip = id.slice(5) + '-' + narrator;
    if (!/^[A-Za-z0-9_-]+$/.test(clip)) return;
    if (import.meta.env.DEV) return './src/assets/talk/' + clip + '.mp3';
    return import('./talk-catalog').then((pack) => pack.talkUrl(clip));
  }
  const clip = voiceAssetId(id, voice);
  return /^vehicle-name-CAR\d+$/.test(clip)
    ? assetUrl(clip)
    : import('./voice-catalog').then((pack) => pack.voiceUrl(clip));
}

let enabled = false;
let level = 1;
export const gameVolume = () => level;
let previewing = false;
let voice: Voice = 'female';
let narrator: Narrator = narratorFor({voice});
let current: Howl | undefined;
let settleCurrent: ((success: boolean) => void) | undefined;
let generation = 0;
let error = '';
const listeners = new Set<() => void>();
function report(message: string) {
  error = message;
  listeners.forEach((fn) => fn());
}
type ClipFeedback = {onPlay: () => void; onError: () => void};
async function playSequence(
  ids: string[],
  requested = false,
  feedback?: ClipFeedback,
  onStart?: (i: number) => void,
) {
  audio.stop();
  if (!enabled || document.hidden) {
    if (requested && !enabled) report('声音已关，请先开启声音');
    return;
  }
  const token = generation;
  if (requested) cancelLabel();
  const preceding = labelFinished();
  if (preceding) await preceding;
  if (requested) {
    Howler.volume(level);
    void Howler.ctx?.resume().catch(() => {});
  }
  for (const [index, id] of ids.entries()) {
    if (token !== generation || !enabled) return;
    let url: string | undefined;
    try {
      const clip = resolveVoice(id);
      url = typeof clip === 'string' ? clip : await clip;
    } catch {
      if (token === generation) {
        if (feedback) feedback.onError();
        else report('声音暂时没播放，再点一次试试。');
      }
      return;
    }
    if (token !== generation || document.hidden) return;
    if (!url) {
      if (feedback) feedback.onError();
      else report('这段声音暂时没找到。');
      return;
    }
    const success = await new Promise<boolean>((resolve) => {
      const settle = (success: boolean) => {
        if (settleCurrent === settle) settleCurrent = undefined;
        resolve(success);
      };
      settleCurrent = settle;
      const fail = (message: string) => {
        if (token === generation) {
          if (feedback) feedback.onError();
          else report(message);
        }
        settle(false);
      };
      const clip = new Howl({
        src: [url],
        volume: 0.85,
        preload: true,
        onplay: () => {
          if (token === generation) {
            feedback?.onPlay();
            onStart?.(index);
          }
        },
        onend: () => settle(true),
        onstop: () => settle(false),
        onloaderror: () => fail('声音还没到，点“重听”再试一次。'),
        onplayerror: () => fail('声音暂时没播放，点“重听”再试一次。'),
      });
      current = clip;
      void Howler.ctx?.resume().catch(() => fail('声音暂时没播放，点“重听”再试一次。'));
      clip.play();
    });
    if (token !== generation) return;
    const clip = current;
    current = undefined;
    clip?.unload();
    if (!success) break;
  }
}
export const audio = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getError: () => error,
  setVoice(value: Voice, selected?: Narrator) {
    const speaker = narratorFor({voice: value, narrator: selected});
    if (voice === value && narrator === speaker) return;
    narrator = speaker;
    voice = value;
    this.stop();
  },
  setVolume(percent: number) {
    level = Math.max(0, Math.min(100, percent)) / 100;
    Howler.volume(level);
    if (level === 0) cancelLabel();
  },
  setEnabled(value: boolean, unlock = false) {
    enabled = value;
    if (value && error) report('');
    if (!value) {
      cancelLabel();
      this.stop();
      return;
    }
    if (!unlock) return;
    // Initialize/resume in the original click handler, before hash navigation
    // or async loading can leave Safari's user-gesture task.
    Howler.volume(level);
    const token = generation;
    void Howler.ctx?.resume().catch(() => {
      if (enabled && token === generation) report('点“重听”再开启声音。');
    });
  },
  stop() {
    previewing = false;
    generation++;
    // Howler queues stop during loading; unloading need not emit onstop.
    // Settle our queue explicitly before destroying the pending clip.
    settleCurrent?.(false);
    settleCurrent = undefined;
    const clip = current;
    current = undefined;
    clip?.stop();
    clip?.unload();
    report('');
  },
  island(id: string, text: string) {
    if (!enabled || !level || document.hidden) return;
    this.stop();
    this.prepareRequested();
    const url = islandFiles['../assets/talk/island-' + id + '-' + narrator + '.mp3'];
    if (url) recordedLabel(text, level, url);
    else speakLabel(text, level);
  },
  label(text: string) {
    if (!enabled || document.hidden) return;
    this.stop();
    if (level > 0) speakLabel(text, level);
  },
  prepareRequested() {
    if (!enabled) return;
    const token = generation;
    Howler.volume(level);
    void Howler.ctx?.resume().catch(() => {
      if (token === generation) report('声音暂时没播放，点“重听”再试一次。');
    });
  },
  play(...ids: string[]) {
    if (previewing) return Promise.resolve();
    return playSequence(ids);
  },
  playRequested(...ids: string[]) {
    const pending = playSequence(ids, true);
    if (ids[0] !== 'talk-preview') return pending;
    // An automatic story effect may run while the selected voice bundle is loading.
    const token = generation;
    previewing = true;
    return pending.finally(() => {
      if (token === generation) previewing = false;
    });
  },
  readPages(ids: string[], onStart: (i: number) => void) {
    return playSequence(ids, true, undefined, onStart);
  },
  playRequestedClip(id: string, feedback: ClipFeedback) {
    return playSequence([id], true, feedback);
  },
};
