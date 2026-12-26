import type {Voice} from './voice-lines';
import carLines from '../../content/vehicle-talk.json' with {type: 'json'};

export const narrators = ['Serena', 'Vivian', 'Uncle_fu'] as const;
export type Narrator = (typeof narrators)[number];
export const nameOf: Record<Narrator, string> = {
  Serena: '暖暖',
  Vivian: '薇薇',
  Uncle_fu: '福叔叔',
};
type VoiceSettings = {narrator?: Narrator; voice?: Voice; fixedVoice?: boolean};

// Older saves had only a preferred male or female voice.
export function narratorFor({narrator, voice}: VoiceSettings) {
  return narrator && narrators.includes(narrator) ? narrator : voice === 'male' ? 'Uncle_fu' : 'Serena';
}

// Classic mode has two recordings per line. The user can also pin either
// original voice in the showroom without changing the story narrator.
export function classicVoiceFor(settings: VoiceSettings): Voice {
  if (settings.fixedVoice) return settings.voice ?? 'female';
  return narratorFor(settings) === 'Uncle_fu' ? 'male' : 'female';
}

export function vehicleClip(id: string, useNarrator: boolean) {
  // Future catalogue additions can still use their own bundled recording
  // while the corresponding three narrated takes are being prepared.
  return useNarrator && Object.hasOwn(carLines, id) ? 'talk-' + id : id;
}
