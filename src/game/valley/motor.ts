import * as T from 'three';
import {separateRunningGear} from '../../three/axle';
import {loadPlayVehicle} from '../../three/play-model';
import {vehicleModel} from '../../domain/vehicle-models';
import {ViewerPaint} from '../../three/ViewerPaint';
import {factoryPaint, originalToy} from './trip';
import {restorePaintPreview} from './print';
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
    k.ao(contact, t.position.x, 0.011, t.position.z, radius * 2.34, radius * 1.92, 0.93);
    return t;
  });
  root.scale.setScalar(scale);
  const pad = k.ao(contact, 0, 0.008, 0, length * 1.37, width * 1.42, 0.79);
  contact.traverse((o) => {
    o.userData.ignoreHit = true;
  });
  pad.renderOrder = 2;
  body.add(shell);
  const tireScale = (i: number) => tires[i].scale.y;
  const roll = (ds: number, steer = 0) => {
    for (let i = 0; i < tires.length; i++) {
      if (tires[i].position.x > 0) tires[i].rotation.y = steer;
      wheels[i].rotation.z -= ds / (root.scale.x * radius * Math.max(0.12, tireScale(i)));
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
  const {root, paint, lights, bounds} = await loadPlayVehicle(spec.id, w.stopSignal.signal, false);
  if (w.disposed) {
    disposeModel(root);
    throw Error('Scene changed');
  }
  const size = bounds.getSize(vec()),
    factor = Math.min(4.04 / size.x, 2.185 / size.z);
  const selected = factoryPaint(spec.id);
  if (selected) {
    const coat = new ViewerPaint(root, spec, bounds, true);
    const color = '#' + trip.color.toString(16).padStart(6, '0');
    coat.setPaint(color, selected.finish);
    if (w.id === 'welcome') restorePaintPreview(w, root, size, coat, color + '/' + selected.finish);
    w.beforeDraw.add(() => coat.align(car.group));
    k.cleanups.add(() => coat.dispose());
  }
  const pivots = separateRunningGear(root, bounds) ?? [];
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
export function cruise(car: Motor, target: T.Vector3, dt: number, rate = 4, reverse = false, turnRate = 3.2) {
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
  const steer = clamp(delta, -turnRate * dt, turnRate * dt);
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
  const body = k.transit.getObjectByName(long ? 'Coach' : 'Shuttle')!.clone();
  shell.add(body);
  const shade: T.MeshStandardMaterial[] = [],
    rear: T.MeshStandardMaterial[] = [],
    lamps: T.MeshStandardMaterial[] = [];
  body.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return;
    const m = mesh.material as T.MeshStandardMaterial;
    if (!['Sunburst', 'Honey', 'Rear', 'Lens'].includes(m.name)) return;
    mesh.material = m.clone();
    (m.name === 'Rear' ? rear : m.name === 'Lens' ? lamps : shade).push(mesh.material);
  });
  for (const side of [-1, 1])
    for (const x of [-axle, axle]) {
      const mount = group(parent, x, 0.486, 0.829 * side);
      const wheel = k.pickup.getObjectByName('wheel')!.clone();
      if (side < 0) wheel.rotation.y = PI;
      mount.add(wheel);
      wheels.push(mount);
    }
  const motor = rolling(
    k,
    parent,
    {
      shell,
      wheels,
      shade,
      rear,
      lamps,
      width: 2.165,
      length: length + 0.13,
      roof: 2.331,
      axle,
      radius: 0.486,
      reach: length / 2 + 0.076,
    },
    scale,
  );
  motor.tint(color);
  motor.light(false);
  return motor;
}
