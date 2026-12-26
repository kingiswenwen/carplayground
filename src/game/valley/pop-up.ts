import * as T from 'three';
import {miniature} from './atlas';
import {acquireRenderer, releaseRenderer} from './world';
import {workshop, group, cos, sin, PI, TAU} from './kit';
import {isToy} from '../playroom/shelf';
import {cypress} from './coast';

// A hinged paper stage uses the very same objects as its playable station.
export async function unfold(host: HTMLDivElement, activity: string, step: number, signal: AbortSignal) {
  if (!isToy(activity)) throw Error('缺少场景');
  const k = await workshop(true);
  if (signal.aborted) {
    k.dispose(k.pickup);
    return;
  }
  const engine = acquireRenderer(host, '立体故事舞台，可以左右转动');
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.1, 52);
  const {gpu} = engine,
    canvas = gpu.domElement;
  const quiet = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const obj = group(scene);
  const hinge = group(obj, 0, 0.116, -1.247);
  const desk = group(obj);
  let frame = 0,
    angle = -0.269,
    aim = angle,
    started = performance.now();
  let drag: {x: number; angle: number; id: number} | undefined;
  let watcher: ResizeObserver | undefined;
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame);
      watcher?.disconnect();
      k.sun.shadow.dispose();
      k.dispose(scene);
      gpu.renderLists.dispose();
      releaseRenderer(engine);
    },
    {once: true},
  );
  const night = activity === 'S02';
  scene.background = new T.Color(night ? 0x213860 : 0x86d7db);
  scene.environment = engine.env.texture;
  scene.environmentIntensity = 0.53;
  scene.add(k.sun, k.ambient, k.fill);
  k.sun.position.set(-2, 6, 3);
  k.fill.position.set(4, 3, -4);
  k.sun.castShadow = true;
  k.sun.shadow.mapSize.setScalar(engine.weak ? 512 : 1024);
  k.sun.shadow.normalBias = 0.012;
  k.sun.shadow.bias = -0.00021;
  k.box(desk, 0, -0.77, 0, 17, 1, 18, k.timber(0xca9a73), 0.17);
  k.box(desk, 0, -0.159, 0, 4.537, 0.26, 3.523, 0x135871, 0.109);
  k.box(desk, 0, -0.065, 0, 4.46, 0.113, 3.455, 0xf7a827, 0.056);
  for (let j = 0; j < 4; j++)
    k.box(
      desk,
      0,
      0.012 + j * 0.038,
      0,
      4.218 - 0.032 * j,
      0.047,
      3.26 - j * 0.019,
      j % 2 ? 0xffedbd : 0xe7b784,
      0.024,
    );
  for (let j = 0; j < 7; j++) {
    k.ring(desk, (j - 3) * 0.576, 0.154, -1.465, 0.153, 0.032, k.finish(0xf27826, 0.25, 0.68), 0, PI / 2);
  }
  k.bake(desk);
  const trees = group(hinge);
  for (const s of [-1, 1]) {
    cypress(k, trees, s * 1.535, 0, 0.165, 0.796);
    cypress(k, trees, s * 1.859, 0, 0.487, 0.524);
    k.ball(trees, s * 1.561, 0.132, 0.564, 0.477, 0.383, 0.391, 0x66b762);
  }
  k.bake(trees);
  const toy = miniature({k, quiet, update: () => 0}, hinge, activity, step, false);
  toy.position.set(0, 0.044, 1.401);
  toy.rotation.y = 0.16;
  k.ao(hinge, 0, 0.06, 1.5, 4.36, 3.71, 0.57);
  for (let j = 0; j < 11; j++) {
    const x = 2.305 * cos((TAU * j) / 11),
      y = 2.65 + sin(j * 4.63) * 0.75;
    k.ball(hinge, x, y, -0.123, 0.074, 0.074, 0.052, 0xffdf64, false);
  }
  const render = (now: number) => {
    frame = 0;
    const t = quiet ? 1 : Math.min(1, (now - started) / 602);
    hinge.rotation.x = (1 - t) ** 3 * PI * 0.41;
    angle = quiet ? aim : angle + (aim - angle) * 0.28;
    obj.rotation.y = angle;
    gpu.shadowMap.needsUpdate = true;
    gpu.render(scene, camera);
    canvas.dataset.ready = 'true';
    if (t < 1 || Math.abs(aim - angle) > 0.001) frame = requestAnimationFrame(render);
  };
  const start = () => {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(render);
  };
  const resize = () => {
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight);
    camera.aspect = w / h;
    camera.position.set(0, 3.56, Math.max(8.35, 8.158 / camera.aspect));
    camera.lookAt(0, 0.91, 0);
    camera.updateProjectionMatrix();
    gpu.setPixelRatio(Math.min(1.72, devicePixelRatio));
    gpu.setSize(w, h, false);
    start();
  };
  canvas.setAttribute('role', 'application');
  canvas.tabIndex = 0;
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary) return;
      drag = {x: e.clientX, angle, id: e.pointerId};
      canvas.setPointerCapture(e.pointerId);
    },
    {signal},
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      aim = drag.angle + ((e.clientX - drag.x) * 5) / host.clientWidth;
      start();
    },
    {signal},
  );
  canvas.addEventListener(
    'lostpointercapture',
    () => {
      drag = undefined;
    },
    {signal},
  );
  canvas.addEventListener(
    'keydown',
    (e) => {
      if (['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) {
        e.preventDefault();
        aim = e.key === 'Home' ? -0.269 : aim + (e.key === 'ArrowLeft' ? -0.316 : 0.316);
        start();
      }
    },
    {signal},
  );
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      host.dataset.error = 'true';
    },
    {signal},
  );
  watcher = new ResizeObserver(resize);
  watcher.observe(host);
  resize();
}
