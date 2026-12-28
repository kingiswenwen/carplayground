import {newSessionId} from '../domain/session-id';
import {narrators} from '../domain/narrators';
import {voiceOptions} from '../domain/voice-lines';
import {key as townKey, loadValue, saveValue} from '../game/valley/trip';
import {db, safely, type Settings} from './storage';

// A touch can be followed by a reload before the IndexedDB transaction commits.
// Both snapshots belong to the namespace reset by parent import/clear.
// Clear the recovery copy after commit. Keep the other for stale tabs.
const key = 'pending-sound';
const shared = 'latest-sound';
export const sharedSoundKey = townKey + '/' + shared;
type Pending = Pick<Settings, 'sound' | 'volume' | 'voice' | 'narrator' | 'fixedVoice'> & {revision: string};
function snapshot(name: string) {
  const pending = loadValue<Pending | null>(name, null);
  if (!pending || typeof pending.revision !== 'string' || typeof pending.sound !== 'boolean' ||
      (pending.volume !== undefined && (!Number.isInteger(pending.volume) || pending.volume < 0 || pending.volume > 100)) ||
      (pending.voice !== undefined && !voiceOptions.includes(pending.voice)) ||
      (pending.narrator !== undefined && !narrators.includes(pending.narrator)) ||
      (pending.fixedVoice !== undefined && typeof pending.fixedVoice !== 'boolean')) return;
  return pending;
}

// Merge a patch against the latest sound fields, even before the storage
// event arrives in a suspended tab. Never copy unrelated fields from storage.
export function latestSound(settings: Settings) {
  const saved = snapshot(shared);
  if (!saved) return settings;
  const {sound, volume, voice, narrator, fixedVoice} = saved;
  return {...settings, sound, volume, voice, narrator, fixedVoice};
}

export function resumeSound(settings: Settings) {
  const pending = snapshot(key);
  if (!pending) return latestSound(settings);
  const {sound, volume, voice, narrator, fixedVoice} = pending;
  const next = {...settings, sound, volume, voice, narrator, fixedVoice};
  void commitSettings(next, pending.revision);
  return next;
}

export function persistSettings(settings: Settings) {
  const {sound, volume, voice, narrator, fixedVoice} = settings;
  const revision = newSessionId();
  const fields = {sound, volume, voice, narrator, fixedVoice, revision};
  saveValue(key, fields);
  saveValue(shared, fields);
  return commitSettings(settings, revision);
}

async function commitSettings(settings: Settings, revision: string) {
  const saved = await safely(() => db.settings.put(settings), undefined, 'settings:write');
  if (saved && loadValue<Pending | null>(key, null)?.revision === revision) saveValue(key, null);
}
