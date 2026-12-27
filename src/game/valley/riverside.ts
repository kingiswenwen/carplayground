import * as T from 'three';
import {group, PI, TAU, vec, sin, cos, ivory, gold, scarlet, lagoon, type Kit} from './kit';
import {JOINT} from './traffic';
import {stash, lantern, streamers, festival} from './worksite';
import type {World} from './world';
import {badge} from './friends';

export function riverQuay(w: World) {
  const {k, scene} = w,
    {box, cyl} = k;
  const bank = group(scene);
  const blue = 0x06637a,
    dark = 0x164352;
  const signals = [-1, 1].map((s) => {
    const wharf = group(bank, s * 3.359, -0.125, -2.813);
    for (let j = 0; j < 7; j++)
      box(
        wharf,
        0,
        0.031,
        j * 0.36 - 0.99,
        1.963,
        0.18,
        0.347,
        k.timber(j % 2 ? 0xd9ac65 : 0xc99553),
        0.039,
        0,
        0,
        0,
        1,
      );
    for (const t of [-1, 1])
      for (const x of [-1, 1]) {
        cyl(wharf, x * 0.836, -0.475, t * 0.911, 0.151, 1.742, blue, 0, 0, 0, 0.159, 16);
        cyl(wharf, x * 0.836, 0.351, t * 0.911, 0.166, 0.177, ivory, 0, 0, 0, 0.167, 16);
      }
    const post = group(wharf, -s * 0.391, 0, 0.493);
    cyl(post, 0, 1.091, 0, 0.084, 2.223, dark);
    cyl(post, 0, 0.192, 0, 0.198, 0.387, blue);
    const head = group(post, 0, 1.744, 0);
    // Keep the lenses out of the static quay mesh. A tablet may rotate mid-crossing.
    scene.attach(head);
    w.beforeDraw.add(() => head.quaternion.copy(w.camera.quaternion));
    box(head, 0, 0, 0, 0.546, 1.026, 0.661, blue, 0.154);
    const lenses = [0xff3925, 0x24f891].map((c, i) => {
      const light = k.keep(new T.MeshStandardMaterial({color: c, emissive: c, roughness: 0.185}));
      const y = 0.229 - i * 0.462;
      cyl(head, 0, y, 0.338, 0.227, 0.132, dark, PI / 2);
      k.ball(head, 0, y, 0.431, 0.155, 0.155, 0.093, light);
      return {light, color: c, halo: k.halo(head, 0, y, 0.594, 0.865, c, 0.506)};
    });
    const beacon = group(scene, s * 3.433, 0.016, 1.657);
    cyl(beacon, 0, 0.523, 0, 0.146, 1.043, dark);
    cyl(beacon, 0, 0.28, 0, 0.179, 0.411, blue);
    const lid = k.keep(new T.MeshStandardMaterial({color: gold, emissive: gold}));
    cyl(beacon, 0, 1.088, 0, 0.141, 0.293, lid, 0, 0, 0, 0.106, 18);
    if (s > 0) {
      k.piece(wharf, 'Life', 0.151, 0.682, 1.093, 0.648, -0.126);
      stash(k, bank, 'Bench', 5.159, 0.176, -3.176, 0.908, -0.281);
      lantern(k, bank, 6.706, -1.573, 0.94);
    } else stash(k, bank, 'Suitcase', -4.724, 0.093, -2.448, 0.843, 0.473);
    return (open: number, time: number, green: boolean) => {
      for (let i = 0; i < 2; i++) {
        const on = i === (green ? 1 : 0);
        const {light, color} = lenses[i];
        light.color.setHex(on ? color : 0x0b1920);
        light.roughness = on ? 0.25 : 1;
        light.emissiveIntensity = on ? 1.346 : 0;
        lenses[i].halo.visible = on;
      }
      lid.emissiveIntensity = open > 1 && open < 71 ? 0.858 + 0.46 * sin(time * 9) : 0.12;
    };
  });
  k.bake(bank);
  return (angle: number, t: number, green: boolean) => signals.forEach((change) => change(angle, t, green));
}

