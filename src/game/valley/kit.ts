import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries, deinterleaveGeometry} from 'three/addons/utils/BufferGeometryUtils.js';
import skyUrl from './assets/horizon.webp';
import patchesUrl from './assets/surfaces.webp';
import harbourUrl from './assets/harbour.glb?url';
import transitUrl from './assets/transit.glb?url';
import miniaturesUrl from './assets/island-cars.glb?url';
import coachUrl from './assets/pickup.glb?url';
import {checkedModelBytes, loadModelBytes} from '../../three/model-bytes';

export const PI = Math.PI,
  TAU = 2 * PI;
export const {sin, cos, abs, min, max, sqrt, atan2, exp, hypot} = Math;
export const {clamp, lerp, smoothstep, damp} = T.MathUtils;
export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export type Paint = number | T.Material;
export type XYZ = [number, number, number];
export const ease = (t: number) => t * t * (3 - 2 * t);
export function dice(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const n = new T.Group();
  n.position.set(x, y, z);
  parent.add(n);
  return n;
}
export function tile(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  const a = document.createElement('canvas');
  a.width = w;
  a.height = h;
  draw(a.getContext('2d')!, w, h);
  const map = new T.CanvasTexture(a);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

let files: [Promise<HTMLImageElement>, Promise<HTMLImageElement>, Promise<ArrayBuffer>] | undefined;
// The CDN build pins the full-file hashes. Offline apps keep native asset URLs.
const delivery: Record<string, {bytes: number; sha256: string}> = JSON.parse(
  import.meta.env.VITE_VALLEY_DELIVERY || '{}',
);

async function sceneBytes(name: string, url: string) {
  // Keep the original path for dev, native URL schemes and older browsers.
  if (import.meta.env.PROD && /^https?:$/.test(location.protocol) &&
      typeof DecompressionStream !== 'undefined' && [coachUrl, harbourUrl, transitUrl].includes(url)) {
    try {
      const packed = await fetch(url + '.gzip.bin', {signal: AbortSignal.timeout(20000)});
      if (packed.ok && packed.body) {
        const stream = packed.body.pipeThrough(new DecompressionStream('gzip'));
        const bytes = await new Response(stream).arrayBuffer();
        return delivery[name] ? await checkedModelBytes(bytes, delivery[name]) : bytes;
      }
    } catch {
      // Missing/corrupt compressed file or unsupported streaming. Retry
      // through the standard, independently verified part loader below.
    }
  }
  if (delivery[name]) return loadModelBytes(url, delivery[name], new AbortController().signal, true);
  const response = await fetch(url);
  if (!response.ok) throw Error(name);
  return response.arrayBuffer();
}

async function picture(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}
async function surfacePicture() {
  if (!delivery['surfaces.webp']) return picture(patchesUrl);
  const bytes = await sceneBytes('surfaces.webp', patchesUrl);
  const src = URL.createObjectURL(new Blob([bytes], {type: 'image/webp'}));
  try {
    return await picture(src);
  } finally {
    URL.revokeObjectURL(src);
  }
}

async function materials() {
  // Decode models as their downloads finish, while the surface atlas
  // is still in flight. Only the source bytes/images are shared by rooms.
  const pending = (files ??= [picture(skyUrl), surfacePicture(), sceneBytes('harbour.glb', harbourUrl)]);
  try {
    return await Promise.all([pending[0], pending[1], pending[2].then(parse)]);
  } catch (e) {
    if (files === pending) files = undefined;
    throw e;
  }
}

const parse = async (bytes: ArrayBuffer) => (await new GLTFLoader().parseAsync(bytes, '')).scene;
let pickupBytes: Promise<ArrayBuffer> | undefined;
async function fullPickup() {
  const pending = (pickupBytes ??= sceneBytes('pickup.glb', coachUrl));
  try {
    return await pending;
  } catch (error) {
    if (pickupBytes === pending) pickupBytes = undefined;
    throw error;
  }
}
export async function readPickup() {
  return parse(await fullPickup());
}

// The showroom brings its own car. The scenery only needs the harbour and
// textures, so do not decode or retain an extra copy of the pickup here.
export async function showroomKit() {
  const [sky, atlas, harbour] = await materials();
  return new Kit(sky, atlas, new T.Group(), harbour, new T.Group());
}
let depot: Promise<ArrayBuffer> | undefined;
async function busParts() {
  const pending = (depot ??= sceneBytes('transit.glb', transitUrl));
  try {
    return await pending;
  } catch (error) {
    if (depot === pending) depot = undefined;
    throw error;
  }
}
let scaleModels: Promise<ArrayBuffer> | undefined;
export function preloadMap() {
  const pending = (scaleModels ??= sceneBytes('island-cars.glb', miniaturesUrl));
  return pending.catch(() => {
    if (scaleModels === pending) scaleModels = undefined;
  });
}
async function islandFleet() {
  const bytes = (scaleModels ??= sceneBytes('island-cars.glb', miniaturesUrl));
  try {
    const miniature = await parse(await bytes);
    const coaches = new T.Group();
    for (const name of ['Coach', 'Shuttle']) {
      const part = miniature.getObjectByName(name);
      if (!part) throw Error('Missing miniature ' + name);
      coaches.add(part);
    }
    return {miniature, coaches};
  } catch (e) {
    if (scaleModels === bytes) scaleModels = undefined;
    throw e;
  }
}

export async function workshop(buses = false, map = false, compactProps = false) {
  if (map) {
    // These copies are only a few centimetres across on the twelve islands.
    // Do not clone full vehicle interiors or individual tread blocks per island.
    const [[sky, atlas, harbour], {miniature, coaches}] = await Promise.all([materials(), islandFleet()]);
    return new Kit(sky, atlas, miniature, harbour, coaches, true);
  }
  const [[sky, atlas, landmarks], model, transit] = await Promise.all([
    materials(),
    readPickup(),
    buses ? busParts().then(parse) : new T.Group(),
  ]);
  return new Kit(sky, atlas, model, landmarks, transit, false, compactProps);
}

export class Kit {
  readonly sun = new T.DirectionalLight(0xfff1d1, 3.08);
  readonly fill = new T.DirectionalLight(0xf0f7ff, 0.63);
  readonly ambient = new T.HemisphereLight(0xe7f3ff, 0xffdda9, 0.89);
  readonly groundShadow = tile(96, 96, (c, w) => {
    if (typeof c.createRadialGradient !== 'function') return;
    const g = c.createRadialGradient(48, 48, 2, 48, 48, 47);
    g.addColorStop(0, 'rgba(27,17,14,1)');
    g.addColorStop(0.55, 'rgba(30,25,20,.57)');
    g.addColorStop(1, 'rgba(42,26,15,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
  readonly haloMap = tile(64, 64, (c, w) => {
    if (typeof c.createRadialGradient !== 'function') return;
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.3, '#ffffff88');
    g.addColorStop(1, '#ffffff00');
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
  readonly sky: T.Texture;
  readonly grass: T.Texture;
  readonly grit: T.Texture;
  readonly grain: T.Texture;
  readonly granite: T.Texture;
  readonly planks: T.MeshStandardMaterial;
  readonly stone: T.MeshStandardMaterial;
  readonly cast = new Map<string, T.BufferGeometry>();
  readonly finishes = new Map<number | string, T.Material>();
  readonly flats = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.79});
  readonly satin = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.346, metalness: 0.18});
  readonly bright = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.22, metalness: 0.67});
  readonly ready = new Set<T.Material | T.BufferGeometry | T.Texture>();
  readonly cleanups = new Set<() => void>();
  readonly random = dice(91723);
  constructor(
    sky: HTMLImageElement,
    atlas: HTMLImageElement,
    readonly pickup: T.Group,
    readonly landmarks: T.Group,
    readonly transit: T.Group,
    readonly miniature = false,
    readonly compactProps = false,
  ) {
    this.sky = new T.Texture(sky);
    this.sky.colorSpace = T.SRGBColorSpace;
    this.sky.needsUpdate = true;
    this.sky.wrapS = T.MirroredRepeatWrapping;
    const patch = (x: number, y: number) => {
      const a = atlas.width / 2,
        b = atlas.height / 2;
      const map = tile(512, 512, (c) =>
        c.drawImage(atlas, x * a + 4, y * b + 4, a - 8, b - 8, 0, 0, 512, 512),
      );
      map.wrapS = map.wrapT = T.MirroredRepeatWrapping;
      return map;
    };
    this.grass = patch(0, 0);
    this.grit = patch(1, 0);
    this.grain = patch(0, 1);
    this.granite = patch(1, 1);
    this.planks = this.timber(0xfff3d8);
    this.stone = this.rock(0xe4eddc);
    for (const m of [
      this.sky,
      this.grass,
      this.grit,
      this.grain,
      this.granite,
      this.haloMap,
      this.groundShadow,
      this.flats,
      this.satin,
      this.bright,
    ])
      this.ready.add(m);
    this.landmarks.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      o.receiveShadow = o.castShadow = true;
      const m = o.material as T.MeshStandardMaterial;
      if (m.name === 'Lens') {
        m.emissive.set(0xffbb49);
        m.emissiveIntensity = 0.72;
      }
    });
    this.transit.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true;
    });
    this.pickup.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      o.castShadow = o.receiveShadow = true;
      const m = o.material as T.MeshStandardMaterial;
      if (m.name === 'Glass') {
        m.color.set(0x216483);
        m.metalness = 0.35;
        m.transparent = true;
        m.opacity = 0.79;
        m.depthWrite = false;
      }
      if (m.name === 'Lens') {
        m.emissive.set(0xffca6c);
        m.emissiveIntensity = 0.19;
      }
      if (m.name === 'Birch' || m.name === 'Oak') {
        if (!o.geometry.attributes.uv) {
          const p = o.geometry.attributes.position,
            n = o.geometry.attributes.normal;
          const uvs = [];
          for (let i = 0; i < p.count; i++)
            uvs.push(
              abs(n.getX(i)) > 0.68 ? p.getZ(i) * 0.57 : p.getX(i) * 0.57,
              abs(n.getY(i)) > 0.68 ? p.getZ(i) : p.getY(i),
            );
          o.geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
        }
        m.map = this.grain;
        m.color.set(m.name === 'Birch' ? 0xfff8e4 : 0xbf905f);
      }
    });
  }
  piece = (
    parent: T.Object3D,
    name:
      | 'Beacon'
      | 'Pump'
      | 'Lantern'
      | 'Balloon'
      | 'Valve'
      | 'Wing'
      | 'Bench'
      | 'Pail'
      | 'Suitcase'
      | 'Basket'
      | 'Cone'
      | 'Chest'
      | 'Flowerpot'
      | 'Life'
      | 'Stop'
      | 'Tyre'
      | 'Surf'
      | 'Locker',
    x: number,
    y: number,
    z: number,
    scale = 1,
    yaw = 0,
  ) => {
    const o = this.landmarks.getObjectByName(name)!.clone();
    o.position.set(x, y, z);
    o.rotation.y = yaw;
    o.scale.setScalar(scale);
    parent.add(o);
    return o;
  };
  keep = <A extends T.Material | T.Texture | T.BufferGeometry>(x: A) => {
    this.ready.add(x);
    return x;
  };
  define = (key: string, fn: () => T.BufferGeometry) => {
    if (!this.cast.has(key)) this.cast.set(key, this.keep(fn()));
    return this.cast.get(key)!;
  };
  surface = (tone: Paint) => {
    if (typeof tone !== 'number') return tone;
    if (!this.finishes.has(tone))
      this.finishes.set(tone, this.keep(new T.MeshStandardMaterial({color: tone, roughness: 0.79})));
    return this.finishes.get(tone)!;
  };
  finish = (color: number, r = 0.36, m = 0.13) => {
    const key = [color, r, m].join(':');
    if (!this.finishes.has(key))
      this.finishes.set(key, this.keep(new T.MeshStandardMaterial({color, roughness: r, metalness: m})));
    return this.finishes.get(key) as T.MeshStandardMaterial;
  };
  timber = (color = 0xfff5eb, r = 0.61) => {
    const key = 'wood' + color + r;
    if (!this.finishes.has(key))
      this.finishes.set(
        key,
        this.keep(
          new T.MeshStandardMaterial({
            color,
            roughness: r,
            map: this.grain,
            bumpMap: this.grain,
            bumpScale: 0.011,
          }),
        ),
      );
    return this.finishes.get(key) as T.MeshStandardMaterial;
  };
  rock = (color: number) => {
    const key = 'stone' + color;
    if (!this.finishes.has(key))
      this.finishes.set(
        key,
        this.keep(
          new T.MeshStandardMaterial({
            color,
            roughness: 0.93,
            map: this.granite,
            bumpMap: this.granite,
            bumpScale: 0.016,
          }),
        ),
      );
    return this.finishes.get(key) as T.MeshStandardMaterial;
  };
  put = (g: T.Object3D, geo: T.BufferGeometry, c: Paint, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const n = new T.Mesh(geo, this.surface(c));
    n.position.set(x, y, z);
    n.rotation.set(rx, ry, rz);
    n.castShadow = n.receiveShadow = true;
    g.add(n);
    return n;
  };
  box = (
    g: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: Paint,
    r = 0.04,
    rx = 0,
    ry = 0,
    rz = 0,
    steps = 2,
  ) => {
    if (this.miniature || this.compactProps) steps = Math.min(steps, 1);
    const key = 'b' + [w, h, d, r, steps].join();
    const geo = this.define(key, () =>
      r
        ? new RoundedBoxGeometry(w, h, d, steps, Math.min(r, 0.49 * w, 0.49 * h, 0.49 * d))
        : new T.BoxGeometry(w, h, d),
    );
    return this.put(g, geo, m, x, y, z, rx, ry, rz);
  };
  ball = (
    g: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: Paint,
    detail = true,
  ) => {
    const geo = this.define(detail ? 'sphere' : 'stone', () =>
      detail
        ? this.miniature || this.compactProps
          ? new T.SphereGeometry(1, 12, 8)
          : new T.SphereGeometry(1, 20, 14)
        : new T.IcosahedronGeometry(1, 1),
    );
    const mesh = this.put(g, geo, m, x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  };
  cyl = (
    g: T.Object3D,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    m: Paint,
    rx = 0,
    ry = 0,
    rz = 0,
    rt = r,
    n = 28,
  ) => {
    if (this.miniature || (this.compactProps && n <= 32)) n = Math.min(n, 16);
    const geo = this.define('c' + [r, h, rt, n].join(), () => new T.CylinderGeometry(rt, r, h, n));
    return this.put(g, geo, m, x, y, z, rx, ry, rz);
  };
  ring = (g: T.Object3D, x: number, y: number, z: number, r: number, t: number, m: Paint, rx = 0, ry = 0) => {
    return this.put(
      g,
      this.define('r' + [r, t].join(), () =>
        this.miniature || (this.compactProps && r < 1) ? new T.TorusGeometry(r, t, 5, 20) : new T.TorusGeometry(r, t, 9, 36),
      ),
      m,
      x,
      y,
      z,
      rx,
      ry,
    );
  };
  pipe = (g: T.Object3D, ps: XYZ[], r: number, m: Paint) => {
    const curve = new T.CatmullRomCurve3(ps.map((p) => vec(...p)));
    return this.put(g, new T.TubeGeometry(curve, max(8, ps.length * 4), r, 8, false), m);
  };
  ao = (g: T.Object3D, x: number, y: number, z: number, w: number, d: number, a = 0.48) => {
    if (!this.finishes.has('ao' + a))
      this.finishes.set(
        'ao' + a,
        this.keep(
          new T.MeshBasicMaterial({
            map: this.groundShadow,
            transparent: true,
            opacity: a,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetUnits: -1,
            polygonOffsetFactor: -1,
          }),
        ),
      );
    const mesh = this.put(
      g,
      this.define('pl', () => new T.PlaneGeometry()),
      this.finishes.get('ao' + a)!,
      x,
      y,
      z,
      -PI / 2,
    );
    mesh.scale.set(w, d, 1);
    mesh.castShadow = mesh.receiveShadow = false;
    return mesh;
  };
  halo = (g: T.Object3D, x: number, y: number, z: number, w: number, color: number, a = 0.53) => {
    const m = new T.SpriteMaterial({
      map: this.haloMap,
      opacity: a,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    const item = new T.Sprite(m);
    item.position.set(x, y, z);
    item.scale.setScalar(w);
    g.add(item);
    return item;
  };
  // Batch only rigid siblings. The assembly local origin (steering hinge, winch, etc.) never moves.
  bake = (root: T.Group, miniature = false) => {
    root.updateWorldMatrix(true, true);
    const inv = root.matrixWorld.clone().invert(),
      groups = new Map<T.Material, T.Mesh[]>();
    root.traverse((o) => {
      if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || Array.isArray(o.material) || !o.visible)
        return;
      const m = o.material as T.Material;
      if (m.transparent && !(m instanceof T.MeshBasicMaterial && m.map === this.groundShadow)) return;
      // Miniature replicas can share the same three finishes. Preserve every
      // colour, texture and articulated pivot on their full-size counterparts.
      let key = m;
      if (m instanceof T.MeshStandardMaterial && !m.transparent) {
        if (miniature && !m.map && !m.emissive.getHex())
          key = m.metalness > 0.54 ? this.bright : m.roughness < 0.51 ? this.satin : this.flats;
        else if (!m.map && m.roughness === 0.79 && !m.vertexColors) key = this.flats;
      }
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(o);
    });
    for (const [m, entries] of groups) {
      if (entries.length < 2) continue;
      const batch = entries.map((o) => {
        const geom = o.geometry.index && !miniature ? o.geometry.toNonIndexed() : o.geometry.clone();
        if (miniature && !geom.index)
          geom.setIndex(Array.from({length: geom.attributes.position.count}, (_, i) => i));
        if (miniature) deinterleaveGeometry(geom);
        geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
        if ((m === this.flats || m === this.satin || m === this.bright) && !geom.attributes.color) {
          const count = geom.attributes.position.count,
            col = new Float32Array(count * 3);
          const c = (o.material as T.MeshStandardMaterial).color;
          for (let j = 0; j < count; j++) {
            col[j * 3] = c.r;
            col[j * 3 + 1] = c.g;
            col[j * 3 + 2] = c.b;
          }
          geom.setAttribute('color', new T.BufferAttribute(col, 3));
        }
        if (!geom.attributes.uv)
          geom.setAttribute(
            'uv',
            new T.BufferAttribute(new Float32Array(geom.attributes.position.count * 2), 2),
          );
        return geom;
      });
      const geo = mergeGeometries(batch);
      if (geo) {
        for (const e of entries) {
          e.removeFromParent();
          if (!this.ready.has(e.geometry)) e.geometry.dispose();
        }
        const mesh = this.put(root, geo, m);
        mesh.castShadow = entries.some((e) => e.castShadow);
        mesh.receiveShadow = entries.some((e) => e.receiveShadow);
      }
      batch.forEach((q) => q.dispose());
    }
  };
  dispose(scene: T.Object3D) {
    for (const root of [scene, this.pickup, this.landmarks, this.transit])
      root.traverse((o) => {
        if (!(o instanceof T.Mesh || o instanceof T.Sprite || o instanceof T.Points || o instanceof T.Line))
          return;
        if (o instanceof T.InstancedMesh) o.dispose();
        this.ready.add(o.geometry);
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          this.ready.add(m);
          for (const item of Object.values(m)) if (item instanceof T.Texture) this.ready.add(item);
        }
      });
    for (const o of this.ready) o.dispose();
    for (const fn of this.cleanups) fn();
    this.ready.clear();
    this.cleanups.clear();
    this.cast.clear();
    this.finishes.clear();
  }
}
export const ivory = 0xffedce,
  scarlet = 0xda3c25,
  fir = 0x116958,
  lagoon = 0x16888c,
  gold = 0xffac1e,
  coal = 0x242325;
