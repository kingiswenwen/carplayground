import * as T from 'three';
import type {World} from './world';
import type {Motor} from './motor';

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
    const camera = new T.OrthographicCamera(-6.16, 6.16, 3.485, -3.485, 0.2, 32);
    camera.position.set(0, 15, 0);
    camera.up.set(-Math.sin(worktop.rotation.y), 0, -Math.cos(worktop.rotation.y));
    camera.lookAt(0, 0, 0);
    const r = w.gpu,
      save = r.getRenderTarget();
    const target = new T.WebGLRenderTarget(width, height, {
      colorSpace: T.SRGBColorSpace,
      samples: w.r.weak ? 0 : 2,
    });
    const masked = w.scene.children.filter(
      (item) => item.visible && !(item instanceof T.Light) && item !== worktop && item !== car.group,
    );
    const bytes = new Uint8Array(width * height * 4),
      line = width * 4;
    const lights = [w.k.sun, w.k.fill, w.k.ambient],
      luminance = lights.map((l) => l.intensity);
    try {
      lights.forEach((l) => (l.intensity *= 0.792));
      r.shadowMap.needsUpdate = true;
      for (const item of masked) item.visible = false;
      r.setRenderTarget(target);
      r.render(w.scene, camera);
      r.readRenderTargetPixels(target, 0, 0, width, height, bytes);
    } finally {
      lights.forEach((l, i) => (l.intensity = luminance[i]));
      r.shadowMap.needsUpdate = true;
      r.setRenderTarget(save);
      target.dispose();
      for (const item of masked) item.visible = true;
      w.invalidate(true);
    }
    const img = c.createImageData(width, height);
    for (let i = 0; i < height; i++)
      img.data.set(bytes.subarray(i * line, (i + 1) * line), (height - i - 1) * line);
    c.putImageData(img, 0, 0);
  }
  return film.toDataURL('image/jpeg', 0.919);
}
