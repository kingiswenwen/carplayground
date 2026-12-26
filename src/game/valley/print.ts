import * as T from 'three';
import type {World} from './world';
import type {Motor} from './motor';
import type {ViewerPaint} from '../../three/ViewerPaint';
import {frameMiniature} from '../../three/coachwork';
import {paintedPoster, updatePreview} from '../../domain/paint-preview';

function drawPrint(w: World, scene: T.Scene, camera: T.Camera, context: CanvasRenderingContext2D) {
  const {width, height} = context.canvas;
  const r = w.gpu;
  const save = r.getRenderTarget();
  const target = new T.WebGLRenderTarget(width, height, {
    colorSpace: T.SRGBColorSpace,
    samples: w.r.weak ? 0 : 2,
  });
  const bytes = new Uint8Array(width * height * 4);
  try {
    r.setRenderTarget(target);
    r.render(scene, camera);
    r.readRenderTargetPixels(target, 0, 0, width, height, bytes);
  } finally {
    r.setRenderTarget(save);
    target.dispose();
  }
  const line = width * 4;
  const img = context.createImageData(width, height);
  for (let i = 0; i < height; i++)
    img.data.set(bytes.subarray(i * line, (i + 1) * line), (height - i - 1) * line);
  context.putImageData(img, 0, 0);
}

// After an upgrade the old badge may depict an entirely different mesh.
// Reuse the painted welcome model before it is attached to its axles. No
// additional download or WebGL context is needed to enter the garage.
export function restorePaintPreview(w: World, root: T.Group, size: T.Vector3, coat: ViewerPaint, tag: string) {
  const id = w.trip.model;
  if (paintedPoster(id) || w.r.recovery || w.gpu.getContext().isContextLost()) return;
  const alpha = w.gpu.getClearAlpha();
  try {
    const plate = document.createElement('canvas');
    plate.width = 800;
    plate.height = 480;
    const ctx = plate.getContext('2d');
    if (!ctx) return;
    const scene = new T.Scene();
    scene.environment = w.scene.environment;
    scene.environmentIntensity = 0.56;
    const light = new T.DirectionalLight(0xfff6ea, 2.1);
    light.position.set(-3, 6, 5);
    const camera = new T.PerspectiveCamera(36, 1, 0.05, 60);
    const stand = new T.Group();
    stand.rotation.y = -frameMiniature(camera, size, plate.width / plate.height);
    scene.add(light, new T.HemisphereLight(0xeff8ff, 0xc7b99f, 0.92), stand);
    stand.add(root);
    coat.align(stand);
    w.gpu.setClearAlpha(0);
    drawPrint(w, scene, camera, ctx);
    if (!w.gpu.getContext().isContextLost()) updatePreview(id, tag, plate);
  } catch {
    // A failed optional readback must not prevent play. The studio can retry.
  } finally {
    root.removeFromParent();
    w.gpu.setClearAlpha(alpha);
  }
}

// Record the actual paint surface, with the current model and colour on a poster.
// No scene HUD, no player's screen, and no network transport.
export function studioPrint(w: World, worktop: T.Group, car: Motor, art: HTMLCanvasElement, tracks: boolean) {
  const width = 1152,
    height = 652;
  const film = document.createElement('canvas');
  film.width = width;
  film.height = height;
  const c = film.getContext('2d');
  if (!c) return;
  if (tracks) c.drawImage(art, 0, 0, width, height);
  else {
    const camera = new T.OrthographicCamera(-6.427, 6.427, 3.638, -3.638, 0.2, 40);
    camera.position.copy(worktop.localToWorld(new T.Vector3(0, 15.42, 7.931)));
    camera.lookAt(0, 0.986, 0);
    const r = w.gpu;
    const masked = w.scene.children.filter(
      (item) => item.visible && !(item instanceof T.Light) && item !== worktop && item !== car.group,
    );
    const lights = [w.k.sun, w.k.fill, w.k.ambient],
      luminance = lights.map((l) => l.intensity);
    try {
      lights.forEach((l) => (l.intensity *= 0.792));
      r.shadowMap.needsUpdate = true;
      for (const item of masked) item.visible = false;
      drawPrint(w, w.scene, camera, c);
    } finally {
      lights.forEach((l, i) => (l.intensity = luminance[i]));
      r.shadowMap.needsUpdate = true;
      for (const item of masked) item.visible = true;
      w.invalidate(true);
    }
  }
  return film.toDataURL('image/jpeg', 0.919);
}
