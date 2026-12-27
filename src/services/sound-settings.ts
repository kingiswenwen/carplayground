import {newSessionId} from '../domain/session-id';
import {narrators} from '../domain/narrators';
import {voiceOptions} from '../domain/voice-lines';
import {loadValue, saveValue} from '../game/valley/trip';
import {db, safely, type Settings} from './storage';

// A touch can be followed by a reload before the IndexedDB transaction commits.
// Keep only the pending sound selection in the namespace reset by parent import/clear.
const key = 'pending-sound';
type Pending = Pick<Settings, 'sound' | 'voice' | 'narrator' | 'fixedVoice'> & {revision: string};
export function resumeSound(settings: Settings) {
  const pending = loadValue<Pending | null>(key, null);
  if (!pending || typeof pending.revision !== 'string' || typeof pending.sound !== 'boolean' ||
      (pending.voice !== undefined && !voiceOptions.includes(pending.voice)) ||
      (pending.narrator !== undefined && !narrators.includes(pending.narrator)) ||
      (pending.fixedVoice !== undefined && typeof pending.fixedVoice !== 'boolean')) return settings;
  const {sound, voice, narrator, fixedVoice} = pending;
  const next = {...settings, sound, voice, narrator, fixedVoice};
  void commitSettings(next, pending.revision);
  return next;
}

export function persistSettings(settings: Settings) {
  const {sound, voice, narrator, fixedVoice} = settings;
  const revision = newSessionId();
  saveValue(key, {sound, voice, narrator, fixedVoice, revision});
  return commitSettings(settings, revision);
}

async function commitSettings(settings: Settings, revision: string) {
  const saved = await safely(() => db.settings.put(settings), undefined, 'settings:write');
  if (saved && loadValue<Pending | null>(key, null)?.revision === revision) saveValue(key, null);
}