export function supports(k: Kit, arm: T.Group, s: number) {
  const {box, cyl} = k;
  const rail = k.finish(0x127578, 0.346, 0.267);
  // The rails fold with the leaf about the very same bronze pin.
  for (const side of [-1, 1]) {
    const z = side * 1.302;
    for (let j = 0; j < 5; j++) {
      const x = -s * (0.128 + 0.637 * j);
      box(arm, x, 0.183, z, 0.086, 0.456, 0.087, rail, 0.021, 0, 0, 0, 1);
      cyl(arm, x, 0.419, z, 0.072, 0.072, 0xf7be4e, 0, 0, 0, 0.075, 10);
      if (j % 2 === 0) box(arm, x, 0.245, z * 1.044, 0.069, 0.106, 0.022, ivory, 0.009);
    }
    box(arm, -s * 1.409, 0.376, z, 2.723, 0.103, 0.114, rail, 0.039);
    box(arm, -s * 1.409, 0.187, z, 2.632, 0.042, 0.054, ivory, 0.019);
  }
}

export function windKite(k: Kit, root: T.Object3D) {
  const fabric = group(root);
  const colors = [0xe84420, 0xffc125, 0x27a999, 0xe84420];
  const corners = [
    [0, 1.043],
    [0.894, 0.212],
    [0, -0.924],
    [-0.894, 0.212],
  ];
  const apex = vec(0, 0.156, 0.235);
  for (let j = 0; j < 4; j++) {
    const a = corners[j],
      b = corners[(j + 1) % 4];
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute([0, 0.156, 0.235, ...b, 0, ...a, 0], 3));
    geo.computeVertexNormals();
    k.put(fabric, geo, new T.MeshStandardMaterial({color: colors[j], side: T.DoubleSide, roughness: 0.661}));
    k.pipe(
      fabric,
      [
        [a[0], a[1], 0],
        [b[0], b[1], 0],
      ],
      0.022,
      ivory,
    );
    k.pipe(
      fabric,
      [
        [a[0], a[1], 0],
        [apex.x, apex.y, apex.z],
      ],
      0.019,
      ivory,
    );
  }
  badge(k, fabric, 0, 0.177, 0.263, 'star', ivory, 0.641);
  const path: [number, number, number][] = [];
  for (let j = 0; j <= 9; j++) {
    const x = 0.417 * sin(j * 0.677),
      y = -0.923 - 0.191 * j,
      z = 0.038 * j;
    path.push([x, y, z]);
    if (j % 2) {
      for (const s of [-1, 1]) {
        k.cyl(
          fabric,
          x + 0.097 * s,
          y,
          z,
          0.104,
          0.196,
          j % 3 ? scarlet : gold,
          0,
          0,
          (s * PI) / 2,
          0.021,
          5,
        );
      }
    }
  }
  k.pipe(fabric, path, 0.016, ivory);
  k.bake(fabric);
  return fabric;
}

