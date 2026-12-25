import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import street from '../../content/miniature-town.json';
import {assetUrl} from '../domain/content';
import {matStops, type MatState} from '../game/playroom/drive-mat';
import {matCamera, matGround, matFrame} from '../game/playroom/mat-projection';
import {fitContactShadow, makeContactShadow} from './contact-shadow';
import {disposeModel} from './model';
import {loadModelBytes} from './model-bytes';
import {batchSolids} from './road-batches';
import {loadPlayVehicle, type PlayVehicle} from './play-model';

const {width, height, distance, elevation, fov} = matCamera;
const pitch = T.MathUtils.degToRad(elevation);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// The SVG layer owns all input and state. Nothing in this scene is raycast
// for gameplay. A failed model or context can be removed mid-drag.
export class StreetRenderer {
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(fov, width / height, 0.1, 100);
  private sun = new T.DirectionalLight(0xfff1d7, 2.55);
  private environment?: T.WebGLRenderTarget;
  private vehicle = new T.Group();
  private rotor?: T.Object3D;
  private facades: {center: {x: number; y: number}; material: T.Material}[] = [];
  private tires: T.Group[] = [];
  private prints = new T.InstancedMesh(
    new T.PlaneGeometry(0.22, 0.112),
    new T.MeshBasicMaterial({color: 0x714328, transparent: true, opacity: 0.76, depthWrite: false}),
    130,
  );
  private dirt = new T.Uniform(0);
  private carInverse = new T.Uniform(new T.Matrix4());
  private abort = new AbortController();
  private resize: ResizeObserver;
  private initialized = false;
  private last?: MatState;
  private simple = false;
  private disposed = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private failed: () => void,
  ) {
    this.renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: false, powerPreference: 'low-power'});
    const r = this.renderer,
      gl = r.getContext(),
      debug = gl.getExtension('WEBGL_debug_renderer_info');
    this.simple =
      !!debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
    r.toneMapping = T.NeutralToneMapping;
    r.toneMappingExposure = 1.06;
    this.camera.position.set(0, distance * Math.sin(pitch), distance * Math.cos(pitch));
    this.camera.lookAt(0, 0, 0);
    this.camera.setViewOffset(width, height, matFrame.left, matFrame.top, matFrame.width, matFrame.height);
    r.setClearColor(0xc5e5ef, 1);
    r.info.autoReset = false;
    this.scene.fog = new T.Fog(0xd7efec, 26, 46);
    this.scene.add(new T.HemisphereLight(0xe6f6ff, 0xffd0a2, this.simple ? 1.32 : 0.89));
    this.sun.position.set(-12, 20, 8);
    if (!this.simple) {
      // The atlas shades the road. Cache a single pass only for local details
      // like eaves, window frames and benches. Moving parts never cast into it.
      r.shadowMap.enabled = true;
      r.shadowMap.type = T.PCFShadowMap;
      r.shadowMap.autoUpdate = false;
      r.shadowMap.needsUpdate = true;
      this.sun.castShadow = true;
      Object.assign(this.sun.shadow.camera, {left: -16, right: 16, bottom: -16, top: 16, near: 0.2, far: 55});
      this.sun.shadow.mapSize.set(1536, 1536);
      this.sun.shadow.bias = -0.0002;
      this.sun.shadow.normalBias = 0.024;
      this.sun.shadow.radius = 3;
    }
    this.scene.add(this.sun);
    this.scene.children.forEach((node) => node.layers.enable(1));
    this.prints.frustumCulled = false;
    this.prints.count = 0;
    this.scene.add(this.vehicle, this.prints);
    this.resize = new ResizeObserver(this.refresh);
    this.resize.observe(canvas);
    canvas.addEventListener('webglcontextlost', this.contextLost);
    document.addEventListener('visibilitychange', this.refresh);
  }

  private contextLost = (e: Event) => {
    e.preventDefault();
    this.failed();
  };
  private refresh = () => {
    if (!this.initialized || document.hidden || this.disposed) return;
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (w < 1 || h < 1) return;
    const ratio = Math.min(devicePixelRatio, this.simple ? 1 : 2, (this.simple ? 750 : 1500) / w);
    this.renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
    this.draw();
  };

  async load(id: string) {
    const {signal} = this.abort;
    const town = loadModelBytes(assetUrl(street.id), street, signal).then(async (bytes) => {
      signal.throwIfAborted();
      const {scene} = await loader.parseAsync(bytes, '');
      if (this.disposed) {
        disposeModel(scene);
        return;
      }
      this.build(scene);
    });
    const car = loadPlayVehicle(id, signal).then((model) => {
      if (this.disposed) {
        disposeModel(model.root);
        return;
      }
      this.addCar(model);
    });
    await Promise.all([car, town]);
    if (this.disposed) return;
    if (!this.simple) {
      const room = new RoomEnvironment(),
        pmrem = new T.PMREMGenerator(this.renderer);
      try {
        this.environment = pmrem.fromScene(room, 0.06, 0.1, 100, {size: 64});
        this.scene.environment = this.environment.texture;
        this.scene.environmentIntensity = 0.32;
      } catch {
        // Lighting is optional on limited GPU configurations.
        const fallback = new T.HemisphereLight(0xfff6ec, 0xefd8b5, 0.38);
        fallback.layers.enable(1);
        this.scene.add(fallback);
      } finally {
        room.dispose();
        pmrem.dispose();
      }
    }
    this.canvas.dataset.car = id;
    this.initialized = true;
    this.refresh();
  }

  private build(town: T.Group) {
    town.updateMatrixWorld(true);
    const batches = new Map<T.BufferGeometry, {sample: T.Mesh; poses: T.Matrix4[]}>();
    for (const node of [...town.children]) {
      const part = node.userData.part;
      if (part === 'wash' || part === 'mill' || part === 'sails') {
        node.traverse((mesh) => {
          if (!(mesh instanceof T.Mesh) || !(mesh.material instanceof T.Material)) return;
          const material = mesh.material.clone();
          mesh.material = material;
          this.facades.push({center: part === 'wash' ? matStops.wash : matStops.mill, material});
        });
      }
      if (node.userData.role === 'rotor') {
        this.rotor = node;
        this.scene.add(node);
        continue;
      }
      node.traverse((mesh) => {
        if (!(mesh instanceof T.Mesh)) return;
        let batch = batches.get(mesh.geometry);
        if (!batch) {
          batch = {sample: mesh, poses: []};
          batches.set(mesh.geometry, batch);
        }
        batch.poses.push(mesh.matrixWorld.clone());
      });
    }
    for (const {sample, poses} of batches.values()) {
      const ground = sample.geometry.hasAttribute('uv');
      sample.castShadow = sample.receiveShadow = !ground;
      if (poses.length === 1) {
        sample.matrixAutoUpdate = false;
        sample.matrix.copy(poses[0]);
        this.scene.add(sample);
      } else {
        const instances = new T.InstancedMesh(sample.geometry, sample.material, poses.length);
        instances.castShadow = instances.receiveShadow = !ground;
        poses.forEach((pose, i) => instances.setMatrixAt(i, pose));
        this.scene.add(instances);
      }
    }
    if (!this.rotor) throw Error('缺少风车转轴');
  }

  private addCar({root, bounds, wheels}: PlayVehicle) {
    const contact = makeContactShadow();
    fitContactShadow(contact, root, bounds.getSize(new T.Vector3()), true);
    // Loading may finish after a drag. Build pivots in the identity frame
    // before attaching the whole rig at the latest driving pose.
    const rig = new T.Group();
    rig.add(root, contact);
    root.updateMatrixWorld(true);
    for (const mesh of wheels) {
      if (mesh instanceof T.SkinnedMesh || mesh.children.length) continue;
      const box = new T.Box3().setFromObject(mesh, true);
      const size = box.getSize(new T.Vector3());
      if (size.z > 0.75 || size.x > 1.15) continue;
      const center = box.getCenter(new T.Vector3());
      let pivot = this.tires.find((p) => p.position.distanceTo(center) < 0.28);
      if (!pivot) {
        pivot = new T.Group();
        pivot.position.copy(center);
        rig.add(pivot);
        this.tires.push(pivot);
      }
      // Keep the imported mesh's complete matrix, including any axis reflection.
      const local = mesh.matrixWorld
        .clone()
        .setPosition(mesh.getWorldPosition(new T.Vector3()).sub(pivot.position));
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(local);
      pivot.add(mesh);
    }
    batchSolids(root);
    this.tires.forEach(batchSolids);
    this.vehicle.add(rig);
    const seen = new Set<T.Material>();
    this.vehicle.traverse((mesh) => {
      mesh.layers.set(1);
      if (!(mesh instanceof T.Mesh)) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (!(m instanceof T.Material) || seen.has(m)) continue;
        if (m.transparent) {
          if (m.opacity === 0) m.visible = false;
          else m.forceSinglePass = true;
          continue;
        }
        const batched = mesh.geometry.hasAttribute('roadSurface');
        m.customProgramCacheKey = () => (batched ? 'street-solid' : 'street-authored');
        seen.add(m);
        // The lower body gets wet speckles. Only the display clone changes.
        m.onBeforeCompile = (shader) => {
          if (batched) {
            shader.vertexShader =
              'attribute vec2 roadSurface; varying vec2 vRoadSurface;\n' +
              shader.vertexShader.replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\nvRoadSurface=roadSurface;',
              );
            shader.fragmentShader =
              'varying vec2 vRoadSurface;\n' +
              shader.fragmentShader
                .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vRoadSurface.x;')
                .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRoadSurface.y;');
          }
          shader.uniforms.muddy = this.dirt;
          shader.uniforms.carInverse = this.carInverse;
          shader.vertexShader =
            'uniform mat4 carInverse; varying vec3 streetPoint;\n' +
            shader.vertexShader.replace(
              '#include <project_vertex>',
              '#include <project_vertex>\nstreetPoint=(carInverse*modelMatrix*vec4(transformed,1.)).xyz;',
            );
          shader.fragmentShader =
            'uniform float muddy; varying vec3 streetPoint;\n' +
            shader.fragmentShader.replace(
              '#include <color_fragment>',
              `#include <color_fragment>
              if (muddy>.5) {
                vec2 point=vec2(streetPoint.x+streetPoint.z*.4,streetPoint.y);
                float clumps=sin(point.x*11.+sin(point.y*15.))*cos(point.y*23.+point.x);
                float mud=1.-smoothstep(.27,.32,point.y+.22*clumps);
                diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.114,.042),mud);
              }`,
            );
        };
      }
    });
  }

  setMat(mat: MatState) {
    if (this.disposed || mat === this.last) return;
    const p = matGround(mat.p);
    if (this.last) {
      const step = Math.hypot(this.vehicle.position.x - p.x, this.vehicle.position.z - p.z);
      for (const tire of this.tires) tire.rotation.z -= step / 0.36;
    }
    this.last = mat;
    this.vehicle.position.set(p.x, 0.029, p.z);
    const turn = -0.46 - T.MathUtils.degToRad(mat.tilt);
    this.vehicle.rotation.y = mat.face > 0 ? turn : Math.PI - turn;
    this.dirt.value = mat.muddy ? 1 : 0;
    this.vehicle.updateMatrix();
    this.carInverse.value.copy(this.vehicle.matrix).invert();
    let n = 0;
    const mark = new T.Object3D();
    for (const q of mat.prints) {
      const center = matGround(q);
      const angle = (q.angle * Math.PI) / 180;
      mark.rotation.set(-Math.PI / 2, -angle, 0, 'YXZ');
      for (const side of [-1, 1]) {
        mark.position.set(
          center.x + 0.64 * side * Math.sin(angle),
          0.022,
          center.z - 0.64 * side * Math.cos(angle),
        );
        mark.updateMatrix();
        this.prints.setMatrixAt(n++, mark.matrix);
      }
    }
    this.prints.count = n;
    this.prints.instanceMatrix.needsUpdate = true;
    if (this.initialized) this.draw();
  }

  private draw() {
    try {
      if (this.rotor) this.rotor.rotation.z = -T.MathUtils.degToRad(this.last?.blades ?? 0);
      if (this.last)
        for (const {center, material} of this.facades) {
          // If the child drives behind the building, show a cutaway instead
          // of letting the vehicle appear to climb up the roof.
          const {x, y} = this.last.p;
          const overlap =
            (1 - T.MathUtils.smoothstep(Math.abs(x - center.x), 67, 138)) *
            T.MathUtils.smoothstep(center.y - y, 2, 35);
          const translucent = overlap > 0;
          if (material.transparent !== translucent) {
            material.transparent = translucent;
            material.needsUpdate = true;
          }
          material.opacity = 1 - overlap * 0.87;
        }
      // Decorative buildings may be crossed freely. Isolate depth, retaining
      // the same camera, ground coordinates, lights and environment. The child
      // can always find and pick up the car, even directly behind the mill.
      this.renderer.info.reset();
      this.camera.layers.set(0);
      this.renderer.autoClear = true;
      this.renderer.render(this.scene, this.camera);
      this.camera.layers.set(1);
      this.renderer.autoClear = false;
      this.renderer.clearDepth();
      this.renderer.render(this.scene, this.camera);
      const {calls, triangles} = this.renderer.info.render;
      this.canvas.dataset.draws = String(calls);
      this.canvas.dataset.triangles = String(triangles);
    } catch {
      this.failed();
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.abort.abort();
    this.canvas.removeEventListener('webglcontextlost', this.contextLost);
    document.removeEventListener('visibilitychange', this.refresh);
    this.resize.disconnect();
    this.scene.traverse((node) => {
      if (node instanceof T.InstancedMesh) node.dispose();
    });
    disposeModel(this.scene);
    this.environment?.dispose();
    this.sun.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
