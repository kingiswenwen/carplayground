import {gameVolume} from '../../services/audio';
import file from './assets/toys.mp3';
// Offsets into a recorded foley sheet. The original preferences also apply to
// the diorama. No background player and no audio until the first gesture.
const effects: Record<string, [number, number, number]> = {
  tap: [0, 0.152, 0.29],
  snap: [1.461, 0.423, 0.39],
  roll: [4.64, 0.455, 0.19],
  crank: [4.64, 1.11, 0.29],
  boat: [7.661, 0.603, 0.41],
  rub: [7.672, 0.556, 0.211],
  water: [7.704, 0.562, 0.333],
  spring: [10.455, 0.345, 0.427],
  wood: [13.466, 0.323, 0.279],
  stop: [13.467, 0.293, 0.401],
};
export class Foley {
  private session?: AudioContext;
  private clip?: Promise<AudioBuffer>;
  private active = new Set<AudioBufferSourceNode>();
  private last = 0;
  private quiet = true;
  private finished = false;
  start = () => {
    if (this.session || this.finished || this.quiet || typeof AudioContext === 'undefined') return;
    try {
      const context = (this.session = new AudioContext());
      this.clip = fetch(file)
        .then((r) => r.arrayBuffer())
        .then((bytes) => context.decodeAudioData(bytes));
      this.clip.catch(() => {});
    } catch {}
  };
  enable = (on: boolean) => {
    this.quiet = !on;
    if (!on) this.stop();
  };
  play = (name: string) => {
    if (this.finished || this.quiet || document.hidden || !effects[name]) return;
    const clock = performance.now();
    if (clock - this.last < 91 && name !== 'snap') return;
    this.last = clock;
    this.start();
    const session = this.session;
    if (!session || session.state === 'closed') return;
    if (session.state === 'suspended') void session.resume().catch(() => {});
    const [offset, duration, volume] = effects[name];
    void this.clip
      ?.then((blob) => {
        if (
          this.finished ||
          this.quiet ||
          document.hidden ||
          performance.now() - clock > 415 ||
          this.active.size > 4
        )
          return;
        const source = session.createBufferSource(),
          gain = session.createGain();
        source.buffer = blob;
        gain.gain.value = volume * gameVolume();
        source.connect(gain);
        gain.connect(session.destination);
        this.active.add(source);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
          this.active.delete(source);
        };
        source.start(0, offset, duration);
      })
      .catch(() => {});
  };
  stop = () => {
    for (const source of this.active)
      try {
        source.stop();
      } catch {}
    this.active.clear();
  };
  dispose = () => {
    this.stop();
    this.finished = true;
    if (this.session) void this.session.close().catch(() => {});
  };
}
