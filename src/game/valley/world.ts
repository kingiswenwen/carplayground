import type {ToyId} from '../playroom/shelf';
import type {Jump} from './ramp';
import type {Clue} from '../../domain/experiments';
import {isCue, type Cue, type SpokenCue} from '../../domain/discovery';
import type {Steering} from './driving';
import {Lens} from './lens';
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import type {Mark} from '../../services/storage';
import {Kit, PI, clamp, cos, damp, max, min, vec} from './kit';
import type {XYZ} from './kit';
import {commit, loadValue, saveValue, type DriveState, type LocationId} from './trip';
import {field} from './meadow';

export type Screen = {x: number; y: number};
export type Pose = [distance: number, yaw: number, elevation: number, tx: number, ty: number, tz: number];
export interface Callbacks {
  mission: (text: string) => void;
  visit: (id: ToyId) => void;
  trials: (runs: Jump[]) => void;
  clues: (values: Clue[]) => void;
  coach: (cue: SpokenCue) => void;
  bridgeReady: (green: boolean) => void;
  done: (note: string) => void;
  washPhase: (phase: 'soap' | 'rinse' | 'cloth' | 'drying' | 'done') => void;
  say: (note: string) => void;
  go: (id: LocationId) => void;
  save: (a: Mark[], proof?: string) => Promise<boolean>;
  dirty: () => void;
  ring: (id: string) => void;
  pause: () => void;
  error: () => void;
}
export type Gesture = {
  p: Screen;
  first: Screen;
  old: Screen;
  t: number;
  drag: boolean;
  point: (height?: number) => T.Vector3;
  was: (height?: number) => T.Vector3;
};
type Handle = {
  label: string;
  id: string;
  object: T.Object3D;
  local?: XYZ;
  enabled?: () => boolean;
  priority?: number;
  hit?: (p: Screen) => boolean;
  radius?: number;
  down?: (e: Gesture) => void;
  move?: (e: Gesture) => void;
  up?: (e: Gesture, cancelled: boolean) => void;
  tap?: () => void;
  // A keyboard or assistive button activation has no canvas coordinates.
  activate?: () => void;
  key?: (key: string) => void;
};
type Use = Handle & {button: HTMLButtonElement; offset: number; pixel?: Screen};
export type Memory = Record<string, unknown>;
// Preserve elapsed foreground time on slower devices without making any
// collision step larger than the original 56 ms bound. Render just once.
export function advanceFrame(elapsed: number, step: (dt: number) => void, autoDrive = false) {
  const maxStep = 0.056;
  // A software frame can take several seconds. Let self-driving cars
  // catch up without skipping a turn, stop or collision between frames.
  const duration = clamp(elapsed, 0, (autoDrive ? 10 : 4) * maxStep);
  const count = max(1, Math.ceil(duration / maxStep));
  for (let i = 0; i < count; i++) step(duration / count);
}
export const shortAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export class Renderer {
  readonly gpu: T.WebGLRenderer;
  readonly env: T.WebGLRenderTarget;
  readonly weak: boolean;
  readonly portable = window.matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1;
  readonly lens?: Lens;
  constructor(
    canvas: HTMLCanvasElement,
    readonly recovery = false,
  ) {
    const gpu = (this.gpu = new T.WebGLRenderer({
      canvas,
      antialias: !recovery,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
      stencil: false,
    }));
    const gl = gpu.getContext(),
      debug = gl.getExtension('WEBGL_debug_renderer_info');
    this.weak =
      recovery ||
      (!!debug &&
        /swiftshader|llvmpipe|software|emulator/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)));
    gpu.outputColorSpace = T.SRGBColorSpace;
    gpu.toneMapping = T.NeutralToneMapping;
    gpu.toneMappingExposure = 1.02;
    gpu.shadowMap.enabled = true;
    gpu.shadowMap.type = T.PCFShadowMap;
    gpu.shadowMap.autoUpdate = false;
    if (!this.weak && gpu.extensions.get('EXT_color_buffer_float')) this.lens = new Lens(gpu);
    const studio = new RoomEnvironment();
    const edge = new T.Mesh(
      new T.BoxGeometry(22, 0.87, 0.13),
      new T.MeshBasicMaterial({color: new T.Color(6, 6.3, 7)}),
    );
    edge.position.set(0, 7, -11);
    studio.add(edge);
    const pm = new T.PMREMGenerator(gpu);
    this.env = pm.fromScene(studio, 0.045, 0.1, 100, {size: recovery ? 32 : 128});
    pm.dispose();
    studio.dispose();
  }
  dispose() {
    this.lens?.dispose();
    this.env.dispose();
    this.gpu.dispose();
  }
}
export class World {
  readonly scene = new T.Scene();
  readonly camera = new T.PerspectiveCamera(39, 1, 0.091, 190);
  readonly ray = new T.Raycaster();
  readonly stopSignal = new AbortController();
  readonly quiet: boolean;
  private readonly onDemand: boolean;
  private readonly slowDrive: boolean;
  readonly canvas: HTMLCanvasElement;
  readonly data: Memory = {};
  readonly gpu: T.WebGLRenderer;
  readonly draftKey: string;
  readonly state: Memory;
  readonly round: number;
  fact?: Cue;
  private returnedToBook = false;
  /** Some toys offer an optional second experiment after the first result. */
  experiment?: (choice: number) => void;
  dryCar?: () => void;
  // A fact belongs to the particular playthrough, not to the storyboard.
  remember = (cue: Cue) => {
    this.fact ??= cue;
  };
  private lastClues: Clue[] = [];
  clues = (...items: Clue[]) => {
    if (
      items.length === this.lastClues.length &&
      items.every(({icon, filled, selected}, i) => {
        const prior = this.lastClues[i];
        return prior.icon === icon && prior.filled === filled && prior.selected === selected;
      })
    )
      return;
    this.lastClues = items;
    this.cb.clues(items);
  };
  readonly events = new Map<string, Use>();
  readonly ticks: ((t: number, dt: number) => void)[] = [];
  readonly beforeDraw = new Set<() => void>();
  readonly hooks: (() => void)[] = [];
  readonly timers = new Set<{at: number; fn: () => void}>();
  private dirtyShadow = true;
  private shadowAt = -Infinity;
  private updated = true;
  private last = 0;
  private handle = 0;
  private resizeObserver?: ResizeObserver;
  private capture?: {id: number; target?: Handle; e: Gesture};
  private camGoal?: Pose;
  private camCurrent?: Pose;
  private lastHint = -42;
  private tip?: T.Group;
  private tipId = '';
  readonly driver: Steering = {steer: 0, pedal: 0};
  private inspection = false;
  get chasing() {
    return this.inspection && this.id === 'trail';
  }
  private yaw = 0;
  private tilt = 0;
  private zoom = 1;
  private setZoom(value: number) {
    this.zoom = value;
    this.canvas.dataset.zoom = String(Math.round(100 / value));
    this.interact();
  }
  private changedAt = 0;
  aperture = 1;
  private count = 0;
  private first = true;
  private viewportChanged = true;
  private slowed = 0;
  private fast = 0;
  private quality = 1;
  private statusCache = '';
  private savedAt = 0;
  private needsSave = false;
  private activityFrame = 0;
  private asleep = false;
  paused = false;
  disposed = false;
  finished = false;
  readonly replayed: boolean;
  time = 0;
  width = 1;
  height = 1;
  gestureAt = -20;
  grab = false;
  floorTap?: (p: Screen) => void;
  emptyDown?: Handle;
  hint?: () => string | undefined;
  cameraPose: () => Pose = () => [17, 0, 0.43, 0, 0.58, 0];
  hintHook?: () => void;
  captureState?: () => Memory;
  onResize?: () => void;
  constructor(
    readonly r: Renderer,
    readonly k: Kit,
    readonly id: LocationId,
    readonly trip: DriveState,
    readonly controls: HTMLDivElement,
    readonly cb: Callbacks,
    readonly gentle: boolean,
    readonly story: string,
    readonly relay = false,
    readonly challenge = false,
  ) {
    // Software rasterizers can queue seconds of background frames ahead of
    // the next pointer event. Navigation scenes only need redraws on changes.
    this.slowDrive = r.weak && (id === 'fork' || id === 'E01' || id === 'M01');
    this.onDemand = this.slowDrive || (r.weak && (id === 'welcome' || id === 'atlas')) ||
      ((r.weak || r.portable) && ['fork', 'H03', 'creek', 'draw'].includes(id));
    this.quiet = this.onDemand || matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.gpu = r.gpu;
    this.canvas = r.gpu.domElement;
    this.draftKey = 'places/' + id + '/' + (relay ? 'relay/' : '') + (story || (challenge ? 'challenge' : 'town')) + '/' + trip.model;
    const v = loadValue<Memory>(this.draftKey, {});
    this.state = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    this.round = Math.floor(this.read('round', 0, 0, 9999));
    // A completed town stop starts a new round on the next visit. Never
    // skip through old wins, discard unsaved marks or restart an open book.
    const crossed = (id === 'creek' || id === 'draw') && this.state.arrived === true;
    const complete = this.state.solved === true;
    if (this.state.dirty !== true && (story ? complete && this.state.returned === true : complete || crossed)) {
      this.round = (this.round + 1) % 10000;
      this.state = {};
    }
    this.replayed = !story && (complete || crossed || loadValue('flag/' + (id === 'draw' ? 'creek' : id), false));
    this.finished = this.state.solved === true && this.state.dirty !== true;
    this.fact = isCue(this.state.fact) ? this.state.fact : undefined;
    this.scene.environment = r.env.texture;
    this.scene.environmentIntensity = 0.44;
    const night = id === 'S02' || id === 'L03';
    field(k, this.scene, night, id === 'atlas');
    k.sun.castShadow = !r.weak;
    k.sun.shadow.mapSize.setScalar(r.weak || k.miniature || this.onDemand || id === 'fork' ? 1024 : r.portable ? 1536 : 2048);
    Object.assign(k.sun.shadow.camera, {left: -11.4, right: 11.4, top: 10, bottom: -10, near: 0.2, far: 55});
    k.sun.shadow.normalBias = 0.012;
    k.sun.shadow.bias = -0.00017;
    k.sun.shadow.radius = 3.125;
    if (night) {
      this.scene.environmentIntensity = 0.057;
      k.ambient.color.set(0x88baef);
      k.ambient.groundColor.set(0xad94a8);
      k.sun.color.set(0x6293de);
      k.sun.intensity = 0.493;
      k.ambient.intensity = 0.293;
      k.fill.intensity = 0.133;
      k.fill.color.set(0x97c8ff);
    }
    this.resize();
  }
  get aspect() {
    return this.width / this.height;
  }
  get portrait() {
    return this.aspect < 0.88;
  }
  get idle() {
    return this.time - this.gestureAt;
  }
  read = (name: string, d: number, lo = -100, hi = 100) => {
    const q = this.state[name];
    return typeof q === 'number' && Number.isFinite(q) ? clamp(q, lo, hi) : d;
  };
  update = (fn: (t: number, dt: number) => void) => this.ticks.push(fn);
  later = (s: number, fn: () => void) => {
    const timer = {at: this.time + s, fn};
    this.timers.add(timer);
    return () => { this.timers.delete(timer); };
  };
  invalidate = (shadow = false) => {
    this.updated = true;
    if (shadow) this.dirtyShadow = true;
  };
  moved = () => {
    this.invalidate(true);
    this.needsSave = true;
    this.changedAt = this.time;
  };
  interact = () => {
    this.gestureAt = this.time;
    this.invalidate();
    if (this.tip) this.tip.visible = false;
  };
  save = () => {
    if (this.disposed) return;
    if (this.captureState)
      saveValue(this.draftKey, {
        ...this.captureState(),
        round: this.round,
        fact: this.fact,
        solved: this.finished,
        returned: this.returnedToBook,
      });
    commit(this.trip);
    this.savedAt = this.time;
    this.needsSave = false;
  };
  closeChapter() {
    this.returnedToBook = true;
    this.save();
  }
  // WebGL normally discards its drawing buffer between frames. Draw explicitly
  // during the child's return gesture, never capture DOM or device content.
  postcard() {
    if (this.disposed || this.first || this.gpu.getContext().isContextLost()) return;
    try {
      const page = document.createElement('canvas');
      const scale = Math.min(1, 560 / Math.max(this.canvas.width, this.canvas.height));
      page.width = Math.round(this.canvas.width * scale);
      page.height = Math.round(this.canvas.height * scale);
      const ctx = page.getContext('2d');
      if (!ctx) return;
      if (this.tip) this.tip.visible = false;
      this.gpu.render(this.scene, this.camera);
      ctx.drawImage(this.canvas, 0, 0, page.width, page.height);
      const data = page.toDataURL('image/jpeg', 0.81);
      return data.length < 150000 && data.length > 1000 ? data : undefined;
    } catch {
      return;
    }
  }
  done = (message: string) => {
    this.moved();
    if (this.finished) return;
    this.finished = true;
    this.cb.done(message);
    this.cb.ring('snap');
    this.save();
  };
  say = (text: string) => this.cb.say(text);
  go = (to: LocationId) => {
    this.save();
    this.cb.go(to);
  };
  fit = (p: Pose, ratio = 1.53, maxScale = 2.55): Pose =>
    [p[0] * clamp(ratio / this.aspect, 1, maxScale), ...p.slice(1)] as Pose;
  aim = (p: Pose, instant = false) => {
    this.camGoal = p;
    if (!this.camCurrent || this.quiet || instant) this.camCurrent = [...p];
  };
  // Orbit the same board used for play. Camera changes never move game pieces
  // or touch targets. A one-tap reset restores the route's live tracking shot.
  view = (active: boolean) => {
    this.release(true);
    this.inspection = active;
    this.driver.steer = 0;
    this.driver.pedal = 0;
    this.yaw = this.id === 'atlas' ? -0.12 : this.portrait ? -0.232 : -0.392;
    this.tilt = 0;
    this.setZoom(1);
    this.invalidate(true);
  };
  setCamera = (snap = false, dt = 0.1) => {
    const p = this.cameraPose();
    p[0] *= this.zoom;
    if (this.inspection && !this.chasing) {
      const map = this.id === 'atlas';
      const elevated = p[2] > 0.51;
      p[0] *= (map ? 1.035 : this.portrait ? 0.951 : 0.937);
      p[1] += this.yaw;
      p[2] = clamp(
        (elevated ? p[2] * (map ? 0.824 : 0.632) : p[2] + 0.179) + this.tilt,
        map ? 0.454 : 0.17,
        1.37,
      );
      if (!map && elevated) p[4] += 0.345;
    }
    this.aim(p, snap);
    const q = this.camCurrent!,
      goal = this.camGoal!;
    if (!snap && !this.quiet)
      for (let i = 0; i < 6; i++) {
        const diff = i === 1 ? shortAngle(goal[i] - q[i]) : goal[i] - q[i];
        if (Math.abs(diff) > 0.0001) {
          q[i] = damp(q[i], q[i] + diff, 5.9, dt);
          this.invalidate();
        } else q[i] = goal[i];
      }
    const [d, yaw, elev, x, y, z] = q;
    if (this.scene.fog instanceof T.Fog) {
      const night = this.id === 'S02' || this.id === 'L03';
      this.scene.fog.near = d + (night ? -1 : 2.67);
      this.scene.fog.far = d + (night ? 28 : 68);
    }
    this.camera.position.setFromSphericalCoords(d, PI / 2 - elev, yaw).add(vec(x, y, z));
    this.camera.lookAt(x, y, z);
    this.camera.updateMatrixWorld();
  };
  worldToScreen = (v: T.Vector3): Screen => {
    const q = v.clone().project(this.camera);
    return {x: (q.x + 1) * 0.5 * this.width, y: (1 - q.y) * 0.5 * this.height};
  };
  screen = (o: T.Object3D, local: XYZ = [0, 0, 0]) => this.worldToScreen(o.localToWorld(vec(...local)));
  cast = (p: Screen) => {
    this.ray.setFromCamera(
      new T.Vector2((2 * p.x) / this.width - 1, 1 - (2 * p.y) / this.height),
      this.camera,
    );
    return this.ray;
  };
  ground = (p: Screen, y = 0) => {
    const ray = this.cast(p).ray;
    return ray.at(Math.max(0.001, (y - ray.origin.y) / Math.min(-0.018, ray.direction.y)), vec());
  };
  axis = (p: Screen, a: T.Vector3, b: T.Vector3) => {
    const av = this.worldToScreen(a),
      bv = this.worldToScreen(b);
    const x = bv.x - av.x,
      y = bv.y - av.y;
    const f = clamp(((p.x - av.x) * x + (p.y - av.y) * y) / Math.max(x * x + y * y, 1), 0, 1);
    const za = -a.clone().applyMatrix4(this.camera.matrixWorldInverse).z,
      zb = -b.clone().applyMatrix4(this.camera.matrixWorldInverse).z;
    return (f * za) / (f * za + (1 - f) * zb);
  };
  bind = (input: Handle) => {
    const button = document.createElement('button');
    const labels: Record<string, string> = {
      sponge:'海绵', shower:'花洒', turn:'转车', wheel:'转红轮', river:'小桥', garage:'停车', map:'地图',
    };
    if (labels[input.id] && ['fork','H03','creek','draw'].includes(this.id)) {
      button.dataset.caption = labels[input.id];
      const label = document.createElement('span');
      label.className = 'tool-word';
      label.textContent = labels[input.id];
      button.append(label);
    }
    button.type = 'button';
    button.dataset.action = input.id;
    button.setAttribute('aria-label', input.label);
    // Set dimensions once. A moving control only needs a new screen
    // position, without rebuilding its inline style on every frame.
    const offset = max(this.gentle ? 29 : 24, input.radius || 0);
    const side = offset * 2 + 'px';
    button.hidden = true;
    button.style.width = side;
    button.style.height = side;
    const use: Use = {...input, button, offset};
    // The islands are real buttons above the canvas, not just accessibility
    // proxies. Handle touch release even if WebKit omits the compatibility click.
    let consumed = false;
    if (this.id === 'atlas') {
      let touch: PointerEvent | undefined;
      button.onpointerdown = ev => {
        if (!ev.isPrimary) return;
        consumed = false;
        touch = ev.pointerType === 'touch' ? ev : undefined;
      };
      button.onpointercancel = () => { touch = undefined; consumed = true; };
      button.onpointerup = ev => {
        if (touch?.pointerId !== ev.pointerId) return;
        const start = touch;
        touch = undefined;
        consumed = true;
        if (Math.hypot(ev.clientX - start.clientX, ev.clientY - start.clientY) <= 16 &&
            button.contains(document.elementFromPoint(ev.clientX, ev.clientY))) button.click();
      };
    }
    button.onclick = ev => {
      if (consumed && ev.detail !== 0) return;
      if (!this.paused && !button.disabled) {
        this.interact();
        (use.activate ?? use.tap)?.();
        this.moved();
      }
    };
    button.onkeydown = (e) => {
      if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End') {
        if (use.key) {
          e.preventDefault();
          this.interact();
          use.key(e.key);
          this.moved();
        }
      }
    };
    this.controls.append(button);
    this.events.set(input.id, use);
    return use;
  };
  private active = (h: Use) => {
    if (h.enabled && !h.enabled()) return false;
    let o: T.Object3D | null = h.object;
    while (o) {
      if (!o.visible) return false;
      if (o === this.scene) return true;
      o = o.parent;
    }
    return false;
  };
  private sync = () => {
    for (const a of this.events.values()) {
      if (!this.active(a)) {
        if (!a.button.hidden) a.button.hidden = true;
        continue;
      }
      if (this.id === 'atlas' && this.viewportChanged) {
        const radius = max(this.gentle ? 29 : 26, min(74, this.width * 0.1, this.height * 0.075));
        a.offset = Math.round(radius);
        a.button.style.width = a.button.style.height = 2 * a.offset + 'px';
      }
      const pos = this.screen(a.object, a.local);
      const x = Math.round(pos.x - a.offset);
      const y = Math.round(pos.y - a.offset);
      if (a.button.hidden) a.button.hidden = false;
      if (a.pixel?.x === x && a.pixel.y === y) continue;
      if (a.pixel?.x !== x) a.button.style.setProperty('--target-x', String(x));
      if (a.pixel?.y !== y) a.button.style.setProperty('--target-y', String(y));
      a.pixel = {x, y};
    }
  };
  private pick = (p: Screen) => {
    // The projected car and sign already have priority over scenery.
    // Avoid raycasting thousands of triangles on a direct grab.
    if (this.id === 'fork') {
      for (const id of ['driver', 'map']) {
        const target = this.events.get(id);
        if (!target?.pixel || target.button.hidden) continue;
        const {x, y} = target.pixel;
        const distance = Math.hypot(p.x - x - target.offset, p.y - y - target.offset);
        if (distance < (id === 'driver' ? 30 : target.offset)) return target;
      }
    }
    if (this.id === 'H03' || this.id === 'creek' || this.id === 'draw') {
      // A direct tool hit needs no traversal of the vehicle and scenery meshes.
      for (const id of ['sponge','shower','turn','wheel']) {
        const item = this.events.get(id);
        if (!item?.pixel || item.button.hidden || !this.active(item)) continue;
        const {x,y} = item.pixel;
        if (Math.hypot(p.x-x-item.offset, p.y-y-item.offset) < Math.min(item.offset,24)) return item;
      }
    }
    this.scene.updateMatrixWorld();
    const hits: {u: Use; rank: number}[] = [];
    for (const u of this.events.values()) {
      if (!this.active(u)) continue;
      const c = this.screen(u.object, u.local);
      const dist = Math.hypot(c.x - p.x, c.y - p.y);
      const exact = u.hit
        ? u.hit(p)
        : this.cast(p)
            .intersectObject(u.object, true)
            .some((h) => {
              let o: T.Object3D | null = h.object;
              while (o && o !== u.object) {
                if (!o.visible || o.userData.ignoreHit) return false;
                o = o.parent;
              }
              return true;
            });
      const size = u.radius === 0 ? 0 : max(this.gentle ? 29 : 23, u.radius || 0);
      if (exact || dist < size) {
        // A large grab radius is helpful for drags. It shouldn't steal a tap
        // centred on a second control when two props project close together.
        const centre = dist < 9 ? 1600 : 0;
        hits.push({u, rank: centre + (u.priority || 0) * 200 + (exact ? 90 : 0) - min(dist, 173) * 0.475});
      }
    }
    return hits.sort((a, b) => b.rank - a.rank)[0]?.u;
  };
  private point = (e: PointerEvent) => {
    const r = this.canvas.getBoundingClientRect();
    return {x: e.clientX - r.x, y: e.clientY - r.y};
  };
  private down = (ev: PointerEvent) => {
    if (this.paused || this.capture || ev.button !== 0 || !ev.isPrimary) return;
    ev.preventDefault();
    this.interact();
    const p = this.point(ev);
    const target = this.pick(p) ?? this.emptyDown;
    const state: Gesture = {
      p,
      first: p,
      old: p,
      t: this.time,
      drag: false,
      point: (h = 0) => this.ground(state.p, h),
      was: (h = 0) => this.ground(state.first, h),
    };
    this.capture = {id: ev.pointerId, target, e: state};
    this.grab = true;
    this.canvas.setPointerCapture(ev.pointerId);
    this.canvas.dataset.holding = target?.id || 'road';
    target?.down?.(state);
  };
  private move = (ev: PointerEvent) => {
    const c = this.capture;
    if (!c || c.id !== ev.pointerId) return;
    const p = this.point(ev),
      g = c.e;
    g.old = g.p;
    g.p = p;
    g.drag ||= Math.hypot(p.x - g.first.x, p.y - g.first.y) > 5;
    if (g.drag && this.inspection && !this.chasing && !c.target) {
      this.yaw = clamp(this.yaw - ((g.p.x - g.old.x) * 2.38) / this.width, -1.23, 1.23);
      this.tilt = clamp(this.tilt + ((g.p.y - g.old.y) * 1.75) / this.height, -0.58, 0.92);
      this.setCamera(true);
    } else if (g.drag) c.target?.move?.(g);
    this.interact();
  };
  private up = (ev: PointerEvent) => {
    if (this.capture?.id !== ev.pointerId) return;
    if (ev.type === 'pointerup') {
      this.move(ev);
      this.release(false);
    } else this.release(true);
  };
  release = (cancel: boolean) => {
    const c = this.capture;
    if (!c) return;
    this.capture = undefined;
    this.grab = false;
    delete this.canvas.dataset.holding;
    if (this.canvas.hasPointerCapture(c.id)) this.canvas.releasePointerCapture(c.id);
    c.target?.up?.(c.e, cancel);
    if (!cancel && !c.e.drag) {
      if (c.target) c.target.tap?.();
      else this.floorTap?.(c.e.p);
    }
    this.interact();
    this.moved();
  };
  private resize = () => {
    const w = max(1, this.canvas.clientWidth),
      h = max(1, this.canvas.clientHeight);
    if (this.width === w && this.height === h && !this.first) return;
    this.release(true);
    this.width = w;
    this.height = h;
    this.viewportChanged = true;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.resolution();
    this.onResize?.();
    if (!this.first) this.setCamera(true);
    this.invalidate(true);
  };
  private resolution = () => {
    const {width: w, height: h} = this;
    const pixels = this.r.recovery
      ? 580000
      : this.r.weak
        ? (this.slowDrive ? 180000 : this.onDemand ? 280000 : 460000)
        : this.k.miniature
          ? 1220000
          : this.r.portable
            ? (this.onDemand ? 975000 : 1740000)
            : 2590000;
    const dpr = min(devicePixelRatio || 1, this.r.weak ? 1 : 2, Math.sqrt(pixels / (w * h))) * this.quality;
    // A parked renderer already has a full-size drawing buffer. Avoid
    // clearing/reallocating it twice on every station change.
    const size = this.gpu.getSize(new T.Vector2());
    if (size.x !== w || size.y !== h || this.gpu.getPixelRatio() !== dpr)
      this.gpu.setDrawingBufferSize(w, h, dpr);
  };
  start() {
    this.canvas.dataset.place = this.id;
    this.canvas.dataset.renderMode = this.r.recovery
      ? 'recovery'
      : this.k.miniature
        ? 'miniature'
        : 'standard';
    this.canvas.dataset.model = this.trip.model;
    this.canvas.dataset.player = 'pickup';
    const opts = {signal: this.stopSignal.signal};
    this.canvas.dataset.zoom = '100';
    // Cancel the first finger's drag before a pinch can trigger a tap on release.
    let pinch: {span: number; zoom: number} | undefined;
    const span = ([a, b]: TouchList) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const track = (event: TouchEvent) => {
      pinch = undefined;
      if (this.id === 'welcome' || this.paused || this.chasing || event.targetTouches.length !== 2) return;
      event.preventDefault();
      this.release(true);
      pinch = {span: max(1, span(event.targetTouches)), zoom: this.zoom};
    };
    for (const name of ['touchstart', 'touchend', 'touchcancel'] as const)
      this.canvas.addEventListener(name, track, {...opts, passive: false});
    this.canvas.addEventListener('touchmove', event => {
      if (!pinch || this.paused || this.chasing || event.targetTouches.length !== 2) return;
      event.preventDefault();
      this.setZoom(clamp(pinch.zoom * pinch.span / max(1, span(event.targetTouches)), 0.65, 1.45));
      this.setCamera(true);
    }, {...opts, passive: false});
    this.canvas.addEventListener('pointerdown', this.down, opts);
    this.canvas.addEventListener('pointermove', this.move, opts);
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.inspection || this.chasing || this.grab || this.paused) return;
        e.preventDefault();
        this.setZoom(clamp(this.zoom * Math.exp(clamp(e.deltaY, -90, 90) * 0.0014), 0.762, 1.326));
      },
      {...opts, passive: false},
    );
    for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      this.canvas.addEventListener(evt, this.up, opts);
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault(), opts);
    this.canvas.addEventListener(
      'webglcontextlost',
      (ev) => {
        ev.preventDefault();
        this.save();
        this.cb.error();
      },
      opts,
    );
    // Canvas clicks leave focus on the document. Forward unclaimed arrows
    // to the same car as the keyboard-accessible control, once per key.
    const driver = this.id === 'fork' ? 'driver' : this.id === 'trail' ? 'mover' : undefined;
    if (driver) window.addEventListener('keydown', e => {
      if (e.defaultPrevented || !e.key.startsWith('Arrow') || e.altKey || e.ctrlKey || e.metaKey ||
          this.paused || this.grab || this.chasing || this.controls.inert ||
          (e.target !== document.body && e.target !== this.canvas && e.target !== this.controls.parentElement)) return;
      const car = this.events.get(driver);
      if (!car?.key || car.button.hidden || !this.active(car)) return;
      e.preventDefault();
      if (e.repeat) return;
      this.interact();
      car.key(e.key);
      this.moved();
    }, opts);
    document.addEventListener('visibilitychange', this.visibility, opts);
    window.addEventListener('pagehide', this.save, opts);
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(this.canvas);
    this.setCamera(true);
    this.last = performance.now();
    this.handle = requestAnimationFrame(this.draw);
  }
  private visibility = () => {
    if (document.hidden) {
      this.release(true);
      this.save();
      this.asleep = true;
    } else {
      this.asleep = false;
      this.last = performance.now();
      this.invalidate(true);
      this.wake();
    }
  };
  private wake() {
    if (!this.handle && !this.disposed && !this.paused && !this.asleep)
      this.handle = requestAnimationFrame(this.draw);
  }
  pause = (on: boolean) => {
    this.paused = on;
    if (on) {
      this.release(true);
      this.save();
    } else {
      this.interact();
      this.last = performance.now();
      this.wake();
    }
  };
  private tickHint = () => {
    const target = this.hint?.();
    const immediate = (this.id === 'creek' || this.id === 'draw') && target === 'wheel';
    const waiting = !immediate && (this.idle < 4 || this.time < 3.9);
    if (this.grab || !target || waiting || this.events.get(target)?.button.hidden) {
      if (this.tip) this.tip.visible = false;
      return;
    }
    if (this.time - this.lastHint > 7.2 || target !== this.tipId) {
      this.lastHint = this.time;
      this.tipId = target;
      this.hintHook?.();
    }
    const q = this.time - this.lastHint;
    const obj = this.events.get(target);
    if (!obj || !this.active(obj) || q > 1.9) {
      if (this.tip?.visible) {
        this.tip.visible = false;
        this.invalidate();
      }
      return;
    }
    if (this.onDemand && this.tip?.visible && q > 0 && !this.updated) return;
    if (!this.tip) {
      const g = (this.tip = new T.Group());
      this.scene.add(g);
      for (let i = 0; i < 3; i++) {
        const spark = new T.Mesh(
          new T.OctahedronGeometry(1, 0),
          new T.MeshBasicMaterial({
            color: i === 2 ? 0xffbb1f : 0xfffbdf,
            toneMapped: false,
            depthTest: false,
            transparent: true,
          }),
        );
        spark.renderOrder = 900 + i;
        g.add(spark);
      }
    }
    const g = this.tip;
    g.visible = true;
    g.position.copy(obj.object.localToWorld(vec(...(obj.local || [0, 0, 0]))));
    g.quaternion.copy(this.camera.quaternion);
    const scale =
      (g.position.distanceTo(this.camera.position) * Math.tan((this.camera.fov * PI) / 360) * 2) /
      this.height;
    g.scale.setScalar(scale);
    for (let i = 0; i < 3; i++) {
      const m = g.children[i] as T.Mesh<T.OctahedronGeometry, T.MeshBasicMaterial>,
        a = i * 2.4 + 0.42;
      const s = this.quiet ? 0.91 : (0.74 + 0.22 * cos(q * 10 + i * 1.7)) * sin01(q / 1.91);
      m.position.set(Math.cos(a) * 27, Math.sin(a) * 22 + 18, 1);
      m.scale.set(6 * s, 11 * s, 4 * s);
      m.material.opacity = clamp(s * 1.7, 0, 1);
    }
    this.invalidate();
  };
  private advance = (dt: number) => {
    this.time += dt;
    for (const todo of this.timers)
      if (todo.at <= this.time) {
        this.timers.delete(todo);
        todo.fn();
      }
    for (const tick of this.ticks) tick(this.time, dt);
    if (!this.grab) this.setCamera(false, dt);
  };
  private draw = (now: number) => {
    this.handle = 0;
    if (this.disposed || this.asleep || this.paused) return;
    const elapsed = (now - this.last) * 0.001;
    const slow = !this.grab && this.time - this.changedAt > 0.9 && this.idle > 1.25;
    // Let the graphics queue drain, but wake at once for real input.
    if (this.onDemand && !this.first && !this.grab && !this.updated && slow && elapsed < 0.135) {
      this.wake();
      return;
    }
    if (
      !this.first &&
      !this.updated &&
      (slow || this.k.miniature) &&
      elapsed < (this.quiet ? 0.078 : this.k.miniature ? 0.04 : this.id === 'fork' ? 0.05 : 0.03)
    ) {
      this.wake();
      return;
    }
    this.last = now;
    try {
      advanceFrame(elapsed, this.advance, this.slowDrive && !this.grab);
      this.tickHint();
      if (
        this.needsSave &&
        !this.grab &&
        (this.time - this.changedAt > 0.22 || this.time - this.savedAt > 2.2)
      )
        this.save();
      if (this.updated || this.first || !this.quiet) {
        for (const fn of this.beforeDraw) fn();
        const gpu = this.gpu;
        const refreshShadow = this.first || (this.dirtyShadow &&
          (!this.onDemand || now - this.shadowAt >= 80 || slow));
        gpu.shadowMap.needsUpdate = refreshShadow;
        if (refreshShadow) {
          this.shadowAt = now;
          this.dirtyShadow = false;
        }
        const info =
          this.r.lens && !this.onDemand && this.quality > 0.73 && !this.k.miniature
            ? this.r.lens.render(this.scene, this.camera, this.camCurrent![0], this.aperture)
            : (gpu.render(this.scene, this.camera), gpu.info.render);
        this.updated = false;
        this.sync();
        const view = this.inspection ? 'orbit' : 'play';
        if (this.canvas.dataset.view !== view) this.canvas.dataset.view = view;
        if (this.viewportChanged) {
          this.canvas.dataset.viewport = this.width + 'x' + this.height;
          this.viewportChanged = false;
        }
        if (this.first) {
          if (gpu.getContext().isContextLost()) {
            this.cb.error();
            return;
          }
          this.canvas.dataset.ready = 'true';
          this.first = false;
        }
        if (this.quiet || now - this.activityFrame > 140 || this.grab) {
          const snap = JSON.stringify(this.data);
          if (snap !== this.statusCache) {
            this.canvas.dataset.sceneState = snap;
            this.statusCache = snap;
          }
          this.activityFrame = now;
        }
        this.count++;
        if (this.count % 30 === 0) {
          this.canvas.dataset.triangles = String(info.triangles);
          this.canvas.dataset.calls = String(info.calls);
        }
        if (!slow && !this.k.miniature && this.count > 5 && elapsed > 0 && elapsed < 1) {
          this.slowed = elapsed > 0.038 ? this.slowed + 1 : max(0, this.slowed - 1);
          this.fast = elapsed < 0.021 ? this.fast + 1 : 0;
          if (this.slowed >= 6 && this.quality > 0.67) {
            this.quality *= 0.87;
            this.slowed = 0;
            this.resolution();
          }
          if (this.fast > 245 && this.quality < 0.999) {
            this.quality = min(1, this.quality * 1.085);
            this.fast = 0;
            this.resolution();
          }
        }
      }
      this.wake();
    } catch (error) {
      console.error('Scene update', error);
      this.cb.error();
    }
  };
  dispose() {
    if (this.disposed) return;
    this.release(true);
    if (!this.first) this.save();
    this.disposed = true;
    this.stopSignal.abort();
    this.resizeObserver?.disconnect();
    cancelAnimationFrame(this.handle);
    for (const fn of this.hooks) fn();
    this.controls.replaceChildren();
    this.events.clear();
    this.timers.clear();
    this.beforeDraw.clear();
    this.k.sun.shadow.dispose();
    this.k.dispose(this.scene);
    this.scene.clear();
    this.gpu.renderLists.dispose();
    delete this.canvas.dataset.ready;
  }
}
function sin01(t: number) {
  return Math.sin(PI * clamp(t, 0, 1));
}