export function workBridge(w: World) {
  const {k, scene} = w;
  const detail = group(scene),
    straps = group(scene);
  const {box, cyl, pipe} = k;
  const repair = w.id === 'H02',
    pivot = w.id === 'T03';
  const brass = k.finish(0xd89a35, 0.281, 0.55),
    trim = k.finish(0x11506a, 0.289, 0.337);
  for (const s of [-1, 1]) {
    const x = s * 3.173;
    if (!pivot) {
      for (let t = 0; t < 2; t++) {
        const z = -1.624 + t * 3.135;
        cyl(detail, x, 0.677, z, 0.155, 1.329, k.timber(0xc8874d));
        cyl(detail, x, 1.28, z, 0.187, 0.157, brass);
        cyl(detail, x, 0.208, z, 0.197, 0.344, trim);
      }
    } else {
      const cog = group(detail, x, 0.11, -1.75);
      cyl(cog, 0, 0.739, 0, 0.091, 1.448, trim);
      const rotor = group(scene, x, 1.568, -1.65);
      for (let j = 0; j < 6; j++) {
        const vane = group(rotor);
        vane.rotation.z = (j * PI) / 3;
        box(vane, 0, 0.331, 0, 0.176, 0.54, 0.068, [lagoon, ivory, gold][j % 3], 0.029, 0.238);
      }
      k.ball(rotor, 0, 0, 0.087, 0.139, 0.139, 0.146, scarlet);
      k.bake(rotor);
      w.update((t) => {
        if (!w.quiet) rotor.rotation.z = s * t * 1.83;
      });
    }
  }
  if (pivot) {
    for (let i = -1; i <= 1; i++) {
      const x = (i * 2 * JOINT) / 3;
      const axis = group(detail, x, -0.387, 0);
      cyl(axis, 0, -0.111, 0, 0.638, 0.205, trim);
      cyl(axis, 0, 0.053, 0, 0.853, 0.132, brass);
      for (let j = 0; j < 12; j++) {
        const a = (TAU * j) / 12;
        box(axis, 0.82 * cos(a), 0.04, 0.82 * sin(a), 0.173, 0.113, 0.173, 0x425655, 0.028, 0, -a, 0, 1);
      }
    }
    k.piece(detail, 'Balloon', -6.213, 1.59, -7.228, 1.129);
    k.piece(detail, 'Balloon', 2.286, 1.638, -12.361, 0.627);
  } else {
    for (const s of [-1, 1]) {
      const z = s * 1.467;
      // Catenary rope and stanchions stay outside the tyre path.
      if (s === 1 && repair) continue;
      for (let j = 0; j < 2; j++) {
        const y = 1.215 - 0.373 * j;
        pipe(
          straps,
          [
            [-3.141, y, z],
            [-1.51, y - 0.246, z],
            [0, y - 0.334, z],
            [1.51, y - 0.246, z],
            [3.141, y, z],
          ],
          j ? 0.022 : 0.042,
          repair ? 0x1b465b : 0xf0b869,
        );
      }
      for (let j = -2; j <= 2; j++) {
        const x = j * 0.972;
        cyl(
          straps,
          x,
          0.639 + 0.063 * j * j,
          z,
          0.03,
          0.714 + 0.124 * j * j,
          repair ? 0x0b5c6f : 0xc0773e,
          0,
          0,
          0,
          0.031,
          8,
        );
      }
    }
    if (repair) {
      for (let j = 0; j < 3; j++) stash(k, detail, 'Cone', 3.792 + j * 0.811, 0.01, 1.529, 0.656);
      stash(k, detail, 'Chest', 5.514, 0.098, -2.26, 1.166, -0.423);
      k.piece(detail, 'Life', -3.159, 0.837, -1.43, 0.593, 0.095);
    } else {
      festival(k, detail, 4.086, -1.978, 1.031);
      stash(k, detail, 'Basket', 6.26, 0.107, -2.11, 0.941, -0.34);
      lantern(k, detail, -4.578, -1.991, 0.933);
      streamers(k, detail, [-3.13, 1.233, -1.47], [3.13, 1.233, -1.47], 11, 0.39, true);
    }
  }
  k.bake(detail);
  k.bake(straps);
  return {straps};
}

