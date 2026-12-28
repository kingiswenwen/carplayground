import {useRef, useState} from 'react';
import {Volume2, VolumeX, Pause, Play} from 'lucide-react';
import {audio} from '../services/audio';
import type {Settings} from '../services/storage';
import {narrators, narratorFor, nameOf, type Narrator} from '../domain/narrators';
import './voice-picker.css';

export type VoiceProps = {settings: Settings; change: (patch: Partial<Settings>) => void};

export function VoicePicker({settings, change, hideSound}: VoiceProps & {hideSound?:boolean}) {
  const current = narratorFor(settings);
  const [sample, sampling] = useState<Narrator>();
  const epoch = useRef(0);
  async function preview(speaker: Narrator) {
    const take = ++epoch.current;
    if (sample === speaker) {
      sampling(undefined);
      audio.stop();
      return;
    }
    change({narrator: speaker});
    if (!settings.sound) {
      sampling(undefined);
      return;
    }
    sampling(speaker);
    try {
      await audio.playRequested('talk-preview');
    } finally {
      if (take === epoch.current) sampling(undefined);
    }
  }
  return (
    <div className="town-voices" role="group" aria-label="选择并试听讲述人">
      {narrators.map((speaker) => (
        <button
          type="button"
          key={speaker}
          aria-pressed={current === speaker}
          aria-label={nameOf[speaker]}
          title={(settings.sound ? '试听' : '静音选择') + nameOf[speaker]}
          onClick={() => void preview(speaker)}
        >
          {sample === speaker ? <Pause size={17} /> : settings.sound ? <Play size={17} /> : current === speaker ? <span aria-hidden="true">✓</span> : null}
          {nameOf[speaker]}
        </button>
      ))}
      {hideSound && <label className="town-volume">音量
        <input type="range" min="0" max="100" step="5" aria-label="音量"
          value={settings.volume ?? 100} onChange={e => change({volume: e.currentTarget.valueAsNumber})}/>
        <output>{settings.volume ?? 100}%</output>
      </label>}
      {!hideSound && <button className="voices-sound"
        type="button"
        aria-label={settings.sound ? '关闭声音' : '开启声音'}
        title="朗读和音效"
        aria-pressed={settings.sound}
        onClick={() => {
          audio.stop();
          change({sound: !settings.sound});
        }}
      >
        {settings.sound ? <Volume2 size={17} /> : <VolumeX size={17} />}声音{settings.sound ? '开' : '关'}
      </button>}
    </div>
  );
}
