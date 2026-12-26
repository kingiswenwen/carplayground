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
// Chassis fractions and outward ray directions. The order is the order of
// four assisted strokes around the actual body, not twelve decals on one side.
export const stations = [
  [0.191, 0.28, 1, 0, 0, 1],
  [0.48, 0.445, 1, 0, 0, 1],
  [0.821, 0.346, 1, 0, 0, 1],
  [1, 0.375, 0.802, 1, 0, 0],
  [0.807, 1, 0.529, 0, 1, 0],
  [1, 0.347, 0.239, 1, 0, 0],
  [0.821, 0.264, 0, 0, 0, -1],
  [0.52, 0.417, 0, 0, 0, -1],
  [0.151, 0.311, 0, 0, 0, -1],
  [0, 0.371, 0.207, -1, 0, 0],
  [0.483, 1, 0.365, 0, 1, 0],
  [0, 0.407, 0.784, -1, 0, 0],
] as const;

function project(car: Motor, k: Kit) {
  const origin = car.group;
  origin.updateWorldMatrix(true, true);
  const box = new T.Box3();
  const ray = new T.Raycaster();
  const contacts: T.Vector3[] = [],
    normals: T.Vector3[] = [];
  const inv = origin.matrixWorld.clone().invert();
  const surfaces: T.Mesh[] = [];
  for (const part of [car.body, ...car.tires])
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
  const span = box.getSize(vec()),
    unit = span.x / 4.23,
    centre = box.getCenter(vec());
  for (const [x, y, z, dx, dy, dz] of stations) {
    const outward = vec(dx, dy, dz);
    const anchor = box.min.clone().add(span.clone().multiply(vec(x, y, z)));
    const direction = outward.clone().negate().transformDirection(origin.matrixWorld);
    let contact: T.Vector3 | undefined,
      normal = outward;
    for (let j = 0; j < 9 && !contact; j++) {
      const p = anchor
        .clone()
        .lerp(centre, j * 0.083)
        .addScaledVector(outward, span.length());
      ray.set(origin.localToWorld(p), direction);
      const h = ray.intersectObjects(surfaces, false)[0];
      if (!h) continue;
      contact = origin.worldToLocal(h.point.clone());
      if (h.normal) {
        const m = inv.clone().multiply(h.object.matrixWorld);
        const raw = h.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(m));
        if (raw.dot(outward) > 0.31) normal = raw;
      }
    }
    contacts.push(contact ?? anchor);
    normals.push(normal);
  }
  return {contacts, normals, unit, surfaces, src: k.granite};
}

export function makeDirt(k: Kit, car: Motor, stages: DirtState[]) {
  const {contacts, normals, unit, surfaces, src} = project(car, k);
  const positions = contacts.map(
    (p, i) => new T.Vector4(p.x, p.y, p.z, unit * (0.323 + (0.118 * (i % 3)) / 2)),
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
      if(d>3.8)continue;
      float layer=grimeStatus[i];
      float streak=.172*sin(10.*diff.y+5.*diff.x+1.9*diff.z)+.07*cos(17.*diff.x+4.*diff.z);
      float mask=1.-smoothstep(.867,1.08,d-.98*(g-.42)+streak);
      float dribble=.105/(.105+abs(sin(6.*diff.x+4.*diff.z+g*.43)));
      mask=max(mask,(1.-smoothstep(.08,.279,abs(diff.x)-dribble*.087))*smoothstep(.31,1.02,dribble)*step(diff.y,-.423)*(1.-smoothstep(.72,1.317,-diff.y)));
      mask*=1.-smoothstep(.969,1.562,d)*smoothstep(.176,.472,g)*.467;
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
    paint.customProgramCacheKey = () => m.customProgramCacheKey() + '-chassis-spots-5';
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
    origin.quaternion.setFromUnitVectors(vec(0, 0, 1), normals[i]);
    const bubbles = group(origin),
      crumbs = group(origin);
    k.ball(bubbles, 0, 0, unit * 0.03, unit * 0.284, unit * 0.226, unit * 0.099, foam);
    for (let j = 0; j < 16; j++) {
      const a = (j * TAU) / 16,
        r = unit * (0.075 + 0.22 * k.random()),
        size = unit * (0.046 + k.random() ** 1.44 * 0.125);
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
      if (j % 2 === 0)
        k.ball(
          crumbs,
          r * cos(a) * 0.437,
          r * sin(a) * 0.344,
          unit * 0.013,
          size * 0.435,
          size * 0.297,
          size * 0.11,
          j % 3 ? dark : dry,
          false,
        );
    }
    k.bake(bubbles, true);
    k.bake(crumbs, true);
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
    normals,
    surfaces,
    marks,
    apply,
    nearest,
    unit,
    stages,
    weight: () => clamp(1 - stages.filter((x) => x === 3).length / max(1, stages.length), 0, 1),
  };
}
