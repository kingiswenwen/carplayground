import {branches} from './trees';
import * as T from 'three';
import {Kit, PI, TAU, abs, min, cos, sin, smoothstep, vec, group, ivory} from './kit';
import type {XYZ} from './kit';

export function field(k: Kit, scene: T.Scene, night = false, sea = false) {
  scene.fog = new T.Fog(night ? 0x18244b : 0xbfdcec, night ? 13 : 17.9, night ? 42 : 93);
  scene.background = new T.Color(night ? 0x223158 : 0xb1deff);
  const sky = new T.Mesh(
    new T.CylinderGeometry(90, 90, 125, 80, 1, true),
    new T.MeshBasicMaterial({
      side: T.BackSide,
      map: k.sky,
      depthWrite: false,
      toneMapped: false,
      fog: false,
      color: night ? 0x1a2450 : 0xffffff,
    }),
  );
  sky.renderOrder = -10;
  sky.position.y = 49.15;
  sky.rotation.y = 0.41;
  k.sky.repeat.set(1.64, 1);
  scene.add(sky);
  // A continuous ring lets the foreground meet the skyline even in tall views.
  // Its first two rows sit below the roads so the horizon never cuts the river.
  const knobs = Array.from({length: 24}, () => ({
    offset: k.random(),
    height: k.random(),
    spread: k.random(),
  }));
  const hillField = new T.RingGeometry(18, 85, 128, 24).rotateX(-PI / 2);
  const pos = hillField.attributes.position,
    uv = hillField.attributes.uv;
  const tones: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      r = Math.hypot(x, z);
    const angle = (Math.atan2(z, x) / TAU + 1) * knobs.length;
    const frac = smoothstep(angle % 1, 0, 1),
      idx = Math.floor(angle) % knobs.length;
    const radius = r - 18;
    const left = knobs[idx],
      right = knobs[(idx + 1) % knobs.length];
    const amount = T.MathUtils.lerp(left.height, right.height, frac);
    const ridge = T.MathUtils.lerp(left.offset, right.offset, frac) * 1.37;
    const swell = T.MathUtils.lerp(left.spread, right.spread, frac);
    const waves = 1.08 * sin(0.211 * x + 0.13 * z + ridge) + 0.663 * cos(z * 0.244 + sin(x * 0.391));
    const value =
      -2.3 +
      smoothstep(radius, 0.52, 13.87) * (2.906 + waves + amount * 2.38) +
      smoothstep(radius, 14, 28) * (1.92 + swell * 1.83);
    pos.setY(i, value);
    uv.setXY(i, x * 0.076, z * 0.076);
    const c = new T.Color(night ? 0x31805e : 0x708e51).lerp(
      new T.Color(night ? 0x277866 : 0x9db654),
      0.33 + 0.138 * waves + amount * 0.136,
    );
    tones.push(c.r, c.g, c.b);
  }
  hillField.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
  hillField.computeVertexNormals();
  const horizon = k.put(
    scene,
    hillField,
    new T.MeshStandardMaterial({vertexColors: true, roughness: 0.97, bumpMap: k.grass, bumpScale: 0.021}),
  );
  horizon.castShadow = false;
  horizon.visible = !sea;
  scene.add(k.ambient, k.sun, k.sun.target, k.fill);
  k.sun.color.setHex(night ? 0x82b6ff : 0xffedd4);
  k.sun.intensity = night ? 0.821 : 3.03;
  k.ambient.intensity = night ? 0.51 : 0.62;
  k.fill.intensity = 0.52;
  k.sun.position.set(-7.9, 12, 3.5);
  k.fill.position.set(5, 3, -6);
  if (night) {
    const lights = group(scene);
    for (let i = 0; i < 105; i++) {
      const a = k.random() * TAU;
      const s = k.ball(
        lights,
        sin(a) * 26,
        1 + k.random() * 13,
        cos(a) * 26,
        0.054,
        0.054,
        0.054,
        k.finish(0xffea83),
        false,
      );
      (s.material as T.MeshStandardMaterial).emissive.set(0xffea83).multiplyScalar(4);
    }
    k.bake(lights);
  }
}

