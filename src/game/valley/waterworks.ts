import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import type {World} from './world';
import {PI, TAU, group, sin, cos, vec, type Kit, ivory} from './kit';
import {stash} from './worksite';
import type {Motor} from './motor';

// Reflect just the moving vehicle, never the surrounding forest or the other
// transparent systems. Drop to the ordinary metal floor on low-end WebGL.
export function wetDeck(w: World, car: Motor, states: number[]) {
  if (w.r.weak || !w.gpu.extensions.has('EXT_color_buffer_float')) return;
  const mirror = new Reflector(new T.CircleGeometry(3.221, 80), {
    textureWidth: w.r.portable ? 250 : 384,
    textureHeight: w.r.portable ? 184 : 294,
    multisample: 0,
    clipBias: 0.0006,
    color: 0xffffff,
    shader: {
      name: 'Water film',
      uniforms: {
        tDiffuse: {value: null},
        color: {value: null},
        textureMatrix: {value: null},
        gloss: {value: 0.25},
        seconds: {value: 0},
      },
      vertexShader: `
     uniform mat4 textureMatrix;
     varying vec4 reflection;
     varying vec2 local;
     void main(){
      local=position.xy;reflection=textureMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
      fragmentShader: `
     varying vec4 reflection;
     varying vec2 local;
     uniform sampler2D tDiffuse;
     uniform float gloss,seconds;
     void main(){
      vec2 uv=reflection.xy/reflection.w;
      uv.y+=.002*sin(57.*local.y+.84*cos(16.*local.x)+seconds*2.8);
      vec3 rgb=texture2D(tDiffuse,uv).rgb*.55;
      rgb+=(texture2D(tDiffuse,uv+vec2(.002,.004)).rgb+texture2D(tDiffuse,uv-vec2(.002,.004)).rgb)*.225;
      float weight=smoothstep(.004,.19,max(max(rgb.r,rgb.b),rgb.g))*(1.-smoothstep(2.76,3.217,length(local)));
      gl_FragColor=vec4(rgb,gloss*weight);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
     }`,
    },
  });
  mirror.position.y = 0.324;
  mirror.rotation.x = -PI / 2;
  const film = mirror.material as T.ShaderMaterial;
  film.transparent = true;
  film.depthWrite = false;
  mirror.getReflectionCamera(w.camera).layers.set(2);
  car.group.traverse((o) => {
    if (!o.userData.ignoreHit) o.layers.enable(2);
  });
  for (const light of [w.k.ambient, w.k.sun, w.k.fill]) light.layers.enable(2);
  const render = mirror.onBeforeRender;
  const previous = new T.Matrix4();
  let saved = -1,
    turn = -1000;
  mirror.onBeforeRender = function (...args) {
    const wet = states.reduce((v, x) => v + x, 0);
    film.uniforms.gloss.value = 0.245 + wet * 0.0046;
    film.uniforms.seconds.value = w.quiet ? 0 : w.time;
    if (turn === car.group.rotation.y && previous.equals(w.camera.matrixWorld) && saved === wet) return;
    previous.copy(w.camera.matrixWorld);
    turn = car.group.rotation.y;
    saved = wet;
    render.apply(this, args);
  };
  w.scene.add(mirror);
  w.k.cleanups.add(() => mirror.dispose());
}

export function fillStation(w: World, frame: T.Group, deck: T.Group) {
  const {scene, k} = w;
  const {box, cyl, ring, ball, finish} = k;
  const teal = finish(0x087587, 0.275, 0.244),
    bright = finish(0x22bbbf, 0.253, 0.211),
    brass = finish(0xefaa37, 0.253, 0.627),
    cream = finish(0xffebbf, 0.317, 0.134);
  const window = k.keep(
    new T.MeshPhysicalMaterial({
      color: 0x37bcd7,
      transparent: true,
      opacity: 0.313,
      roughness: 0.118,
      metalness: 0.267,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  const arch = group(frame, 0, 4.379, -1.064);
  // Barrel-vault canopy, copper seams and a perforated header.
  const curve = k.put(
    arch,
    new T.CylinderGeometry(4.45, 4.45, 3.902, 54, 1, true, -PI / 2, PI),
    window,
    0,
    0,
    0,
    -PI / 2,
  );
  curve.scale.z = 0.284;
  curve.castShadow = false;
  for (let i = 0; i <= 5; i++) {
    const trim = k.put(
      arch,
      k.define('canopy' + (i % 5), () => new T.TorusGeometry(4.456, i % 5 ? 0.046 : 0.139, 9, 58, PI)),
      i % 5 ? cream : teal,
      0,
      0,
      -1.973 + i * 0.79,
    );
    trim.scale.y = 0.284;
  }
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.293;
    cyl(
      arch,
      4.397 * sin(a),
      1.261 * cos(a),
      0,
      0.043,
      3.883,
      i % 2 ? brass : cream,
      PI / 2,
      0,
      0,
      0.042,
      10,
    );
  }
  box(arch, 0, 0.181, 1.935, 8.834, 0.412, 0.552, teal, 0.163);
  box(arch, 0, 0.306, 2.212, 8.449, 0.096, 0.061, brass, 0.03);
  for (const s of [-1, 1]) {
    box(arch, 4.45 * s, 0.111, 0, 0.286, 0.366, 4.098, teal, 0.11);
    for (let j = 0; j < 6; j++) {
      const x = s * (1.151 + j * 0.511);
      cyl(arch, x, 0.09, 1.974, 0.089, 0.314, brass, 0, 0, 0, 0.091, 14);
      cyl(arch, x, -0.11, 1.974, 0.157, 0.119, 0x154c63, 0, 0, 0, 0.117, 14);
    }
    box(deck, s * 4.294, 0.309, -0.803, 0.472, 0.243, 3.618, teal, 0.089);
    for (let j = 0; j < 4; j++)
      box(deck, s * 4.292, 0.426, -1.995 + j * 0.687, 0.286, 0.053, 0.441, cream, 0.021, 0, 0.429, 0, 1);
    const tube = group(frame, s * 4.607, 1.221, -1.371);
    cyl(tube, 0, 0.823, 0, 0.223, 3.472, teal, 0, 0, 0, 0.223, 18);
    for (let i = -1; i <= 1; i++) cyl(tube, 0, 0.741 + i * 1.191, 0, 0.29, 0.157, brass, 0, 0, 0, 0.292, 18);
    k.piece(tube, 'Valve', 0, 0.471, 0.274, 0.587, 0);
  }
  const emblem = group(arch, 0, 0.432, 2.223);
  for (let j = 0; j < 2; j++) {
    const r = j ? 0.527 : 0.62;
    cyl(emblem, 0, 0, j * 0.143, r, 0.174, j ? bright : brass, PI / 2, 0, 0, r, 46);
  }
  // Revolved drop and outward-facing highlights
  const waterShape = new T.LatheGeometry(
    [
      [0, -0.317],
      [0.124, -0.279],
      [0.227, -0.173],
      [0.239, -0.068],
      [0.204, 0.039],
      [0.132, 0.157],
      [0, 0.361],
    ].map(([x, y]) => new T.Vector2(x, y)),
    22,
  );
  k.put(emblem, waterShape, cream, 0, 0, 0.214);
  ball(emblem, -0.117, -0.046, 0.431, 0.039, 0.074, 0.025, 0xb2e7ff);
  stash(k, deck, 'Pail', -4.859, 0.231, 2.329, 0.811, -0.22);
  stash(k, deck, 'Pail', -3.986, 0.231, -2.788, 0.894, 0.24);
  stash(k, deck, 'Locker', 3.937, 0.221, -3.823, 1.28, -0.229);
  stash(k, deck, 'Chest', -4.117, 0.221, -3.524, 1.068, 0.598);
  const signal = group(scene);
  const lamps = [0x944c27, 0x54d4ff, 0xfeffff, 0x24df92].map((color, i) => {
    const material = k.keep(
      new T.MeshStandardMaterial({
        color,
        roughness: 0.221,
        metalness: 0.24,
        emissive: color,
        emissiveIntensity: [0.16, 0.55, 0.882, 0.857][i],
      }),
    );
    return material;
  });
  // One physical telltale for each scrub zone, also visible when the car hides that zone.
  const values = Array.from({length: 12}, (_, i) => {
    const a = (i - 5.5) * 0.118 + 0.306 + (i < 6 ? -0.201 : 0.201);
    const x = 3.238 * sin(a),
      z = 3.238 * cos(a);
    cyl(deck, x, 0.331, z, 0.118, 0.046, brass, 0, 0, 0, 0.119, 19);
    return ball(signal, x, 0.358, z, 0.084, 0.067, 0.084, lamps[0]);
  });
  const streams = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({color: 0x9deaff, transparent: true, opacity: 0.52, depthWrite: false}),
    120,
  );
  streams.frustumCulled = false;
  frame.add(streams);
  const drop = new T.Object3D();
  const plume = Array.from({length: 15}, (_, i) => {
    const g = group(scene);
    ring(g, 0, 0, 0, 0.169, 0.014, 0xb1edfa, PI / 2);
    ball(g, 0.047, 0.064, 0, 0.071, 0.022, 0.074, ivory, false);
    g.position.set(3.571 * cos(i * 2.44), 0.245, 3.571 * sin(i * 2.44));
    return g;
  });
  return (time: number, states: number[], spraying: boolean) => {
    values.forEach((mark, i) => {
      mark.material = lamps[states[i]];
    });
    streams.visible = spraying;
    if (spraying) {
      for (let i = 0; i < 120; i++) {
        const p = (i * 0.388 + time * 1.721) % 1;
        const x = (i % 6) * 0.511 + 1.151;
        drop.position.set(
          (i % 12 >= 6 ? 1 : -1) * (x + sin(i * 4.013) * p * 0.201),
          4.18 - p * 3.917,
          0.917 + 0.193 * p * sin(i * 2.652),
        );
        drop.scale.set(0.012, 0.062 + 0.113 * p, 0.012);
        drop.updateMatrix();
        streams.setMatrixAt(i, drop.matrix);
      }
      streams.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < plume.length; i++) {
      const p = (time * 1.625 + i * 0.734) % 1;
      plume[i].visible = (spraying || states.some((n) => n === 3)) && p < 0.654 && !w.quiet;
      plume[i].scale.setScalar(0.14 + p);
    }
  };
}

// Bent ribbons attached at the hub instead of stacked rings. Curvature and
// changing lengths let the player see brush depth even when it isn't spinning.
export function brush(k: Kit, g: T.Group) {
  const {cyl} = k;
  const shaft = k.finish(0xe9af4b, 0.28, 0.61);
  cyl(g, 0, 0, 0, 0.113, 4.117, shaft);
  cyl(g, 0, 0, 0, 0.381, 2.768, 0x0e6874);
  const pos: number[] = [],
    nrm: number[] = [],
    rgb: number[] = [];
  const vertex = (p: T.Vector3, n: T.Vector3, c: T.Color) => {
    pos.push(p.x, p.y, p.z);
    nrm.push(n.x, n.y, n.z);
    rgb.push(c.r, c.g, c.b);
  };
  const normal = vec();
  for (let j = 0; j < 23; j++) {
    for (let i = 0; i < 23; i++) {
      const angle = (i * TAU) / 23 + j * 0.148;
      const tone = new T.Color(
        [0x11babc, 0x30ced0, 0xfff3d4, 0x156c8a][Math.floor(j / 4) % 4],
      ).multiplyScalar(0.834 + 0.144 * sin(i * 3.976));
      const y = (j - 11) * 0.124;
      const corners: T.Vector3[][] = [];
      for (let l = 0; l < 4; l++) {
        const u = l / 3,
          r = 0.345 + (0.342 + 0.061 * cos(i * 4.275 + j * 0.586)) * u;
        const a = angle + 0.398 * u * u;
        corners.push(
          [-1, 1].map((s) => vec(r * cos(a), y + s * (0.091 - u * 0.025) - u * u * 0.093, r * sin(a))),
        );
      }
      for (let t = 0; t < 3; t++) {
        const [a, b] = corners[t],
          [c, d] = corners[t + 1];
        normal.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
        for (const p of [a, b, c, c, b, d]) vertex(p, normal, tone);
      }
    }
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geom.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
  geom.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  k.put(g, geom, new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: 0.714}));
  for (let s of [-1, 1]) {
    cyl(g, 0, 1.536 * s, 0, 0.423, 0.16, shaft);
    cyl(g, 0, 1.698 * s, 0, 0.273, 0.171, 0x0b7082);
  }
  k.bake(g);
}
