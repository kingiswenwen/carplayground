import * as T from 'three';
import {loadPlayVehicle} from '../../three/play-model';
import {vehicleModel} from '../../domain/vehicle-models';
import {ViewerPaint} from '../../three/ViewerPaint';
import {factoryPaint, originalToy} from './trip';
import {Kit, group, PI, vec, cos, sin, clamp, damp, hypot, max} from './kit';
import {World, shortAngle} from './world';
import {disposeModel} from '../../three/model';
export type Motor = {
  group: T.Group;
  body: T.Group;
  cast: T.Group;
  wheels: T.Group[];
  contact: T.Group;
  tires: T.Group[];
  lamps: T.MeshStandardMaterial[];
  length: number;
  width: number;
  roof: number;
  axle: number;
  radius: number;
  reach: number;
  roll: (ds: number, steer?: number) => void;
  place: (x: number, z: number, yaw?: number, h?: number) => void;
  light: (on: boolean, brake?: boolean) => void;
  tint: (color: number) => void;
  coat?: (color: number | null) => void;
};
type Setup = {
  shell: T.Group;
  wheels: T.Group[];
  length: number;
  width: number;
  roof: number;
  radius: number;
  axle: number;
  reach: number;
  shade: T.MeshStandardMaterial[];
  lamps: T.MeshStandardMaterial[];
  rear: T.MeshStandardMaterial[];
};

