import * as T from 'three';
import type {World} from './world';
import {PI, TAU, cos, sin, group, ivory, gold, scarlet, lagoon, type Kit} from './kit';
import {lantern, pool, festival, stash, streamers} from './worksite';
import {canopy} from './trackside';
import {badge} from './friends';
import {cypress} from './coast';

export function merryWheel(k: Kit, root: T.Object3D, x: number, z: number, scale = 1) {
  const g = group(root, x, 0, z),
    frame = group(g);
  g.scale.setScalar(scale);
  const {box, cyl, ring} = k;
  const mast = 0x0e617b;
  for (let s of [-1, 1]) {
    box(frame, 1.23 * s, 1.719, 0, 0.247, 4.131, 0.316, mast, 0.078, 0, 0, 0.584 * s);
    box(frame, 2.4 * s, 0.167, 0, 0.926, 0.322, 1.091, gold, 0.077);
  }
  cyl(frame, 0, 3.456, 0, 0.226, 1.411, mast, PI / 2);
  k.bake(frame);
  const wheel = group(g, 0, 3.456, 0.385),
    r = 2.636;
  ring(wheel, 0, 0, 0, r, 0.137, scarlet);
  ring(wheel, 0, 0, 0, r - 0.363, 0.054, gold);
  const seats = Array.from({length: 10}, (_, i) => {
    const a = (TAU * i) / 10;
    box(wheel, r * 0.5 * sin(a), r * 0.5 * cos(a), 0, 0.088, r, 0.079, ivory, 0.022, 0, 0, -a, 1);
    const pod = group(g, r * sin(a), 3.456 + r * cos(a), 0.785);
    const c = [scarlet, gold, 0x3f98dc, lagoon, 0xe97ba4][i % 5];
    box(pod, 0, -0.449, 0, 0.918, 0.441, 0.645, c, 0.156, 0, 0, 0, 3);
    box(pod, 0, 0.212, 0, 0.97, 0.136, 0.698, c, 0.063);
    for (const s of [-1, 1]) cyl(pod, s * 0.356, -0.036, 0, 0.042, 0.646, ivory, 0, 0, 0, 0.042, 10);
    cyl(pod, 0, 0, -0.203, 0.102, 0.441, mast, PI / 2);
    k.bake(pod, true);
    return pod;
  });
  cyl(wheel, 0, 0, 0.121, 0.537, 0.415, gold, PI / 2);
  cyl(wheel, 0, 0, 0.367, 0.413, 0.219, lagoon, PI / 2);
  badge(k, wheel, 0, 0, 0.484, 'star', ivory, 0.817);
  k.bake(wheel, true);
  return (t: number) => {
    wheel.rotation.z = -t * 0.161;
    seats.forEach((g, i) => {
      const a = (TAU * i) / 10 - wheel.rotation.z;
      g.position.set(r * sin(a), 3.456 + r * cos(a), 0.785);
      g.rotation.z = 0.051 * sin(t * 1.176 + i * 2.978);
    });
  };
}

export function tent(k: Kit, p: T.Object3D, x: number, z: number, scale = 1) {
  const g = group(p, x, 0.019, z);
  g.scale.setScalar(scale);
  g.rotation.y = 0.333;
  const face = new T.Shape().moveTo(-1.926, 0).lineTo(0, 2.53).lineTo(1.926, 0).closePath();
  k.put(
    g,
    new T.ExtrudeGeometry(face, {depth: 3.076, bevelSize: 0.072, bevelThickness: 0.042, bevelSegments: 2}),
    0xf5b237,
    0,
    0,
    -1.568,
  );
  for (let s of [-1, 1]) {
    k.box(g, s * 1.016, 1.322, 0, 0.13, 3.434, 3.856, s < 0 ? 0xf87e21 : 0xea5216, 0.054, 0, 0, s * 0.666);
    k.box(g, s * 0.986, 1.349, 1.938, 0.161, 3.539, 0.091, ivory, 0.027, 0, 0, s * 0.664);
    k.cyl(g, s * 2.817, 0.217, 1.657, 0.096, 0.484, 0x793c1f);
    k.pipe(
      g,
      [
        [s * 1.124, 1.124, 1.675],
        [s * 2.833, 0.257, 1.654],
      ],
      0.029,
      ivory,
    );
  }
  k.put(g, new T.ShapeGeometry(face), 0x194651, 0, 0, 1.61).scale.set(0.61, 0.698, 1);
  k.cyl(g, 0, 2.61, 0, 0.091, 4.48, 0xcc8844, PI / 2);
  k.ao(g, 0, 0, 0, 5.487, 5.977, 0.791);
  return g;
}

