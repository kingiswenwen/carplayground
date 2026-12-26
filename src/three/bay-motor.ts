import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {loadPlayVehicle} from './play-model';
import {makeContactShadow, fitContactShadow} from './contact-shadow';
import {budgetStudioTextures} from './studio';
import {disposeModel} from './model';
import {ViewerPaint} from './ViewerPaint';
import {factoryPaint} from '../game/valley/trip';
import {paintHex} from '../domain/showroom-paint';
import {vehicleModel} from '../domain/vehicle-models';

type Spot = {surface: HTMLCanvasElement; id: string; angle: number; off: boolean; needsFrame: boolean};
type Display = {
  car: T.Group;
  size: T.Vector3;
  shadow: ReturnType<typeof makeContactShadow>;
  release: () => void;
};

// Separate little turntables share one GL context. Copy each completed view to
// its own screen and keep just three small, re-usable meshes resident. Nothing
// runs in the background while the shelf is still or out of the viewport.
class Rack {
  private gpu = new T.WebGLRenderer({alpha: true, antialias: true, powerPreference: 'low-power'});
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(30, 1, 0.05, 48);
  private stage = new T.Group();
  private cache = new Map<Spot, Display>();
  private queue = new Set<Spot>();
  private loading?: {target: Spot; abort: AbortController};
  private environment?: T.WebGLRenderTarget;
  private frame = 0;
  private disposed = false;
  constructor() {
    const r = this.gpu;
    r.toneMapping = T.NeutralToneMapping;
    r.toneMappingExposure = 1.04;
    const gl = r.getContext(),
      info = gl.getExtension('WEBGL_debug_renderer_info');
    const weak = info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    const key = new T.DirectionalLight(0xfff8dc, 2.68),
      rim = new T.DirectionalLight(0xdef8ff, 1.73);
    key.position.set(4, 6, 3);
    rim.position.set(-2, 3, -4);
    this.scene.add(new T.HemisphereLight(0xffffff, 0xffddb5, weak ? 1.64 : 0.831), key, rim, this.stage);
    if (!weak) {
      const room = new RoomEnvironment(),
        pm = new T.PMREMGenerator(r);
      try {
        this.environment = pm.fromScene(room, 0.047, 0.1, 70, {size: 32});
        this.scene.environment = this.environment.texture;
        this.scene.environmentIntensity = 0.47;
      } finally {
        pm.dispose();
        room.dispose();
      }
    }
    const parts = [
      [3.109, 0.21, -0.434, 0x113850],
      [3.171, 0.105, -0.29, 0xffb93e],
      [3.083, 0.195, -0.163, 0x138594],
      [3, 0.057, -0.052, 0xffedb6],
      [2.84, 0.034, -0.024, 0xffdf9d],
    ];
    for (const [radius, height, y, color] of parts) {
      const disc = new T.Mesh(
        new T.CylinderGeometry(radius, radius - 0.027, height, 72),
        new T.MeshStandardMaterial({color, roughness: 0.435, metalness: 0.21}),
      );
      disc.position.y = y;
      this.stage.add(disc);
    }
    const hub = new T.Mesh(
      new T.TorusGeometry(2.77, 0.023, 6, 78),
      new T.MeshStandardMaterial({color: 0xd99749, roughness: 0.27, metalness: 0.51}),
    );
    hub.position.y = -0.018;
    hub.rotation.x = Math.PI / 2;
    this.stage.add(hub);
  }
  request(target: Spot, urgent = false) {
    if (target.off || this.disposed) return;
    target.needsFrame = true;
    if (!this.cache.has(target) && this.loading?.target !== target) {
      if (urgent) this.queue = new Set([target, ...this.queue]);
      else this.queue.add(target);
    }
    this.start();
  }
  private start() {
    if (!this.disposed && !this.frame) this.frame = requestAnimationFrame(this.draw);
  }
  private drain = async () => {
    if (this.disposed || this.loading) return;
    const target = this.queue.values().next().value;
    if (!target) return;
    this.queue.delete(target);
    const abort = new AbortController(),
      {signal} = abort;
    this.loading = {target, abort};
    let release: (() => void) | undefined;
    try {
      const {root, bounds} = await loadPlayVehicle(target.id, signal, false);
      const shadow = makeContactShadow();
      let coat: ViewerPaint | undefined;
      release = () => {
        coat?.dispose();
        disposeModel(root);
        disposeModel(shadow);
      };
      await budgetStudioTextures(root, signal, 360000);
      if (signal.aborted || this.disposed || target.off) return;
      const saved = factoryPaint(target.id);
      if (saved) {
        coat = new ViewerPaint(root, vehicleModel(target.id)!, bounds);
        coat.setPaint(paintHex(saved), saved.finish);
      }
      const size = bounds.getSize(new T.Vector3());
      fitContactShadow(shadow, root, size, true);
      this.cache.set(target, {car: root, shadow, size, release});
      release = undefined;
      if (this.cache.size > 3) {
        const oldest = this.cache.keys().next().value!;
        this.cache.get(oldest)?.release();
        this.cache.delete(oldest);
      }
    } catch {
      // The reviewed image stays in place if the device can't open this particular model.
    } finally {
      release?.();
      this.loading = undefined;
      this.start();
    }
  };
  private draw = () => {
    this.frame = 0;
    if (this.disposed) return;
    for (const [spot, model] of this.cache) {
      if (spot.off || !spot.needsFrame) continue;
      spot.needsFrame = false;
      const {surface} = spot;
      const scale = Math.min(1.8, 536 / surface.clientWidth, 360 / surface.clientHeight);
      const width = Math.ceil(surface.clientWidth * scale),
        height = Math.ceil(surface.clientHeight * scale);
      const ctx = surface.getContext('2d');
      if (!width || !height || !ctx) continue;
      const yaw = spot.angle,
        d = 11.23;
      const ratio = width / height;
      // Match the idle miniature's 3:2 plinth even in a wide iPad bay.
      // Allow extra headroom for delivery trucks and vans.
      const half = Math.max(3.31 / (0.95 * ratio), 2.207, model.size.y * 0.51 + 1.12);
      const h = 0.385 + Math.max(0, model.size.y - 1.36) * 0.414;
      const pitch = 0.195;
      const camera = this.camera;
      camera.aspect = ratio;
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(half / d));
      camera.position.set(
        d * Math.cos(pitch) * Math.sin(yaw),
        h + d * Math.sin(pitch),
        d * Math.cos(pitch) * Math.cos(yaw),
      );
      camera.lookAt(0, h, 0);
      camera.updateProjectionMatrix();
      surface.width = width;
      surface.height = height;
      this.scene.add(model.car, model.shadow);
      try {
        this.gpu.setSize(width, height, false);
        this.gpu.render(this.scene, camera);
        if (this.gpu.getContext().isContextLost()) continue;
        ctx.drawImage(this.gpu.domElement, 0, 0);
        surface.dataset.car = spot.id;
        surface.dataset.yaw = yaw.toFixed(3);
      } finally {
        model.car.removeFromParent();
        model.shadow.removeFromParent();
      }
    }
    void this.drain();
  };
  forget(spot: Spot) {
    spot.off = true;
    this.queue.delete(spot);
    if (this.loading?.target === spot) this.loading.abort.abort();
    this.cache.get(spot)?.release();
    this.cache.delete(spot);
  }
  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.loading?.abort.abort();
    for (const model of this.cache.values()) model.release();
    this.cache.clear();
    this.queue.clear();
    this.environment?.dispose();
    disposeModel(this.stage);
    this.gpu.dispose();
    this.gpu.forceContextLoss();
  }
}

let rack: Rack | undefined;
let instances = 0;
let cleanup: ReturnType<typeof setTimeout> | undefined;
export function registerBay(surface: HTMLCanvasElement, id: string, angle: number) {
  const target = {surface, id, angle, off: false, needsFrame: true};
  const owner = (rack ??= new Rack());
  clearTimeout(cleanup);
  instances++;
  owner.request(target);
  return {
    turn(amount: number) {
      target.angle = amount;
      owner.request(target, true);
    },
    close() {
      if (target.off) return;
      owner.forget(target);
      if (--instances === 0)
        cleanup = setTimeout(() => {
          if (!instances && rack === owner) {
            owner.dispose();
            rack = undefined;
          }
        }, 640);
    },
  };
}