function rolling(k: Kit, parent: T.Object3D, model: Setup, scale: number): Motor {
  const {shell, wheels, width, length, roof, axle, radius, reach, shade, lamps, rear} = model;
  const root = group(parent),
    cast = group(root),
    body = group(cast),
    contact = group(root);
  const tires = wheels.map((w) => {
    const t = group(root);
    t.position.copy(w.position);
    w.position.set(0, 0, 0);
    t.add(w);
    k.ao(contact, t.position.x, 0.011, t.position.z, radius * 2.15, radius * 1.69, 0.8);
    return t;
  });
  root.scale.setScalar(scale);
  const pad = k.ao(contact, 0, 0.008, 0, length * 1.31, width * 1.36, 0.61);
  contact.traverse((o) => {
    o.userData.ignoreHit = true;
  });
  pad.renderOrder = 2;
  body.add(shell);
  const roll = (ds: number, steer = 0) => {
    for (let i = 0; i < tires.length; i++) {
      if (tires[i].position.x > 0) tires[i].rotation.y = steer;
      wheels[i].rotation.z -= ds / (scale * radius);
    }
  };
  let initialized = false;
  const place = (x: number, z: number, yaw = root.rotation.y, h = 0.0) => {
    if (initialized) {
      const dx = x - root.position.x,
        dz = z - root.position.z;
      const a = shortAngle(yaw - root.rotation.y);
      const distance = dx * cos(yaw) - dz * sin(yaw);
      roll(distance, clamp(a * 4.5 * Math.sign(distance || 1), -0.3, 0.3));
    }
    root.position.set(x, h, z);
    root.rotation.y = yaw;
    initialized = true;
  };
  const light = (on: boolean, brake = false) => {
    for (const m of lamps) {
      m.emissive.set(0xffda89);
      m.emissiveIntensity = on ? 1.25 : 0.135;
    }
    for (const m of rear) {
      m.emissive.set(0xff2309);
      m.emissiveIntensity = brake ? 0.83 : 0.046;
    }
  };
  const tint = (c: number) => {
    for (const m of shade) {
      m.color.setHex(c);
      if (m.name === 'Honey') m.color.multiplyScalar(0.68);
    }
  };
  return {
    group: root,
    body,
    cast,
    contact,
    wheels,
    tires,
    lamps,
    width: width * scale,
    length: length * scale,
    roof: roof * scale,
    axle: axle * scale,
    radius: radius * scale,
    reach: reach * scale,
    roll,
    place,
    light,
    tint,
  };
}
export function pickup(k: Kit, parent: T.Object3D, color = 0xffb119, scale = 1, tow = false): Motor {
  const shell = group(parent);
  shell.add(k.pickup.getObjectByName('shell')!.clone());
  if (!tow) shell.add(k.pickup.getObjectByName('bed')!.clone());
  const wheels: T.Group[] = [],
    shade: T.MeshStandardMaterial[] = [],
    lamps: T.MeshStandardMaterial[] = [],
    rear: T.MeshStandardMaterial[] = [];
  for (const x of [-1.265, 1.265])
    for (const s of [1, -1]) {
      const o = group(parent, x, 0.486, 0.867 * s);
      const t = k.pickup.getObjectByName('wheel')!.clone();
      if (s < 0) t.rotation.y = PI;
      o.add(t);
      wheels.push(o);
    }
  shell.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const m = o.material as T.MeshStandardMaterial;
    if (['Sunburst', 'Honey', 'Rear', 'Lens'].includes(m.name)) {
      o.material = m.clone();
      (m.name === 'Rear' ? rear : m.name === 'Lens' ? lamps : shade).push(o.material);
    }
  });
  const car = rolling(
    k,
    parent,
    {
      shell,
      wheels,
      shade,
      lamps,
      rear,
      width: 2.24,
      length: 4.18,
      roof: 2.276,
      radius: 0.486,
      axle: 1.265,
      reach: 2.15,
    },
    scale,
  );
  car.tint(color);
  car.light(false);
  car.coat = (value) => car.tint(value ?? 0xffb119);
  return car;
}
export async function player(w: World, scale = 1) {
  const {k, scene, trip} = w;
  if (trip.model === originalToy) return pickup(k, scene, trip.color, scale);
  const spec = vehicleModel(trip.model);
  if (!spec) throw Error('Unknown car');
  const {root, wheels, paint, lights, bounds} = await loadPlayVehicle(spec.id, w.stopSignal.signal);
  if (w.disposed) {
    disposeModel(root);
    throw Error('Scene changed');
  }
  const size = bounds.getSize(vec()),
    factor = Math.min(4.04 / size.x, 2.185 / size.z);
  const selected = factoryPaint(spec.id);
  let recolor: Motor['coat'];
  if (selected || w.id === 'motors') {
    const coat = new ViewerPaint(root, spec, bounds, true);
    if (coat.materialCount > 0)
      recolor = (value) =>
        coat.setPaint(value === null ? null : '#' + value.toString(16).padStart(6, '0'), 'gloss');
    if (selected) coat.setPaint('#' + trip.color.toString(16).padStart(6, '0'), selected.finish);
    k.cleanups.add(() => coat.dispose());
  }
  const pivots: T.Group[] = [];
  root.updateMatrixWorld(true);
  for (const mesh of wheels) {
    if (mesh instanceof T.SkinnedMesh || mesh.children.length) continue;
    const b = new T.Box3().setFromObject(mesh, true),
      s = b.getSize(vec()),
      center = b.getCenter(vec());
    if (s.z > 0.79 || s.x > 1.2) continue;
    let p = pivots.find((v) => v.position.distanceTo(center) < 0.28);
    if (!p) {
      p = new T.Group();
      p.position.copy(center);
      pivots.push(p);
    }
    const local = mesh.matrixWorld.clone().setPosition(mesh.getWorldPosition(vec()).sub(p.position));
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(local);
    p.add(mesh);
  }
  const front = pivots.find((x) => x.position.x > 0);
  const car = rolling(
    k,
    scene,
    {
      shell: root,
      wheels: pivots,
      shade: paint,
      lamps: lights,
      rear: [],
      width: size.z,
      length: size.x,
      roof: size.y,
      radius: max(0.22, front?.position.y || 0.39),
      axle: front?.position.x || 1.44,
      reach: size.x / 2,
    },
    scale * factor,
  );
  car.coat = recolor;
  return car;
}
export function bump(w: World, car: Motor, strength = 0.05) {
  const t = w.time;
  let end = false;
  const tick = (now: number) => {
    if (end) return;
    const s = (now - t) / 0.44;
    car.cast.rotation.z = s >= 1 ? 0 : sin(s * PI * 2) * (1 - s) * strength;
    w.invalidate(true);
    if (s >= 1) {
      end = true;
      w.later(0, () => {
        const i = w.ticks.indexOf(tick);
        if (i !== -1) w.ticks.splice(i, 1);
      });
    }
  };
  if (!w.quiet) w.update(tick);
}
export function cruise(car: Motor, target: T.Vector3, dt: number, rate = 4, reverse = false) {
  const p = car.group.position,
    dx = target.x - p.x,
    dz = target.z - p.z;
  const length = hypot(dx, dz);
  if (length < 0.021) {
    car.roll(0);
    return true;
  }
  let heading = car.group.rotation.y;
  const delta = shortAngle(Math.atan2(-dz, dx) - heading + (reverse ? PI : 0));
  const steer = clamp(delta, -3.2 * dt, 3.2 * dt);
  const move = Math.min(length, dt * rate) * max(0.13, cos(delta)) * (reverse ? -1 : 1);
  heading += steer;
  car.place(p.x + cos(heading) * move, p.z - sin(heading) * move, heading, p.y);
  car.body.rotation.x = damp(car.body.rotation.x, clamp(steer * 0.42, -0.05, 0.05), 9, dt);
  car.light(false, length < 0.65);
  return false;
}
// Friendly little coaches for length and matching games. Same axle and contact math as the pickup.
export function coach(k: Kit, parent: T.Object3D, color: number, scale = 1, long = false): Motor {
  const shell = group(parent),
    wheels: T.Group[] = [],
    length = long ? 5.08 : 3.81,
    axle = long ? 1.671 : 1.163;
  const {box, cyl, ring, finish} = k;
  const lacquer = k.keep(new T.MeshStandardMaterial({color, metalness: 0.19, roughness: 0.244}));
  const window = finish(0x294257, 0.143, 0.38),
    cream = finish(0xffedcb),
    nickel = finish(0xced9e5, 0.25, 0.73);
  const rear = k.keep(new T.MeshStandardMaterial({color: 0xc52b12})),
    head = k.keep(new T.MeshStandardMaterial({color: 0xfff3cf}));
  box(shell, 0, 0.602, 0, length - 0.25, 0.492, 1.324, 0x293334, 0.119);
  box(shell, 0, 0.967, 0, length - 0.141, 0.993, 1.776, lacquer, 0.193, 0, 0, 0, 5);
  box(shell, -0.043, 1.69, 0, length - 0.364, 1.117, 1.767, cream, 0.216, 0, 0, 0, 5);
  box(shell, -0.078, 2.221, 0, length - 0.27, 0.221, 1.86, cream, 0.106, 0, 0, 0, 5);
  box(shell, 0, 1.235, 0, length - 0.139, 0.079, 1.811, nickel, 0.039);
  box(shell, 0, 1.152, 0, length - 0.132, 0.084, 1.784, 0xffcd7a, 0.035);
  for (const side of [-1, 1]) {
    const z = 0.858 * side,
      panes = long ? 5 : 3;
    const width = (length - 0.75) / panes;
    for (let j = 0; j < panes; j++) {
      const x = width * (j - (panes - 1) * 0.5) - 0.027;
      box(shell, x, 1.717, z, width - 0.077, 0.619, 0.13, window, 0.064, 0, 0, 0, 4);
      box(shell, x, 1.463, z * 1.064, width - 0.151, 0.032, 0.051, nickel, 0.013);
    }
    for (const x of [-axle, axle]) {
      const t = group(parent, x, 0.486, 0.869 * side);
      wheels.push(t);
      const a = k.pickup.getObjectByName('wheel')!.clone();
      if (side < 0) a.rotation.y = PI;
      t.add(a);
      k.put(shell, new T.TorusGeometry(0.535, 0.073, 9, 34, PI), lacquer, x, 0.482, z * 1.094);
    }
    box(shell, length * 0.5 - 0.192, 1.726, side * 0.396, 0.121, 0.641, 0.696, window, 0.06);
    box(shell, -length * 0.5 + 0.131, 1.696, side * 0.397, 0.081, 0.649, 0.708, window, 0.04);
    cyl(shell, length * 0.5 - 0.065, 0.863, 0.598 * side, 0.187, 0.124, nickel, 0, 0, PI / 2);
    cyl(shell, length * 0.5 + 0.007, 0.863, 0.598 * side, 0.144, 0.054, head, 0, 0, PI / 2);
    ring(shell, length * 0.5 + 0.033, 0.864, 0.598 * side, 0.148, 0.016, nickel, 0, PI / 2);
    box(shell, -length * 0.5 + 0.057, 0.96, side * 0.684, 0.107, 0.306, 0.141, rear, 0.047);
    box(shell, side * (length * 0.5 - 0.025), 0.539, 0, 0.14, 0.13, 1.74, nickel, 0.052);
    box(shell, 0.614, 1.098, z * 1.054, 0.156, 0.048, 0.05, nickel, 0.013);
  }
  box(shell, length * 0.5 - 0.035, 0.924, 0, 0.126, 0.105, 0.39, nickel);
  k.bake(shell);
  const motor = rolling(
    k,
    parent,
    {
      shell,
      wheels,
      shade: [lacquer],
      rear: [rear],
      lamps: [head],
      width: 2.165,
      length: length + 0.13,
      roof: 2.331,
      axle,
      radius: 0.486,
      reach: length / 2 + 0.076,
    },
    scale,
  );
  motor.light(false);
  return motor;
}