export function awning(k: Kit, p: T.Object3D, x: number, y: number, z: number, color: number, w = 3.267) {
  const g = group(p, x, y, z);
  for (let i = -4; i <= 4; i++) {
    const c = i % 2 ? ivory : color,
      width = w / 9;
    k.box(g, i * width, 0, 0, width + 0.003, 0.126, 1.013, c, 0.048, 0.363, 0, 0, 1);
    k.cyl(g, i * width, -0.216, 0.433, width * 0.5, 0.144, c, PI / 2, 0, 0, width * 0.5, 14);
  }
  return g;
}

function market(k: Kit, g: T.Group, cake: boolean) {
  const stand = group(g, -3.146, 0.038, -4.117);
  stand.rotation.y = 0.183;
  const red = cake ? 0xe34457 : 0xff6f22;
  awning(k, stand, 0, 2.433, 0, red, 4.173).scale.z = 2;
  for (const s of [-1, 1]) {
    k.cyl(stand, s * 1.74, 1.182, 0.191, 0.089, 2.472, k.timber(0xb67942));
    k.box(stand, s * 1.397, 0.598, 0.184, 0.276, 1.025, 0.88, k.timber(0xc88952));
  }
  k.box(stand, 0, 1.079, 0.196, 3.977, 0.183, 1.101, k.timber(), 0.084);
  k.box(stand, 0, 0.741, 0.613, 3.839, 0.661, 0.15, k.timber(0xa46632));
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 1.168;
    k.box(stand, x, 1.196, 0.237, 1.094, 0.12, 0.884, ivory, 0.042);
    if (cake) {
      const pastry = group(stand, x, 1.251, 0.285);
      k.cyl(pastry, 0, 0.188, 0, 0.347, 0.376, j === 1 ? 0xe99387 : 0xc6763f);
      k.cyl(pastry, 0, 0.322, 0, 0.373, 0.128, ivory);
      for (let f = 0; f < 5; f++)
        k.ball(
          pastry,
          0.233 * cos(f * 1.257),
          0.427,
          0.233 * sin(f * 1.257),
          0.089,
          0.093,
          0.091,
          scarlet,
          false,
        );
    } else {
      for (let f = 0; f < 8; f++)
        k.ball(
          stand,
          x - 0.373 + 0.243 * (f % 4),
          1.411 + 0.075 * (f % 2),
          0.13 + 0.322 * Math.floor(f / 4),
          0.146,
          0.172,
          0.155,
          [scarlet, gold, 0x77b643][j],
          false,
        );
    }
  }
}