type Height = (x: number, z: number) => number;
export type Path = Height;
export const flat = () => 0;
const ripple = (x: number, z: number) =>
  sin(x * 1.773 + cos(z * 1.61)) * sin(z * 2.15 + x * 0.17) + 0.24 * sin(x * 5.5 - z * 4.82);
export const rolling: Height = (x, z) => 0.34 * ripple(x * 0.22, z * 0.22) + 0.053 * ripple(x, z);
export function landscape(
  k: Kit,
  root: T.Object3D,
  path: Path,
  height: Height = flat,
  w = 55,
  d = 52,
  cx = 0,
  cz = 0,
  grain = 1,
) {
  const gx = min(206, Math.ceil(w * 5)),
    gz = min(189, Math.ceil(d * 5));
  const g = new T.PlaneGeometry(w, d, gx, gz).rotateX(-PI / 2).translate(cx, 0, cz);
  const p = g.attributes.position,
    uv = g.attributes.uv,
    shading: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      dist = path(x, z);
    const mix = smoothstep(dist + 0.094 * ripple(x, z), -0.14, 0.23);
    p.setY(i, height(x, z) + mix * (0.032 * ripple(x * 1.2, z * 0.8) + 0.048) - 0.008);
    uv.setXY(i, x / 6, z / 6);
    const t = 0.97 + 0.091 * ripple(x * 0.49, z * 0.49) + 0.035 * ripple(x * 2, z * 2);
    shading.push(mix, t, smoothstep(dist, -0.44, 0.28));
  }
  g.setAttribute('color', new T.Float32BufferAttribute(shading, 3));
  g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({
    map: k.grit,
    vertexColors: true,
    roughness: 0.96,
    bumpMap: k.grit,
    bumpScale: 0.009,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.valleyGrass = {value: k.grass};
    sh.uniforms.roadScale = {value: grain};
    sh.fragmentShader = 'uniform sampler2D valleyGrass; uniform float roadScale;\n' + sh.fragmentShader;
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
   vec3 turf=texture2D(valleyGrass,vMapUv*1.63).rgb;
   float edge=smoothstep(.11,.93,vColor.r+(turf.g-.43)*.43);
   vec3 earth=texture2D(map,vMapUv*roadScale).rgb;
   earth=mix(earth,vec3(.775,.61,.425),.716);
   earth*=vec3(.968,.938,.843);
   turf=mix(turf*vec3(.8,.935,.984),vec3(.211,.452,.096),.406);
   diffuseColor.rgb *= mix(earth,turf,edge)*vColor.g*(1.0-.14*(1.0-abs(vColor.b*2.0-1.0)));
   `,
      )
      .replace('#include <color_fragment>', '');
  };
  const mesh = k.put(root, g, m);
  mesh.castShadow = false;
  return mesh;
}

type Planter = {
  poses: T.Matrix4[];
  tones: T.Color[];
  geo: T.BufferGeometry;
  material: T.Material;
  shade: boolean;
};
// Reuse plant parts with instancing. All random variations are local to this scene.
export class Garden {
  private arbor: ReturnType<typeof branches>;
  private layers = new Map<string, Planter>();
  private dummy = new T.Object3D();
  private root: T.Group;
  private shadow: T.Group;
  private needles: T.BufferGeometry;
  private readonly stem = new T.MeshStandardMaterial({roughness: 0.91, side: T.DoubleSide});
  private readonly leafMat = new T.MeshStandardMaterial({roughness: 0.89});
  constructor(
    readonly k: Kit,
    parent: T.Object3D,
  ) {
    this.arbor = branches(k);
    this.root = group(parent);
    this.shadow = group(this.root);
    const arr: number[] = [],
      uv: number[] = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU,
        t = 0.65 + k.random() * 0.43,
        hh = 0.38 + k.random() * 0.62;
      const b = cos(a) * t,
        c = sin(a) * t;
      arr.push(
        0.04 * b,
        0.01,
        0.04 * c,
        b * 0.34 + 0.068 * c,
        hh * 0.68,
        c * 0.34 - 0.068 * b,
        b * 0.51,
        hh,
        c * 0.51,
        0.04 * b,
        0.01,
        0.04 * c,
        b * 0.51,
        hh,
        c * 0.51,
        b * 0.34 - 0.068 * c,
        hh * 0.68,
        c * 0.34 + 0.068 * b,
      );
      uv.push(0, 0, 1, 0.4, 0.5, 1, 0, 0, 0.5, 1, 0, 0.4);
    }
    this.needles = new T.BufferGeometry();
    this.needles.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
    this.needles.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    this.needles.computeVertexNormals();
    k.keep(this.needles);
    k.keep(this.stem);
    k.keep(this.leafMat);
  }
  add(
    id: string,
    geo: () => T.BufferGeometry,
    m: T.Material,
    shade: boolean,
    pos: XYZ,
    sz: XYZ,
    col: number,
    rot: XYZ = [0, 0, 0],
  ) {
    if (!this.layers.has(id)) this.layers.set(id, {poses: [], tones: [], geo: geo(), material: m, shade});
    const entry = this.layers.get(id)!,
      d = this.dummy;
    d.position.set(...pos);
    d.scale.set(...sz);
    d.rotation.set(...rot);
    d.updateMatrix();
    entry.poses.push(d.matrix.clone());
    entry.tones.push(new T.Color(col));
  }
  tuft(x: number, y: number, z: number, h: number) {
    const r = this.k.random;
    this.add(
      'blades',
      () => this.needles,
      this.stem,
      false,
      [x, y - 0.06, z],
      [h, h, h],
      [0x559330, 0x98af3d, 0x819e20, 0xaab92c, 0x4e7730][Math.floor(r() * 5)],
      [0, TAU * r(), 0],
    );
  }
  stone(x: number, y: number, z: number, r: number, scale = 0.71) {
    const rand = this.k.random;
    const col = [0xb3af94, 0xc3af87, 0xe8dbcb, 0xadb0a6, 0xc2b5a3][Math.floor(rand() * 5)];
    const s = 0.65 + 0.58 * rand();
    const geo = () => {
      const b = new T.IcosahedronGeometry(1, 2),
        p = b.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const f =
          0.986 +
          0.07 * sin(p.getX(i) * 3.1 + p.getZ(i) * 2.71) * cos(p.getY(i) * 4.13) +
          0.026 * sin(p.getY(i) * 7.44 + p.getX(i) * 7.63);
        p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
      }
      return b;
    };
    this.add('boulder', geo, this.k.rock(0xffffff), true, [x, y, z], [r, r * scale, r * s], col, [
      0.36 * rand(),
      rand() * TAU,
      rand() * 0.31,
    ]);
    if (r > 0.32) this.k.ao(this.shadow, x, y + 0.046, z, r * 3.74, r * 3.52, 0.48);
  }
  flower(x: number, y: number, z: number, h: number, accent = ivory) {
    const r = this.k.random,
      g = () => new T.IcosahedronGeometry(1, 0);
    const dx = (r() - 0.5) * 0.25,
      top = y + h,
      scale = h * 0.235;
    this.add(
      'flowerStem',
      () => new T.CylinderGeometry(0.013, 0.017, 1, 5),
      this.leafMat,
      false,
      [x + (dx * h) / 2, y + h / 2, z],
      [h, h, h],
      0x608832,
      [0, 0, -dx],
    );
    x += dx * h;
    const phase = r() * TAU;
    for (let j = 0; j < 7; j++) {
      const a = phase + (j / 7) * TAU;
      this.add(
        'petals',
        g,
        this.leafMat,
        false,
        [x + scale * 0.54 * cos(a), top + 0.51 * scale * sin(a), z - 0.32 * scale * sin(a)],
        [scale * 0.61, scale * 0.312, scale * 0.227],
        accent,
        [-0.58, 0, a],
      );
    }
    this.add(
      'hearts',
      () => new T.IcosahedronGeometry(1, 1),
      this.leafMat,
      false,
      [x, top + 0.067 * scale, z + 0.13 * scale],
      [scale * 0.38, scale * 0.37, scale * 0.34],
      0xffb214,
    );
  }
  bush(x: number, y: number, z: number, r: number) {
    const rand = this.k.random;
    for (let i = 0; i < 8; i++) {
      const a = rand() * TAU,
        s = r * (0.33 + 0.43 * rand());
      this.add(
        'hedge',
        () => new T.IcosahedronGeometry(1, 1),
        this.leafMat,
        true,
        [x + r * 0.54 * sin(a), y + r * (0.18 + 0.38 * rand()), z + r * 0.43 * cos(a)],
        [s, s * 1.2, s * 0.96],
        [0x397c36, 0x56923c, 0x41762b, 0x71a538, 0x26643d, 0x79ac36][i % 6],
        [rand(), rand(), rand()],
      );
    }
    this.add(
      'foliage',
      this.arbor.spray,
      this.arbor.broad,
      false,
      [x, y + 0.372 * r, z],
      [r * 1.07, r * 0.782, r],
      0x77a12d,
      [0, rand() * TAU, 0],
    );
    this.k.ao(this.shadow, x, y + 0.072, z, r * 3.3, r * 3.3);
  }
  pine(x: number, y: number, z: number, h: number, far = false) {
    const r = this.k.random;
    this.add(
      'bark',
      () => new T.CylinderGeometry(0.55, 1, 1, 9),
      this.leafMat,
      !far,
      [x, y + 0.421 * h, z],
      [h * 0.031, 0.866 * h, h * 0.031],
      0x774625,
      [0, 0, (r() - 0.5) * 0.116],
    );
    const c = [0x72bc72, 0x71b464, 0x4d9b79, 0x69b883, 0xa0b853, 0x5da164][Math.floor(r() * 6)];
    const spread = h * (0.83 + r() * 0.25);
    const a = r() * TAU;
    this.add(
      'needles' + far,
      () => this.arbor.pine(far),
      this.arbor.green,
      !far,
      [x, y, z],
      [spread, h, spread],
      c,
      [0, a, 0],
    );
    this.add(
      'evergreen',
      () => new T.ConeGeometry(1, 1, 9, 2),
      this.leafMat,
      false,
      [x, y + h * 0.575, z],
      [spread * 0.122, h * 0.849, spread * 0.12],
      0x205b39,
      [0, a, 0],
    );
    if (!far) this.k.ao(this.shadow, x, y + 0.08, z, h * 0.66, h * 0.65, 0.48);
  }
  oak(x: number, y: number, z: number, h: number) {
    const r = this.k.random;
    this.add(
      'bark',
      () => new T.CylinderGeometry(0.55, 1, 1, 9),
      this.leafMat,
      true,
      [x, y + 0.36 * h, z],
      [h * 0.054, 0.744 * h, h * 0.054],
      0x7b492a,
      [0, 0, 0.065],
    );
    const tones = [0x678d20, 0x7f9c28, 0x8ba53b, 0x8ab635, 0xb4c13b, 0xa0bf2d];
    for (let i = 0; i < 9; i++) {
      const b = (i * TAU) / 9,
        w = (i % 3 === 0 ? 0.102 : 0.195) * h,
        s = h * (0.103 + r() * 0.115);
      const px = x + w * cos(b),
        pz = z + w * sin(b),
        py = y + h * (i % 3 === 0 ? 0.86 : 0.653 + r() * 0.132);
      const m = vec(px - x, py - y - h * 0.407, pz - z);
      const q = new T.Quaternion().setFromUnitVectors(vec(0, 1), m.clone().normalize()),
        e = new T.Euler().setFromQuaternion(q);
      this.add(
        'bark',
        () => new T.CylinderGeometry(0.55, 1, 1, 9),
        this.leafMat,
        true,
        [x + m.x * 0.5, y + h * 0.407 + m.y * 0.5, z + m.z * 0.5],
        [h * 0.024, m.length(), h * 0.024],
        0x78412b,
        [e.x, e.y, e.z],
      );
      this.add(
        'foliage',
        this.arbor.spray,
        this.arbor.broad,
        true,
        [px, py, pz],
        [s, s * 0.93, s],
        tones[i % 6],
        [0.153, r() * TAU, 0.148],
      );
      this.add(
        'crown',
        () => new T.IcosahedronGeometry(1, 1),
        this.leafMat,
        true,
        [px, py, pz],
        [s * 0.825, s * 0.788, s * 0.798],
        tones[(i + 1) % 4],
      );
    }
    this.k.ao(this.shadow, x, y + 0.095, z, h * 0.71, h * 0.7, 0.55);
  }
  sow(
    path: Path,
    height: Height = flat,
    allow: (x: number, z: number) => boolean = () => true,
    width = 15,
    depth = 11,
  ) {
    const {random: r} = this.k;
    for (let i = 0; i < 886; i++) {
      const x = r() * width * 2 - width,
        z = r() * depth * 2 - depth;
      if (!allow(x, z)) continue;
      const y = height(x, z),
        d = path(x, z);
      if (d < -0.07) {
        if (r() < 0.54 || abs(x) > 10) continue;
        const w = 0.014 + r() ** 2 * 0.067;
        this.add(
          'gravel',
          () => new T.IcosahedronGeometry(1, 0),
          this.leafMat,
          false,
          [x, y - 0.001, z],
          [w * 1.72, w * 0.45, w],
          r() < 0.5 ? 0xd3ac7d : 0xf6d8a2,
          [0.042, r() * TAU, 0.063],
        );
      } else {
        if (d > 0.4 && r() > 0.837) this.stone(x, y + 0.002, z, 0.061 + 0.221 * r() ** 2);
        this.tuft(x, y + 0.067, z, 0.211 + 0.357 * r());
        if (d > 0.1 && i % 5 === 0) {
          const m = r() < 0.66 ? 0xfff6da : r() < 0.68 ? 0xffba36 : 0xe895cf;
          for (let j = 0; j < 3; j++)
            this.flower(x + r() * 0.36, y + 0.03, z + r() * 0.23, 0.224 + 0.32 * r(), m);
        }
      }
    }
  }
  finish() {
    for (const [id, e] of this.layers) {
      const mesh = new T.InstancedMesh(e.geo, e.material, e.poses.length);
      mesh.name = id;
      e.poses.forEach((p, i) => {
        mesh.setMatrixAt(i, p);
        mesh.setColorAt(i, e.tones[i]);
      });
      mesh.castShadow = e.shade;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      this.root.add(mesh);
    }
    this.k.bake(this.shadow);
    this.layers.clear();
  }
}
export function treeLine(g: Garden, avoid: (x: number, z: number) => boolean = () => false) {
  const r = g.k.random;
  for (let i = 0; i < 104; i++) {
    const a = TAU * (i / 104 + 0.015 * r()),
      d = 16 + r() * 12;
    const x = cos(a) * d,
      z = sin(a) * d;
    if (!avoid(x, z)) g.pine(x, -0.27, z, 2.64 + 4.65 * r(), true);
  }
}
export function fence(k: Kit, root: T.Object3D, a: XYZ, b: XYZ) {
  const {box, timber} = k,
    l = vec(...b).sub(vec(...a)),
    length = l.length();
  const f = group(root, ...a);
  f.rotation.y = Math.atan2(-l.z, l.x);
  const n = Math.ceil(length / 1.76);
  for (let i = 0; i <= n; i++) {
    box(f, (i / n) * length, 0.4, 0, 0.145, 0.87, 0.149, timber(0xc79067), 0.033);
    box(f, (i / n) * length, 0.81, 0, 0.175, 0.08, 0.173, timber(), 0.025);
  }
  for (let j of [0.275, 0.625])
    box(f, length * 0.5, j, -0.052, length + 0.156, 0.123, 0.088, timber(), 0.018);
}