// A mast-mounted telescopic crane. The jib slews horizontally while a bridle
// tracks the lifted deck section. The grabber follows the same pose on touch.
export function derrick(w: World) {
  const {k, scene} = w;
  const {box, cyl, ring} = k;
  const gold = k.finish(0xfea719, 0.266, 0.128),
    dark = k.finish(0x193949, 0.327, 0.236);
  const x = -3.031,
    z = -2.661;
  const mast = group(scene, x, 0, z);
  const turret = group(mast, 0, 3.721, 0);
  const base = group(mast);
  cyl(base, 0, -0.719, 0, 0.722, 1.618, k.rock(0xb9bdac));
  cyl(base, 0, 0.132, 0, 0.69, 0.378, dark);
  cyl(base, 0, 0.386, 0, 0.519, 0.223, gold);
  cyl(base, 0, 1.977, 0, 0.183, 3.351, dark);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      box(base, a * 0.267, 1.987, b * 0.239, 0.119, 3.106, 0.116, gold, 0.025, 0, 0, 0, 1);
  for (let j = 0; j < 6; j++) {
    box(base, 0, 0.714 + j * 0.508, 0.239, 0.098, 0.742, 0.11, gold, 0.019, 0, 0, j % 2 ? 0.791 : -0.791, 1);
    box(base, 0, 0.689 + j * 0.504, 0, 0.694, 0.076, 0.632, dark, 0.028, 0, 0, 0, 1);
  }
  cyl(base, 0, 3.454, 0, 0.564, 0.228, gold);
  cyl(base, 0, 3.616, 0, 0.537, 0.096, dark);
  k.bake(base);
  const body = group(turret);
  box(body, -0.311, 0.23, 0, 1.266, 0.557, 0.772, gold, 0.127);
  box(body, -0.569, 0.297, 0, 0.59, 0.419, 0.839, dark, 0.074);
  box(body, -0.158, 0.741, 0, 0.722, 0.712, 0.801, gold, 0.102);
  box(body, -0.143, 0.764, 0, 0.734, 0.457, 0.822, 0x20596a, 0.117);
  box(body, -0.171, 1.149, 0, 0.802, 0.106, 0.892, ivory, 0.043);
  for (let j = 0; j < 3; j++)
    box(body, -0.766 + 0.212 * j, 0.239, 0.432, 0.092, 0.335, 0.024, ivory, 0.009, 0, 0, 0.267, 1);
  k.bake(body);
  const arm = group(turret, 0.234, 0.289, 0);
  box(arm, 0.5, 0, 0, 1, 0.281, 0.292, dark, 0.087);
  box(arm, 0.283, 0.043, 0, 0.602, 0.374, 0.411, gold, 0.053);
  for (let j = 0; j < 4; j++)
    box(arm, 0.32 + j * 0.066, 0.041, 0.216, 0.028, 0.381, 0.034, dark, 0.01, 0, 0, 0.057, 1);
  const end = group(turret, 0, 0.233, 0);
  cyl(end, 0, 0, 0, 0.246, 0.428, gold, PI / 2);
  ring(end, 0, 0, 0.223, 0.142, 0.053, dark);
  const rope = cyl(turret, 0, 0, 0, 0.029, 1, dark, 0, 0, 0, 0.028, 10);
  const magnet = group(turret);
  cyl(magnet, 0, 0, 0, 0.329, 0.164, dark);
  cyl(magnet, 0, 0.121, 0, 0.264, 0.12, gold);
  cyl(magnet, 0, 0.214, 0, 0.168, 0.134, dark);
  const bridle = group(scene);
  for (const v of [-1, 1])
    for (const u of [-1, 1])
      k.pipe(
        bridle,
        [
          [0, 0.618, 0],
          [u * 0.788, 0.049, v * 0.987],
        ],
        0.027,
        0x643819,
      );
  k.bake(bridle);
  let point = vec(-1.249, 1.275, -2.792);
  return (target: T.Vector3 | undefined, dt: number) => {
    if (target) point.copy(target).add(vec(0, 0.689, 0));
    else point.lerp(vec(-1.249, 1.275, -2.792), 1 - Math.exp(-dt * 9));
    bridle.visible = !!target;
    if (target) bridle.position.copy(target);
    const len = Math.hypot(point.x - x, point.z - z);
    const yaw = -Math.atan2(point.z - z, point.x - x);
    turret.rotation.y = yaw;
    arm.scale.x = Math.max(0.172, len - 0.234);
    end.position.x = len;
    const lift = 3.944 - point.y;
    rope.position.set(len, 0.223 - lift * 0.5, 0);
    rope.scale.y = Math.max(0.1, lift);
    magnet.position.set(len, point.y - 3.721, 0);
    if (target || Math.abs(point.y - 1.275) > 0.001) w.invalidate(true);
  };
}