export function weather(w: World) {
  const {k, scene} = w;
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(1, 5, 4),
    new T.MeshBasicMaterial({color: 0xc3ecff, transparent: true, opacity: 0.577, depthWrite: false}),
    302,
  );
  const splash = new T.InstancedMesh(
    new T.TorusGeometry(0.106, 0.012, 4, 15),
    new T.MeshBasicMaterial({color: 0xa9ddf7, transparent: true, opacity: 0.693, depthWrite: false}),
    32,
  );
  drops.frustumCulled = splash.frustumCulled = false;
  scene.add(drops, splash);
  const parts = Array.from({length: drops.count}, () => [
    k.random() * 10.21 - 1.617,
    k.random() * 7.911,
    k.random() * 8.417 - 4.361,
  ]);
  const dummy = new T.Object3D();
  const glint = k.finish(0x588c99, 0.137, 0.359);
  for (let j = 0; j < 13; j++) {
    const q = parts[j];
    k.ball(scene, q[0], 0.014, q[2], 0.372 + 0.392 * k.random(), 0.029, 0.226 + 0.226 * k.random(), glint);
  }
  k.sun.intensity = 1.531;
  k.ambient.intensity = 0.924;
  k.sun.color.set(0xc3e8ff);
  k.fill.color.set(0x9fd1fc);
  const cloud = group(scene, 3.593, 4.459, -3.897);
  for (let j = 0; j < 7; j++)
    k.ball(
      cloud,
      j * 0.847 - 2.774,
      0.261 * cos(j * 2.373),
      0.598 * sin(j * 2.316),
      1.151,
      0.609 + 0.32 * sin(j * 1.136) ** 2,
      0.896,
      0xc2dfea,
    );
  k.bake(cloud);
  return (time: number, x: number, open: boolean) => {
    const t = w.quiet ? 0 : time;
    cloud.position.x = 3.619 + sin(t * 0.49) * 0.534;
    for (let i = 0; i < parts.length; i++) {
      const [u, v, z] = parts[i];
      const progress = (v + t * 5.732) % 7.047,
        y = 7.052 - progress;
      const dx = u + 0.068 * progress;
      const shield = open && Math.hypot(dx - (x - 1.14), z) < 1.181;
      dummy.scale.set(0.012, 0.087, 0.012);
      if ((shield && y < 3.461) || (Math.abs(dx - x) < 2.1 && Math.abs(z) < 1.11 && y < 2.187))
        dummy.scale.setScalar(0);
      dummy.rotation.set(0, 0, 0.068);
      dummy.position.set(dx, y, z);
      dummy.updateMatrix();
      drops.setMatrixAt(i, dummy.matrix);
      if (i < splash.count) {
        dummy.rotation.set(-PI / 2, 0, 0);
        dummy.position.set(u + 0.479, 0.058, z);
        dummy.scale.setScalar(shield ? 0 : ((time + v) % 1) * 1.738);
        dummy.updateMatrix();
        splash.setMatrixAt(i, dummy.matrix);
      }
    }
    drops.instanceMatrix.needsUpdate = splash.instanceMatrix.needsUpdate = true;
  };
}
export function outing(w: World) {
  const {k, scene, id} = w;
  const extras = group(scene);
  switch (id) {
    case 'C03': {
      const spin = merryWheel(k, scene, -3.172, -5.5, 0.942);
      const gifts = group(scene);
      festival(k, gifts, 2.163, -2.773, 0.942);
      canopy(k, extras, 4.534, 0.029, -3.951, 1.466);
      stash(k, extras, 'Bench', 4.721, 0.027, -3.872, 1.283, -0.238);
      stash(k, extras, 'Suitcase', -5.845, 0.027, 2.443, 0.821, 0.438);
      streamers(k, extras, [-0.21, 3.038, -5.431], [2.638, 2.765, -3.295], 6, 0.544);
      w.update((t) => {
        if (!w.quiet) spin(t);
      });
      break;
    }
    case 'C02':
      market(k, extras, true);
      awning(k, extras, 4.909, 2.052, -2.687, 0xeb4b4c).rotation.y = -0.273;
      festival(k, extras, 2.201, -3.712, 1.196);
      stash(k, extras, 'Basket', 6.349, 0.06, 2.813, 0.947, 0.082);
      break;
    case 'E02':
      stash(k, extras, 'Stop', -5.113, 0.021, -2.494, 1.216, 0.267);
      stash(k, extras, 'Bench', -3.237, 0.03, -2.577, 1.028, 0.05);
      stash(k, extras, 'Suitcase', -1.114, 0.072, -2.445, 0.896, -0.286);
      lantern(k, extras, 2.656, -2.371, 1.179);
      awning(k, extras, 4.903, 2.054, -2.657, lagoon).rotation.y = -0.251;
      break;
    case 'H01':
      canopy(k, extras, -4.106, 0.027, -2.975, 1.488);
      stash(k, extras, 'Bench', -3.986, 0.038, -2.919, 1.056, 0.346);
      stash(k, extras, 'Basket', -2.081, 0.051, -2.619, 1.13, 0.253);
      stash(k, extras, 'Flowerpot', 2.391, 0.082, -2.546, 1.16, 0.157);
      festival(k, extras, -6.193, -2.577, 0.969);
      break;
    case 'S03':
      k.box(extras, -3.797, 0.874, -2.761, 0.546, 1.814, 0.558, 0x1a6272, 0.121);
      k.box(extras, -3.796, 1.793, -2.733, 1.356, 1.331, 1.837, scarlet, 0.413);
      k.box(extras, -3.791, 1.656, -1.838, 1.064, 0.184, 0.15, 0x312932, 0.057);
      const letter = group(extras, -3.798, 1.964, -1.776);
      k.box(letter, 0, 0, 0, 0.636, 0.352, 0.074, ivory, 0.032);
      for (let s of [-1, 1])
        k.box(letter, s * 0.147, 0.055, 0.046, 0.354, 0.033, 0.019, 0x843e28, 0.005, 0, 0, s * 0.528);
      lantern(k, extras, 2.379, -2.573, 1.133, true);
      stash(k, extras, 'Pail', 6.531, 0, 0.987, 0.883, -0.254);
      break;
    case 'L01': {
      tent(k, extras, -3.914, -4.874, 1.072);
      tent(k, extras, 4.628, -4.776, 1.084).rotation.y = -0.401;
      const fire = group(extras, 3.319, 0.015, -2.006);
      for (let j = 0; j < 7; j++) {
        k.ball(
          fire,
          0.511 * cos((TAU * j) / 7),
          0.141,
          0.511 * sin((TAU * j) / 7),
          0.254,
          0.183,
          0.211,
          0x897160,
          false,
        );
        const flame = k.finish(j % 2 ? 0xff6f17 : 0xffb722, 0.427);
        flame.emissive.set(0xffa814).multiplyScalar(0.431);
        k.ball(
          fire,
          0.186 * cos((TAU * j) / 7),
          0.383,
          0.181 * sin((TAU * j) / 7),
          0.179,
          0.31 + 0.157 * sin(j * 7.23),
          0.193,
          flame,
        );
      }
      k.halo(fire, 0, 0.557, 0.19, 1.786, 0xff8619, 0.472);
      stash(k, extras, 'Bench', -0.16, 0.04, -3.812, 0.846, -0.545);
      stash(k, extras, 'Suitcase', 2.276, 0.075, -3.159, 1.037, 0.343);
      for (let i = -1; i <= 1; i++)
        cypress(k, extras, 1.021 + i * 1.368, 0.07, -6.875 + 0.68 * cos(i * 3), 1.35 + 0.821 * sin(i * 3.43));
      lantern(k, extras, -0.749, -2.533, 0.724, true);
      break;
    }
  }
  k.bake(extras, true);
}

