import {readFileSync} from 'node:fs';
import {afterEach, beforeEach, expect, vi} from 'vitest';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Kit} from '../src/game/valley/kit';
import {World, type Callbacks, type Renderer} from '../src/game/valley/world';
import {readTrip, type LocationId} from '../src/game/valley/trip';

// Drive real Three.js scenes with the shipped models, without a GPU. These
// tests check the game state and available actions, not the resulting pixels.
beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => store.get(name) ?? null,
    setItem: (name: string, data: string) => store.set(name, data),
    removeItem: (name: string) => store.delete(name),
  });
  vi.stubGlobal('document', {createElement: () => ({
    getContext: () => ({
      drawImage() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {}, ellipse() {},
      save() {}, restore() {}, translate() {}, rotate() {}, roundRect() {}, fillRect() {}, arc() {},
      closePath() {}, bezierCurveTo() {}, setLineDash() {}, strokeRect() {}, clearRect() {},
    }),
    dataset: {}, style: {}, append() {}, setAttribute() {}, replaceChildren() {}, toDataURL: () => '',
  })});
  vi.stubGlobal('devicePixelRatio', 1);
  vi.stubGlobal('matchMedia', () => ({matches: true}));
  vi.stubGlobal('cancelAnimationFrame', () => {});
});
afterEach(() => vi.unstubAllGlobals());

const load = async (name: string) => {
  const bytes = readFileSync('src/game/valley/assets/' + name + '.glb');
  return (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')).scene;
};

export async function scene(id: LocationId, build: (w: World) => unknown, challenge = true) {
  const img = {width: 1024, height: 1024} as HTMLImageElement;
  const kit = new Kit(img, img, await load('pickup'), await load('harbour'), await load('transit'), false, true);
  // Keep the transforms without batching thousands of static props for a GPU.
  kit.bake = root => root.updateWorldMatrix(true, true);
  const renderer = {
    weak: true, env: {}, gpu: {
      getSize: () => ({x: 400, y: 800}), getPixelRatio: () => 1, setDrawingBufferSize() {},
      domElement: {clientWidth: 400, clientHeight: 800}, shadowMap: {}, renderLists: {dispose() {}},
    },
  } as unknown as Renderer;
  const cb: Callbacks = {
    mission: vi.fn(), done: vi.fn(), coach: vi.fn(), ring: vi.fn(), clues: vi.fn(), say: vi.fn(),
    washPhase: vi.fn(), visit: vi.fn(), bridgeReady: vi.fn(), go: vi.fn(), save: vi.fn(async () => true),
    dirty: vi.fn(), pause: vi.fn(), trials: vi.fn(), error: vi.fn(),
  };
  const w = new World(renderer, kit, id, readTrip(), document.createElement('div'), cb, false, '', false, challenge);
  await build(w);
  w.setCamera(true);
  const wait = (seconds: number) => {
    for (let n = 0; n < seconds * 20; n++) {
      w.time += 0.05;
      for (const timer of w.timers) if (timer.at <= w.time) {
        w.timers.delete(timer);
        timer.fn();
      }
      for (const tick of w.ticks) tick(w.time, 0.05);
      w.setCamera(false, 0.05);
    }
  };
  const tap = (name: string, count = 1) => {
    const control = w.events.get(name)!;
    expect(control, name).toBeDefined();
    for (let n = 0; n < count; n++) {
      expect(control.enabled?.() ?? true, name).toBe(true);
      const action = control.activate ?? control.tap;
      expect(action, name).toBeDefined();
      w.interact();
      action!();
      w.moved();
    }
  };
  return {w, tap, wait};
}
