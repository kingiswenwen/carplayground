import {makeContactShadow, fitContactShadow} from './contact-shadow';
import {ViewerPaint, viewerPaintSelection} from './ViewerPaint';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadModelBytes} from './model-bytes';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {assetUrl} from '../domain/content';
import {vehicleModel} from '../domain/vehicle-models';
import {displayPose, studioModel, turntablePickup} from './motor-show';
import {workshop, type Kit} from '../game/valley/kit';
import {pavilion} from '../game/valley/pavilion';
import {disposeModel, fitRoadVehicle} from './model';
import {studioFloor, budgetStudioTextures} from './studio';
import {isWindow, vehicleSurface} from './vehicle-surface';
import {isVehicleLampName} from './part-names';
import {paintHex, type ShowroomPaint} from '../domain/showroom-paint';
import {paintedPreview, compactPreview, updatePreview} from '../domain/paint-preview';
import {MIN_VEHICLE_ZOOM, MAX_VEHICLE_ZOOM, VEHICLE_ZOOM_STEP} from '../domain/vehicle-view';

/** One context and studio per viewer. Changing cars replaces only the vehicle. */
export class VehicleRenderer {
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(36, 1, 0.05, 120);
  private orbit = new T.PerspectiveCamera();
  private controls: OrbitControls;
  private observer: ResizeObserver;
  private floor = studioFloor();
  private platform = new T.Group();
  private hall?: T.Group;
  private kit?: Kit;
  private entered = 0;
  private portrait = false;
  private lastRotation = 0;
  private contactShadow = makeContactShadow();
  private environment?: T.WebGLRenderTarget;
  private skipEnvironment = false;
  private root?: T.Group;
  private removed: T.Object3D[] = [];
  private bounds?: T.Box3;
  private lamps = new Map<T.MeshStandardMaterial, {color: T.Color; intensity: number}>();
  private paint?: ViewerPaint;
  private abort?: AbortController;
  private timer?: ReturnType<typeof setTimeout>;
  private proofTimer?: ReturnType<typeof setTimeout>;
  private proof = '';
  private epoch = 0;
  private disposed = false;
  private needsRender = true;
  private frame = 0;
  private aspect = 1;
  private reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private carId = '';
  private first = false;
  private down: {id: number; x: number; y: number} | null = null;
  private pointers = new Set<number>();
  private lights = false;
  private software = false;
  private reportedZoom = 100;
  private trackpadZoom = 1;
  private touchAxis?: {x: number; y: number; direction?: 'horizontal' | 'vertical'};
  constructor(
    private box: HTMLDivElement,
    private onReady: (carId: string) => void,
    private onUnavailable: () => void,
    private onZoom: (percent: number) => void,
  ) {
    this.renderer = new T.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'high-performance'});
    const renderer = this.renderer,
      canvas = renderer.domElement;
    const gl = renderer.getContext(),
      debug = gl.getExtension('WEBGL_debug_renderer_info');
    const software =
      !!debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
    // Keep the real mesh and authored textures. Software GPUs use a lighter
    // studio and input-driven frames instead of spending seconds on inertia.
    this.software = software;
    canvas.dataset.quality = software ? 'simple' : 'full';
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.toneMappingExposure = 1.09;
    renderer.shadowMap.enabled = !software;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    this.scene.background = new T.Color('#8ad9f3');
    this.scene.fog = new T.Fog('#b9e7fa', 15, 40);
    this.scene.environmentIntensity = 0.53;
    this.scene.add(new T.HemisphereLight('#eff6ff', '#e4ccaa', software ? 0.92 : 0.5));
    const sun = new T.DirectionalLight('#fff5e0', 2.35);
    sun.position.set(-3.862, 7.2, 4.87);
    sun.castShadow = !software;
    sun.shadow.mapSize.set(1536, 1536);
    Object.assign(sun.shadow.camera, {left: -4, right: 4, top: 4, bottom: -4, near: 0.1, far: 22});
    sun.shadow.radius = 3.75;
    sun.shadow.normalBias = 0.01;
    sun.shadow.bias = -0.00012;
    this.scene.add(sun);
    const fill = new T.DirectionalLight('#e1edff', software ? 0.91 : 1.06);
    fill.position.set(5, 2, -4);
    this.scene.add(fill);
    this.platform.add(this.contactShadow);
    this.scene.add(this.floor, this.platform);
    void workshop()
      .then((kit) => {
        if (this.disposed) {
          kit.dispose(kit.pickup);
          return;
        }
        this.kit = kit;
        this.hall = pavilion(kit);
        this.hall.visible = !this.portrait;
        this.scene.add(this.hall);
        this.invalidate();
      })
      .catch((error) => console.warn('展台陈列未能加载', error));
    canvas.className = 'vehicle-webgl';
    canvas.setAttribute('aria-label', '立体汽车，拖动或按方向键旋转，双指或按加减键缩放');
    canvas.setAttribute('role', 'application');
    canvas.tabIndex = 0;
    box.append(canvas);
    this.orbit.position.set(5, 1.81, 6).normalize();
    this.controls = new OrbitControls(this.orbit, canvas);
    this.controls.enablePan = false;
    this.controls.enableDamping = !software && !this.reduceMotion.matches;
    this.controls.dampingFactor = 0.12;
    this.controls.addEventListener('change', this.invalidate);
    this.controls.minDistance = 100 / MAX_VEHICLE_ZOOM;
    this.controls.maxDistance = 100 / MIN_VEHICLE_ZOOM;
    this.controls.minPolarAngle = 0.12;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.rotateSpeed = 0.65;
    // OrbitControls sets touch-action:none on connect. Let vertical swipes
    // scroll out of the exhibit while the canvas owns horizontal rotation.
    canvas.style.touchAction = 'pan-y';
    canvas.addEventListener('wheel', this.wheel, {passive: false, capture: true});
    canvas.addEventListener('touchstart', this.touchStart, {passive: false});
    canvas.addEventListener('touchmove', this.touchMove, {passive: false});
    canvas.addEventListener('gesturestart', this.gestureStart);
    canvas.addEventListener('gesturechange', this.gestureChange);
    canvas.addEventListener('pointerdown', this.start);
    canvas.addEventListener('pointerup', this.end, true);
    canvas.addEventListener('pointercancel', this.cancel);
    canvas.addEventListener('lostpointercapture', this.cancel);
    canvas.addEventListener('keydown', this.key);
    canvas.addEventListener('webglcontextlost', this.lost);
    this.reduceMotion.addEventListener('change', this.updateMotion);
    document.addEventListener('visibilitychange', this.invalidate);
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(box);
    this.resize();
  }
  private requestFrame() {
    if (!this.frame && !this.disposed && !document.hidden && this.root && this.bounds)
      this.frame = requestAnimationFrame(this.render);
  }
  private invalidate = () => {
    this.needsRender = true;
    this.requestFrame();
  };
  private updateMotion = () => {
    this.controls.enableDamping = !this.software && !this.reduceMotion.matches;
    this.invalidate();
  };
  private resize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.box.clientWidth),
      h = Math.max(1, this.box.clientHeight);
    // Preserve a sharp one-pixel-per-CSS-pixel view at typical phone sizes and
    // cap the cost of larger software-rendered canvases.
    const ratio = Math.min(devicePixelRatio, this.software ? Math.min(1, 900 / Math.max(w, h)) : 1.5);
    if (this.renderer.getPixelRatio() !== ratio) this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.aspect = w / h;
    this.invalidate();
  };
  private clearCar() {
    this.abort?.abort();
    clearTimeout(this.timer);
    clearTimeout(this.proofTimer);
    this.proof = '';
    this.bounds = undefined;
    this.contactShadow.visible = false;
    this.lamps.clear();
    this.paint?.dispose();
    this.paint = undefined;
    this.down = null;
    this.pointers.clear();
    if (this.root) {
      disposeModel(new T.Group().add(this.root, ...this.removed));
      this.root = undefined;
    }
    this.removed = [];
  }
  async load(id: string) {
    const spec = studioModel(id);
    if (!spec) {
      this.fail();
      return;
    }
    if (this.disposed) return;
    const canvas = this.renderer.domElement;
    canvas.style.visibility = 'hidden';
    this.renderer.clear();
    const epoch = ++this.epoch;
    this.clearCar();
    this.first = true;
    this.carId = spec.id;
    this.lights = false;
    canvas.dataset.ready = 'false';
    canvas.dataset.paint = 'original';
    canvas.dataset.finish = 'original';
    delete canvas.dataset.car;
    delete canvas.dataset.lights;
    const abort = new AbortController();
    this.abort = abort;
    this.timer = setTimeout(() => {
      if (epoch === this.epoch) this.fail();
    }, 30000);
    try {
      // Fetch before compiling the studio, so transport errors recover promptly.
      const registered = vehicleModel(spec.id);
      const retrieve = async () => {
        if (!registered) return {scene: await turntablePickup()};
        const bytes = await loadModelBytes(assetUrl('model-' + spec.id), registered, abort.signal);
        if (this.disposed || epoch !== this.epoch) return;
        return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, '');
      };
      const gltf = await retrieve();
      if (!gltf) return;
      if (this.disposed || epoch !== this.epoch) {
        disposeModel(gltf.scene);
        return;
      }
      await budgetStudioTextures(gltf.scene, abort.signal);
      if (this.disposed || epoch !== this.epoch) {
        disposeModel(gltf.scene);
        return;
      }
      clearTimeout(this.timer);
      this.root = gltf.scene;
      this.root.traverse((object) => {
        if (object instanceof T.Line || object instanceof T.Points) object.visible = false;
      });
      for (const name of spec.excludedNodes) {
        const clean = name.replace(/\s/g, '_').replace(/[\[\]\.:\/]/g, '');
        const object = this.root.getObjectByName(name) || this.root.getObjectByName(clean);
        if (object) {
          object.removeFromParent();
          this.removed.push(object);
        }
      }
      const surfaces = viewerPaintSelection(spec),
        tinted = new Set<T.Material>();
      this.root.traverse((object) => {
        if (object instanceof T.Mesh) {
          object.receiveShadow = true;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          // Bumpers and undertrays are often separate from the paint. Include the
          // solid shell in the one-time shadow pass so it does not cast a hollow outline.
          object.castShadow = materials.some(
            (material) => material.visible && !material.transparent && material.opacity > 0.9,
          );
          for (const material of materials) {
            if (!(material instanceof T.MeshStandardMaterial)) continue;
            if (spec.paintMaterials.includes(material.name)) {
              if (spec.recalculateNormals) {
                const original = object.geometry;
                object.geometry = toCreasedNormals(original, Math.PI / 4);
                if (original !== object.geometry) original.dispose();
              }
              if (!spec.preservePaint) material.color.set(spec.color);
            }
            const selected = surfaces.materials.includes(material.name);
            if (!selected && material.transparent && !material.map && isWindow(material.name)) {
              if (!tinted.has(material)) material.color.multiply(new T.Color(0.24, 0.36, 0.48));
              tinted.add(material);
            }
            Object.assign(
              material,
              vehicleSurface(
                material.name,
                selected && surfaces.mode === 'body',
                selected && surfaces.mode === 'masked',
                material.roughness,
                material.metalness,
                !!(material.roughnessMap || material.metalnessMap),
              ),
            );
            if (spec.lampMaterials.includes(material.name) || isVehicleLampName(material.name))
              this.lamps.set(material, {
                color: material.emissive.clone(),
                intensity: material.emissiveIntensity,
              });
          }
        }
      });
      this.bounds = fitRoadVehicle(this.root, spec.rotationY);
      this.paint = new ViewerPaint(this.root, spec, this.bounds, !this.software);
      this.platform.rotation.y = 0;
      this.platform.updateMatrixWorld();
      this.platform.add(this.root);
      const size = this.bounds.getSize(new T.Vector3());
      fitContactShadow(this.contactShadow, this.root, size, this.software);
      this.controls.target.set(0, 0, 0);
      // Hold the orbit while comparing silhouettes on the same turntable.
      this.reportedZoom = Number.NaN;
      this.controls.update();
      if (!this.software && !this.environment && !this.skipEnvironment) {
        const room = new RoomEnvironment(),
          pmrem = new T.PMREMGenerator(this.renderer);
        try {
          // Long softboxes reflect the shoulder and belt lines as the car turns.
          const strip = new T.Mesh(
            new T.BoxGeometry(19, 0.72, 0.12),
            new T.MeshBasicMaterial({color: new T.Color(6, 6.4, 7)}),
          );
          strip.position.set(0, 7, -12);
          room.add(strip);
          const opposite = strip.clone();
          opposite.position.set(0, 10, 12);
          room.add(opposite);
          const band = new T.Mesh(
            new T.BoxGeometry(0.12, 1.73, 17),
            new T.MeshBasicMaterial({color: new T.Color(4.21, 4.43, 5.3)}),
          );
          band.position.set(-9.4, 4.91, 0);
          room.add(band);
          this.environment = pmrem.fromScene(room, 0.04, 0.1, 100, {size: 128});
          this.scene.environment = this.environment.texture;
        } catch {
          this.skipEnvironment = true;
          // A missing reflection map should not hide a valid car.
          this.scene.add(new T.HemisphereLight(0xf0f6ff, 0xeadbd0, 0.44));
        } finally {
          room.dispose();
          pmrem.dispose();
        }
      }
      this.entered = this.reduceMotion.matches || this.software ? 0 : performance.now();
      this.renderer.shadowMap.needsUpdate = true;
      this.resize();
    } catch (error) {
      if (this.disposed || epoch !== this.epoch) return;
      console.warn('车辆模型未能打开', error);
      this.fail();
    }
  }
  private fail() {
    if (this.disposed) return;
    this.dispose();
    this.onUnavailable();
  }
  setPaint(paint: ShowroomPaint | null) {
    const canvas = this.renderer.domElement,
      color = paint ? paintHex(paint) : null;
    const key = color ?? 'original',
      finish = paint?.finish ?? 'original';
    if (!this.paint || (canvas.dataset.paint === key && canvas.dataset.finish === finish)) return;
    this.paint.setPaint(color, paint?.finish ?? 'gloss');
    canvas.dataset.paint = key;
    canvas.dataset.finish = finish;
    clearTimeout(this.proofTimer);
    this.proof = '';
    if (!paint) updatePreview(this.carId, '');
    else if (!paintedPreview(this.carId)) {
      // Take a single sample once the child has stopped moving the sliders.
      this.proofTimer = setTimeout(() => {
        this.proof = key + '/' + finish;
        this.invalidate();
      }, 140);
    }
    this.invalidate();
  }
  // A seamless light tent lets a child isolate paint, glass and wheel details.
  // The booth and the print use the same pose and actual car, including the lamps.
  photoMode(on: boolean) {
    this.portrait = on;
    if (this.hall) this.hall.visible = !on;
    this.floor.visible = !on;
    this.scene.background = new T.Color(on ? 0xe3f5fa : 0x8ad9f3);
    this.renderer.domElement.dataset.booth = on ? 'photo' : 'quay';
    this.invalidate();
  }
  // Render the actual model and its paint mask under the studio lights. The
  // camera and the turntable are independent of the child's current orbit.
  // Keep the same drawing buffer, then repaint the main view in the same frame.
  miniature(width: number) {
    if (this.disposed || !this.bounds || !this.root) return;
    const gpu = this.renderer,
      canvas = gpu.domElement;
    const w = Math.min(width, canvas.width, Math.floor((canvas.height * 5) / 3));
    if (w < 64 || gpu.getContext().isContextLost()) return;
    const h = Math.round(0.6 * w),
      camera = this.camera.clone();
    const plate = document.createElement('canvas');
    plate.width = w;
    plate.height = h;
    const ctx = plate.getContext('2d');
    if (!ctx) return;
    const dpi = gpu.getPixelRatio(),
      viewport = gpu.getViewport(new T.Vector4());
    const yaw = this.platform.rotation.y,
      back = this.scene.background;
    const floor = this.floor.visible,
      hall = this.hall?.visible;
    try {
      const size = this.bounds.getSize(new T.Vector3());
      const pitch = 0.241,
        d = 11.23,
        y = size.y * 0.43;
      const half = Math.max((2.795 * h) / w, size.y * 0.535 + 0.636);
      camera.zoom = 1;
      camera.aspect = w / h;
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(half / d));
      camera.position.set(0, y + d * Math.sin(pitch), d * Math.cos(pitch));
      camera.lookAt(0, y, 0);
      camera.updateProjectionMatrix();
      this.scene.background = null;
      this.floor.visible = false;
      if (this.hall) this.hall.visible = false;
      this.platform.rotation.y = -0.596;
      this.paint?.align(this.platform);
      gpu.setViewport(0, 0, w / dpi, h / dpi);
      gpu.shadowMap.needsUpdate = true;
      gpu.render(this.scene, camera);
      ctx.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
      return plate;
    } finally {
      this.scene.background = back;
      this.floor.visible = floor;
      if (this.hall) this.hall.visible = !!hall;
      this.platform.rotation.y = yaw;
      this.paint?.align(this.platform);
      gpu.setViewport(viewport);
      gpu.shadowMap.needsUpdate = true;
    }
  }
  capture() {
    if (this.disposed || !this.bounds || !this.root || !this.portrait) return;
    const gpu = this.renderer;
    const w = 1152,
      h = 652;
    const print = document.createElement('canvas');
    print.width = w;
    print.height = h;
    const ctx = print.getContext('2d');
    if (!ctx) return;
    const camera = this.camera.clone();
    const size = gpu.getSize(new T.Vector2()),
      ratio = gpu.getPixelRatio();
    try {
      gpu.setPixelRatio(1);
      gpu.setSize(w, h, false);
      displayPose(camera, this.orbit, this.bounds, w / h);
      gpu.render(this.scene, camera);
      ctx.drawImage(gpu.domElement, 0, 0, w, h);
      for (const quality of [0.93, 0.82, 0.69]) {
        const jpeg = print.toDataURL('image/jpeg', quality);
        if (jpeg.startsWith('data:image/jpeg;base64,/9j/') && jpeg.length <= 340000) return jpeg;
      }
    } finally {
      gpu.setSize(size.x, size.y, false);
      gpu.setPixelRatio(ratio);
      this.invalidate();
    }
  }
  private setZoom(zoom: number) {
    this.orbit.position.setLength(
      T.MathUtils.clamp(1 / zoom, this.controls.minDistance, this.controls.maxDistance),
    );
    this.invalidate();
  }
  adjustZoom(percent: number) {
    if (this.bounds) this.setZoom(1 / this.orbit.position.length() + percent / 100);
  }
  resetView() {
    if (!this.bounds) return;
    const damping = this.controls.enableDamping;
    this.controls.enableDamping = false;
    this.controls.update();
    this.controls.reset();
    this.controls.enableDamping = damping;
  }
  private wheel = (event: WheelEvent) => {
    // Keep the normal wheel for page scrolling. Trackpad pinch generally arrives as Ctrl+wheel.
    event.stopImmediatePropagation();
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    if (this.bounds)
      this.setZoom(
        (1 / this.orbit.position.length()) * Math.exp(-event.deltaY * (event.deltaMode === 1 ? 0.06 : 0.009)),
      );
  };
  private touchStart = (event: TouchEvent) => {
    if (event.targetTouches.length > 1) {
      this.touchAxis = undefined;
      if (event.cancelable) event.preventDefault();
      return;
    }
    const touch = event.targetTouches[0];
    this.touchAxis = touch ? {x: touch.clientX, y: touch.clientY} : undefined;
  };
  private touchMove = (event: TouchEvent) => {
    // Back up touch-action on browsers that still attempt page zoom or navigation.
    if (event.targetTouches.length > 1) {
      if (event.cancelable) event.preventDefault();
      return;
    }
    const touch = event.targetTouches[0],
      axis = this.touchAxis;
    if (!touch || !axis) return;
    const dx = Math.abs(touch.clientX - axis.x),
      dy = Math.abs(touch.clientY - axis.y);
    if (!axis.direction && Math.max(dx, dy) >= 6) axis.direction = dx > dy ? 'horizontal' : 'vertical';
    if (axis.direction === 'horizontal' && event.cancelable) event.preventDefault();
  };
  private gestureStart = (event: Event) => {
    event.preventDefault();
    this.trackpadZoom = 1 / this.orbit.position.length();
  };
  private gestureChange = (event: Event) => {
    event.preventDefault();
    const scale = (event as Event & {scale?: number}).scale;
    if (this.bounds && !this.pointers.size && scale && Number.isFinite(scale))
      this.setZoom(this.trackpadZoom * scale);
  };
  private start = (event: PointerEvent) => {
    this.pointers.add(event.pointerId);
    this.down = this.pointers.size === 1 ? {id: event.pointerId, x: event.clientX, y: event.clientY} : null;
  };
  private cancel = (event: PointerEvent) => {
    this.pointers.delete(event.pointerId);
    this.down = null;
  };
  private end = (event: PointerEvent) => {
    this.pointers.delete(event.pointerId);
    const down = this.down;
    this.down = null;
    if (
      !this.root ||
      !down ||
      down.id !== event.pointerId ||
      this.pointers.size ||
      Math.hypot(event.clientX - down.x, event.clientY - down.y) > 9
    )
      return;
    const rect = this.renderer.domElement.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        (-(event.clientY - rect.top) / rect.height) * 2 + 1,
      ),
      this.camera,
    );
    if (!ray.intersectObject(this.root, true).length || !this.lamps.size) return;
    this.lights = !this.lights;
    this.lamps.forEach((base, m) => {
      m.emissive.copy(this.lights ? new T.Color('#fff6d4') : base.color);
      m.emissiveIntensity = this.lights ? 2 : base.intensity;
    });
    this.renderer.domElement.dataset.lights = this.lights ? 'on' : 'off';
    this.invalidate();
  };
  private key = (event: KeyboardEvent) => {
    if (['+', '=', '-', '_', '0', 'Home'].includes(event.key)) {
      event.preventDefault();
      if (event.key === '0' || event.key === 'Home') this.resetView();
      else this.adjustZoom(['-', '_'].includes(event.key) ? -VEHICLE_ZOOM_STEP : VEHICLE_ZOOM_STEP);
      return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const sphere = new T.Spherical().setFromVector3(this.orbit.position);
    sphere.theta += event.key === 'ArrowLeft' ? 0.25 : event.key === 'ArrowRight' ? -0.25 : 0;
    sphere.phi = T.MathUtils.clamp(
      sphere.phi + (event.key === 'ArrowUp' ? -0.15 : event.key === 'ArrowDown' ? 0.15 : 0),
      0.12,
      Math.PI * 0.48,
    );
    this.orbit.position.setFromSpherical(sphere);
    this.controls.update();
    this.invalidate();
  };
  private lost = (event: Event) => {
    event.preventDefault();
    this.fail();
  };
  private render = () => {
    if (this.disposed) return;
    let settling = false;
    if (!document.hidden && this.root && this.bounds) {
      const changed = this.controls.update();
      settling = changed && this.controls.enableDamping;
      if (changed || this.needsRender || this.entered) {
        // Elevation can change during a drag. Refit without changing the user's zoom.
        const distance = displayPose(this.camera, this.orbit, this.bounds, this.aspect);
        if (this.scene.fog instanceof T.Fog) {
          this.scene.fog.near = distance + 6.24;
          this.scene.fog.far = distance + 30;
        }
        const t = this.entered ? Math.min(1, (performance.now() - this.entered) / 540) : 1;
        const turn = -Math.atan2(this.orbit.position.x, this.orbit.position.z);
        this.platform.rotation.y = turn - 0.79 * (1 - t) ** 3;
        this.paint?.align(this.platform);
        if (Math.abs(this.lastRotation - this.platform.rotation.y) > 0.00001) {
          this.renderer.shadowMap.needsUpdate = true;
          this.lastRotation = this.platform.rotation.y;
        }
        if (t < 1) settling = true;
        else this.entered = 0;
        if (this.proof) {
          const tag = this.proof;
          this.proof = '';
          try {
            const plate = this.miniature(268);
            if (plate) updatePreview(this.carId, tag, compactPreview(plate));
          } catch {
            // Storage or canvas export can be unavailable. Keep the live 3D view.
          }
        }
        try {
          this.renderer.render(this.scene, this.camera);
        } catch {
          this.fail();
          return;
        }
        const canvas = this.renderer.domElement,
          zoom = Math.round(this.camera.zoom * 100);
        canvas.dataset.yaw = String(Math.atan2(this.orbit.position.z, this.orbit.position.x));
        canvas.dataset.zoom = String(zoom);
        canvas.dataset.car = this.carId;
        canvas.dataset.ready = 'true';
        canvas.dataset.source = 'reviewed-gltf';
        canvas.style.visibility = '';
        this.needsRender = false;
        if (zoom !== this.reportedZoom) {
          this.reportedZoom = zoom;
          this.onZoom(zoom);
        }
        if (this.first) {
          this.first = false;
          this.onReady(this.carId);
        }
      }
    }
    this.frame = 0;
    if (settling || this.needsRender) this.requestFrame();
  };
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    ++this.epoch;
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.controls.removeEventListener('change', this.invalidate);
    this.controls.dispose();
    this.clearCar();
    this.reduceMotion.removeEventListener('change', this.updateMotion);
    document.removeEventListener('visibilitychange', this.invalidate);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.start);
    canvas.removeEventListener('pointerup', this.end, true);
    canvas.removeEventListener('pointercancel', this.cancel);
    canvas.removeEventListener('lostpointercapture', this.cancel);
    canvas.removeEventListener('keydown', this.key);
    canvas.removeEventListener('webglcontextlost', this.lost);
    canvas.removeEventListener('wheel', this.wheel, true);
    canvas.removeEventListener('touchstart', this.touchStart);
    canvas.removeEventListener('touchmove', this.touchMove);
    canvas.removeEventListener('gesturestart', this.gestureStart);
    canvas.removeEventListener('gesturechange', this.gestureChange);
    this.scene.traverse((node) => {
      if (node instanceof T.DirectionalLight) node.dispose();
    });
    if (this.kit) this.kit.dispose(this.hall ?? this.kit.pickup);
    this.environment?.dispose();
    disposeModel(this.floor);
    disposeModel(this.contactShadow);
    canvas.remove();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