export function moonlight(w: World) {
  const {scene, k} = w;
  k.ambient.intensity = 0.487;
  k.ambient.color.set(0xa8b5ff);
  k.sun.intensity = 0.751;
  w.scene.environmentIntensity = 0.126;
  const g = group(scene);
  for (let s of [-1, 1]) {
    lantern(k, g, s * 6.689, -3.78, 1.442, true);
    for (let i = 0; i < 8; i++) {
      const x = s * (1.732 + i * 0.761),
        z = 1.53 + 0.577 * cos(i * 1.586);
      const height = 0.219 + 0.211 * sin(i * 3.514) ** 2;
      k.cyl(g, x, height / 2, z, 0.093, height, ivory, 0, 0, 0, 0.057, 9);
      k.ball(g, x, height, z, 0.193, 0.111, 0.186, i % 2 ? scarlet : gold);
      k.ball(g, x - 0.071, height + 0.091, z + 0.057, 0.042, 0.023, 0.039, ivory, false);
    }
  }
  streamers(k, g, [-6.697, 3.041, -3.78], [6.693, 3.041, -3.78], 17, 0.591, false);
  const sky = group(scene, 3.316, 4.97, -9.333);
  const moon = badge(k, sky, 0, 0, 0, 'moon', gold, 2.75);
  const light = k.finish(0xffdd84, 0.5, 0.067);
  light.emissive.set(0xffc658).multiplyScalar(1.39);
  moon.traverse((n) => {
    if (n instanceof T.Mesh) n.material = light;
  });
  k.halo(sky, 0, 0, -0.089, 4.174, 0xffcd77, 0.481);
  for (let j = 0; j < 5; j++) {
    const x = -2.217 + j * 1.641;
    k.ball(g, x, 0.136, 5.212, 0.059, 0.069, 0.052, light, false);
    pool(k, g, x, 0.086, 5.212, 0.771, 0xffc70b, 0.68);
  }
  const windows = new T.PointLight(0xffb255, 8.441, 5.698, 1.584);
  windows.position.set(-5.494, 1.386, -4.963);
  scene.add(windows);
  k.bake(g);
}
