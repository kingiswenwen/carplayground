import * as T from 'three';
import type {Motor} from './motor';
import {type Kit, group, vec, cos, sin, TAU, max, clamp} from './kit';
export type DirtState = 0 | 1 | 2 | 3;
// Dry -> wet if only rinsed. A sponge soaps either, water removes only soap.
export function scrub(state: DirtState, soap: boolean): DirtState {
  if (state === 3) return 3;
  if (soap) return 2;
  return state === 2 ? 3 : 1;
}
export const centers = [
  [0.102, 0.317],
  [0.178, 0.484],
  [0.265, 0.213],
  [0.34, 0.454],
  [0.443, 0.278],
  [0.501, 0.485],
  [0.573, 0.337],
  [0.664, 0.541],
  [0.711, 0.224],
  [0.776, 0.39],
  [0.857, 0.18],
  [0.898, 0.484],
];
// Sample the actual exposed mesh. A compact sports car and a high truck do not
// share a screen mask. Positions and brush radius are all stored in chassis space.
function project(car: Motor, k: Kit) {
  const origin = car.group;
  origin.updateWorldMatrix(true, true);
  const box = new T.Box3();
  const ray = new T.Raycaster();
  const contacts: T.Vector3[] = [];
  const actor = [car.body, ...car.tires];
  const inv = origin.matrixWorld.clone().invert();
  const surfaces: T.Mesh[] = [];
  for (const part of actor)
    part.traverse((o) => {
      if (!(o instanceof T.Mesh) || !o.visible || o.userData.ignoreHit) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (!mats.some((m) => m instanceof T.MeshStandardMaterial && !m.transparent && m.visible)) return;
      surfaces.push(o);
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(
        o.geometry.boundingBox!.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)),
      );
    });
  const span = box.getSize(vec());
  const unit = span.x / 4.23;
  const probe = (x: number, y: number) => {
    const p = vec(box.min.x + x * span.x, box.min.y + y * span.y, box.max.z + 0.42);
    ray.set(origin.localToWorld(p), vec(0, 0, -1).transformDirection(origin.matrixWorld));
    const out = ray.intersectObjects(surfaces, false)[0];
    return out ? origin.worldToLocal(out.point.clone()) : null;
  };
  for (let i = 0; i < centers.length; i++) {
    const [x, y] = centers[i];
    let hit = probe(x, y);
    for (let j = 1; !hit && j <= 8; j++)
      hit = probe(0.5 + (x - 0.5) * (1 - 0.053 * j), 0.323 + (y - 0.31) * (1 - 0.118 * j));
    contacts.push(hit || vec((x - 0.5) * span.x, y * span.y, span.z * 0.431));
  }
  const src = k.granite;
  return {contacts, unit, surfaces, src};
}
export function makeDirt(k: Kit, car: Motor, stages: DirtState[]) {
  const {contacts, unit, surfaces, src} = project(car, k);
  const positions = contacts.map(
    (p, i) => new T.Vector4(p.x, p.y, p.z, unit * (0.232 + (0.091 * (i % 3)) / 2)),
  );
  const inverse = new T.Matrix4(),
    stain = new Float32Array(stages);
  const used = new Map<T.Material, T.Material>();
  const coat = (m: T.Material) => {
    const matched = used.get(m);
    if (matched) return matched;
    if (!(m instanceof T.MeshStandardMaterial) || m.transparent) return m;
    const paint = m.clone();
    // Keep the registered body/atlas mask from the showroom before adding dirt.
    paint.onBeforeCompile = (s, r) => {
      m.onBeforeCompile.call(paint, s, r);
      Object.assign(s.uniforms, {
        grimeMatrix: {value: inverse},
        grimeCenters: {value: positions},
        grimeStatus: {value: stain},
        grains: {value: src},
      });
      s.vertexShader =
        'uniform mat4 grimeMatrix; varying vec3 localBody;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
    localBody=(grimeMatrix*modelMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>
   `,
        );
      s.fragmentShader =
        `
    varying vec3 localBody;
    uniform vec4 grimeCenters[12];
    uniform float grimeStatus[12];
    uniform sampler2D grains;
    ` + s.fragmentShader;
      const chunk = `
     float mudLevel=0.,matteAmount=0.;
     vec3 tintMud=vec3(0.);
     vec2 groundUV=vec2(localBody.x-.49*localBody.z,localBody.y-.228*localBody.z);
     vec3 grain=texture2D(grains,groundUV*.61).rgb;
     float g=grain.r;
     for(int i=0;i<12;i++){
      vec4 patchArea=grimeCenters[i];
      if(grimeStatus[i]>2.5)continue;
      vec3 diff=(localBody-patchArea.xyz)/patchArea.w;
      float d=dot(diff, diff*vec3(.812,1.,.722));
      if(d>3.3)continue;
      float layer=grimeStatus[i];
      float mask=1.-smoothstep(.89,1.18,d-.83*(g-.414)+.193*sin(7.*diff.y+4.*diff.x));
      float dust=1.-smoothstep(.052,.254,abs(g-.752)*3.65);
      mask=max(mask,dust*(1.-smoothstep(1.23,3.1,d)));
      if(mask>mudLevel){
       mudLevel=mask;
       tintMud=layer>1.5?vec3(.69,.894,.993)*(.94+g*.31):mix(vec3(.116,.052,.021),vec3(.342,.151,.04),g)*(layer>.5?.626:1.);
       matteAmount=layer>1.5?.314:layer>.5?.22:.842;
      }
     }
     diffuseColor.rgb=mix(diffuseColor.rgb,tintMud,mudLevel);
     roughnessFactor=mix(roughnessFactor,matteAmount,mudLevel);
     metalnessFactor=mix(metalnessFactor,.005,mudLevel);
   `;
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        chunk + '\n#include <normal_fragment_begin>',
      );
    };
    paint.customProgramCacheKey = () => m.customProgramCacheKey() + '-chassis-spots-4';
    used.set(m, paint);
    k.keep(paint);
    k.keep(m);
    return paint;
  };
  for (const mesh of surfaces) {
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(coat) : coat(mesh.material);
  }
  const f = group(car.group);
  const foam = k.finish(0xf4ffff, 0.29, 0.1),
    blue = k.finish(0xa8dcef, 0.23, 0.19),
    dark = k.finish(0x603216, 0.59),
    dry = k.finish(0x98542b, 0.76);
  const marks = contacts.map((p, i) => {
    const origin = group(f, p.x, p.y, p.z);
    const bubbles = group(origin),
      crumbs = group(origin);
    for (let j = 0; j < 13; j++) {
      const a = (j * TAU) / 12,
        r = unit * (0.042 + 0.201 * k.random()),
        size = unit * (0.024 + k.random() ** 1.73 * 0.099);
      k.ball(
        bubbles,
        r * cos(a),
        r * sin(a) * 0.76,
        unit * 0.064,
        size,
        size * 0.961,
        size * 0.825,
        j % 4 ? foam : blue,
      );
      if (j < 4)
        k.ball(
          crumbs,
          r * cos(a) * 0.437,
          r * sin(a) * 0.344,
          unit * 0.013,
          size * 0.421,
          size * 0.352,
          size * 0.141,
          j % 3 ? dark : dry,
          false,
        );
    }
    k.bake(bubbles);
    k.bake(crumbs);
    function set(s: DirtState) {
      stain[i] = s;
      stages[i] = s;
      origin.visible = s !== 3;
      bubbles.visible = s === 2;
      crumbs.visible = s < 2;
      crumbs.scale.y = s === 1 ? 1.147 : 1;
    }
    set(stages[i]);
    return {origin, bubbles, crumbs, set, p};
  });
  const sync = () => {
    car.group.updateWorldMatrix(true, false);
    inverse.copy(car.group.matrixWorld).invert();
  };
  function nearest(local: T.Vector3, radius: number, soap: boolean) {
    const list: number[] = [];
    for (let j = 0; j < marks.length; j++) {
      const current = stages[j],
        a = marks[j].p;
      if (current === 3 || (soap && current === 2)) continue;
      if (local.distanceTo(a) < radius * unit) list.push(j);
    }
    return list;
  }
  function apply(i: number, soap: boolean) {
    const original = stages[i],
      s = scrub(original, soap);
    marks[i].set(s);
    return s !== original;
  }
  sync();
  return {
    sync,
    contacts,
    surfaces,
    marks,
    apply,
    nearest,
    unit,
    stages,
    weight: () => clamp(1 - stages.filter((x) => x === 3).length / max(1, stages.length), 0, 1),
  };
}