// Keep one context between rooms. Route navigation unmounts a React subtree
// before the next model has decoded. Releasing the old scene immediately but
// deferring destruction of its WebGL context prevents overlapping GPU surfaces.
let parked: Renderer | undefined;
let idle: ReturnType<typeof setTimeout> | undefined;
function destroy(engine: Renderer) {
  engine.dispose();
  engine.gpu.forceContextLoss();
}
export function acquireRenderer(host: HTMLDivElement, title: string, recovery = false) {
  clearTimeout(idle);
  if (parked && (recovery || parked.gpu.getContext().isContextLost())) {
    destroy(parked);
    parked = undefined;
  }
  const r = parked ?? new Renderer(document.createElement('canvas'), recovery);
  parked = undefined;
  const dom = r.gpu.domElement;
  for (const key of Object.keys(dom.dataset)) delete dom.dataset[key];
  dom.className = 'valley-play';
  dom.removeAttribute('tabindex');
  dom.setAttribute('role', 'img');
  dom.setAttribute('aria-label', title);
  host.replaceChildren(dom);
  return r;
}
export function releaseRenderer(engine: Renderer, broken = false) {
  engine.gpu.domElement.remove();
  if (broken || engine.recovery || engine.gpu.getContext().isContextLost()) {
    destroy(engine);
    return;
  }
  if (parked && parked !== engine) destroy(parked);
  parked = engine;
  clearTimeout(idle);
  idle = setTimeout(() => {
    if (parked === engine) {
      parked = undefined;
      destroy(engine);
    }
  }, 3750);
}
