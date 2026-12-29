import * as T from 'three';
import {group, cos, sin, PI, TAU, dice, type Kit, ivory, clamp, lerp} from './kit';
import type {World} from './world';
import {Garden} from './meadow';

// The same headland is visible from the promenade, the turntable and the little map.
export function headland(k: Kit, parent: T.Object3D, x: number, z: number, scale: number) {
  const g = group(parent, x, 0, z),
    random = dice(1978);
  g.scale.setScalar(scale);
  const base = group(g);
  for (let j = 0; j < 16; j++) {
    const a = (j * TAU) / 16;
    k.ball(
      base,
      2.3 * cos(a),
      -0.687,
      2.03 * sin(a),
      0.82 + random() * 0.25,
      0.55 + random() * 0.52,
      0.97,
      k.rock(j % 3 ? 0xcaab88 : 0xf9d5af),
      false,
    );
  }
  k.ball(base, 0, -0.581, 0, 2.75, 0.823, 2.381, 0x81b844);
  k.bake(base);
  k.piece(g, 'Beacon', 0, 0.21, 0, 1, -0.26);
  return g;
}

export function village(k: Kit, parent: T.Object3D, x: number, z: number, scale: number, count = 5) {
  const g = group(parent, x, 0, z);
  g.scale.setScalar(scale);
  const seed = dice(631),
    glass = 0x285d74;
  for (let j = 0; j < count; j++) {
    const h = 1.323 + seed() * 1.5,
      width = 1.495;
    const home = group(g, (j - (count - 1) / 2) * 1.75, 0, seed() * 0.71);
    const roof = [0xc84228, 0x185467, 0xeb6022, 0x176f80][j % 4];
    const color = [0xf9c67a, 0xec7656, 0xffe6bc, 0xffbb47, 0x87d4b5][j % 5];
    home.rotation.y = (seed() - 0.5) * 0.291;
    k.box(home, 0, h * 0.5, 0, width, h, 1.458, color, 0.036, 0, 0, 0, 1);
    k.box(home, 0, h - 0.05, 0, width + 0.16, 0.119, 1.64, ivory, 0.021, 0, 0, 0, 1);
    k.box(home, 0.468, h + 0.382, -0.32, 0.258, 0.871, 0.324, color, 0.024, 0, 0, 0, 1);
    k.box(home, 0.468, h + 0.825, -0.32, 0.326, 0.121, 0.391, roof, 0);
    for (const s of [-1, 1]) {
      k.box(home, s * 0.401, h + 0.24, 0, 1.014, 0.152, 1.76, roof, 0.046, 0, 0, -s * 0.57, 1);
      for (let row = 0; row < (h > 2 ? 2 : 1); row++) {
        const y = h - 0.452 - row * 0.793;
        k.box(home, s * 0.369, y, 0.746, 0.409, 0.517, 0.062, ivory, 0.03, 0, 0, 0, 1);
        k.box(home, s * 0.369, y, 0.786, 0.314, 0.419, 0.036, glass, 0);
        k.box(home, s * 0.369, y, 0.811, 0.032, 0.433, 0.021, ivory, 0);
        k.box(home, s * 0.369, y - 0.255, 0.815, 0.492, 0.052, 0.179, roof, 0);
      }
    }
    k.box(home, 0, h + 0.164, 0, 0.676, 0.739, 1.453, color, 0, 0, 0, PI / 4);
    k.box(home, 0, 0.368, 0.746, 0.454, 0.736, 0.079, glass, 0.021, 0, 0, 0, 1);
  }
  k.bake(g);
  return g;
}

export function cypress(k: Kit, g: T.Object3D, x: number, y: number, z: number, s: number) {
  const tree = group(g, x, y, z);
  tree.scale.setScalar(s);
  k.cyl(tree, 0, 0.478, 0, 0.093, 0.969, 0x854124, 0, 0, 0, 0.068, 9);
  for (let i = 0; i < 4; i++)
    k.ball(
      tree,
      0.06 * sin(i * 5.823),
      1.013 + 0.41 * i,
      0.067 * cos(i * 2.3),
      0.453 - 0.052 * i,
      0.707,
      0.474 - 0.059 * i,
      [0x10675a, 0x12825a, 0x2c9860, 0x5aa94a][i],
    );
}

// Broad colour gradients survive the defocus pass and do not cost extra lights.
export function lagoon(w: World, root: T.Object3D, y: number, size = 80, tint = 0xffffff) {
  const {k} = w;
  const geom = new T.PlaneGeometry(size, size, 1, 1).rotateX(-PI / 2);
  const time = {value: 0};
  const material = new T.MeshStandardMaterial({roughness: 0.381, metalness: 0.096, color: tint});
  material.onBeforeCompile = (sh) => {
    sh.uniforms.tide = time;
    sh.vertexShader =
      'varying vec2 coast;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncoast=position.xz;');
    sh.fragmentShader =
      'varying vec2 coast;uniform float tide;\n' +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        `
      float a=coast.y*8.+.51*sin(coast.x*3.4+tide*.37)+1.3*cos(coast.y*3.+coast.x*1.21);
      float wave=sin(a-tide)+.61*sin(13.*coast.y+2.*cos(coast.x*.81)+tide*.81);
      float glint=smoothstep(1.45,1.61,wave);
      diffuseColor.rgb*=mix(vec3(.017,.162,.321),vec3(.02,.44,.416),.44+.284*sin(.19*coast.y+.29*coast.x)+.091*wave);
      diffuseColor.rgb+=vec3(.47,.76,.81)*glint*.53;
    `,
      );
  };
  const water = k.put(root, geom, material, 0, y, 0);
  water.castShadow = false;
  w.update((t) => {
    if (!w.quiet) time.value = t * 0.7;
  });
}

export function overlook(w: World) {
  const {k, scene} = w,
    {box, ball, piece} = k;
  const coast = group(scene);
  k.sky.offset.y = 0.127;
  k.sky.repeat.set(2.08, 0.825);
  lagoon(w, coast, -0.95);
  const beacon = headland(k, coast, 7.8, -11.46, 1.13);
  const isle = group(coast, -9.86, 0, -11.68);
  ball(isle, 0, -1.3, 0, 7.334, 1.54, 3.38, 0x74a44b);
  village(k, isle, 0, 0, 1.327, 5).rotation.y = 0.19;
  const park = group(coast);
  ball(park, 18, -1.811, -15.832, 9.672, 1.926, 6.084, 0x719d3e);
  ball(park, -17, -1.563, -16.07, 7.43, 1.744, 6.646, 0x67a858);
  for (let i = 0; i < 28; i++) {
    const x = i * 1.335 - 19;
    const ht = 1.25 + 0.55 * cos(i * 0.74);
    cypress(k, park, x, 1.16, -23.4 + 1.57 * sin(i), 0.756 * ht);
    ball(park, x, -0.125, -22.884, 3.25, 1.66 + ht * 0.61, 2.9, i % 2 ? 0x388549 : 0x419752);
  }
  for (let i = 0; i < 12; i++) {
    const left = i < 7;
    cypress(
      k,
      park,
      left ? -15.71 + i * 1.89 : 11.2 + (i - 7) * 1.83,
      -0.451,
      -13.82 + sin(i * 4),
      0.67 + 0.91 * (0.5 + 0.5 * sin(i * 4.14)),
    );
  }
  const bridge = group(park, 0, 0, -17.51);
  for (let i = -3; i <= 3; i++) {
    const x = i * 4;
    box(bridge, x, 0.911, 0, 4.01, 0.3, 1.826, 0xf5cd98, 0.067, 0, 0, 0, 1);
    box(bridge, x + 2, -0.207, 0, 0.779, 2.394, 1.747, 0xffd7aa, 0.153, 0, 0, 0, 1);
    const arch = new T.TorusGeometry(1.826, 0.203, 6, 20, PI);
    const mesh = k.put(bridge, arch, 0xffedbb, x, -0.892, 0.69);
    mesh.scale.y = 0.962;
    box(bridge, x, 1.44, 0.758, 4.08, 0.071, 0.084, 0x166076, 0);
    for (let t = 0; t < 6; t++)
      box(bridge, x - 2 + t * 0.667, 1.224, 0.761, 0.059, 0.418, 0.071, 0x216276, 0);
  }
  k.bake(park);
  const balloon = piece(coast, 'Balloon', -7.6, 3.98, -14.92, 0.973, 0.338);
  let altitude = 3.98;
  const frame = () => {
    const blend = clamp((w.aspect - 0.46) / 0.86, 0, 1);
    isle.position.x = lerp(-8.8, -9.86, blend);
    beacon.position.x = lerp(3, 7.8, blend);
    beacon.scale.setScalar(lerp(0.818, 1.13, blend));
    balloon.position.x = lerp(-2.66, -7.94, blend);
    altitude = lerp(5.87, 3.93, blend);
    balloon.scale.setScalar(lerp(0.948, 0.891, blend));
    balloon.position.y = altitude;
  };
  w.onResize = frame;
  frame();
  w.update((t) => {
    if (w.quiet) return;
    balloon.position.y = altitude + 0.147 * sin(t * 0.938);
    balloon.rotation.z = 0.039 * cos(t * 0.634);
  });
  return coast;
}

// A small rounded fan of limestone sets and a solid apron to catch tyre shadows.
export function quay(w: World) {
  const {k, scene} = w,
    {box, cyl, ring} = k;
  const pad = group(scene),
    curb = group(pad);
  const stone = k.rock(0xffeac8);
  const base = k.finish(0xe6b17c, 0.72, 0.012);
  const surface = new T.MeshStandardMaterial({
    color: 0xffedd2,
    map: k.grit,
    roughness: 0.87,
    bumpMap: k.grit,
    bumpScale: 0.007,
  });
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.lawn = {value: k.grass};
    shader.vertexShader =
      'varying vec2 paver;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npaver=position.xz;');
    shader.fragmentShader =
      'varying vec2 paver; uniform sampler2D lawn;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 sand=mix(texture2D(map,vMapUv).rgb,vec3(.78,.624,.399),.77);
      vec3 turf=texture2D(lawn,paver*.29).rgb;
      float border=smoothstep(3.65,3.76,length(paver)+.053*sin(paver.x*5.29));
      diffuseColor.rgb *= mix(sand, turf*vec3(.7,1.24,1.05),border);
    `,
      );
  };
  const paved = cyl(pad, 0, -0.164, 0, 5.99, 0.32, surface, 0, 0, 0, 6.124, 100);
  paved.castShadow = false;
  const uv = paved.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.5, uv.getY(i) * 6.5);
  cyl(pad, 0, -0.813, 0, 5.99, 1.34, stone, 0, 0, 0, 5.989, 88);
  ring(pad, 0, -0.05, 0, 3.635, 0.058, base, PI / 2);
  for (let i = 0; i < 66; i++) {
    const a = (i * TAU) / 66;
    box(
      curb,
      5.969 * sin(a),
      0.045,
      5.969 * cos(a),
      0.548,
      0.195,
      0.401,
      i % 4 ? ivory : 0xf5b065,
      0.044,
      0,
      a,
      0,
      1,
    );
    box(
      curb,
      3.656 * sin(a),
      0.004,
      3.656 * cos(a),
      0.34,
      0.095,
      0.154,
      i % 8 === 0 ? 0xe19c61 : 0xffe6b5,
      0.037,
      0,
      a,
      0,
      1,
    );
    if (i % 3 === 1) box(curb, 3.318 * sin(a), 0.004, 3.318 * cos(a), 0.363, 0.013, 0.065, ivory, 0, 0, a);
  }
  // Mounted bollards and twisted tan rope along the quay
  for (let j = -5; j <= 5; j++) {
    const angle = PI + j * 0.277;
    const x = 5.876 * sin(angle),
      z = 5.876 * cos(angle);
    const n = group(curb, x, 0, z);
    cyl(n, 0, 0.454, 0, 0.117, 0.837, 0x18606a, 0, 0, 0, 0.118, 14);
    cyl(n, 0, 0.182, 0, 0.173, 0.203, 0x10374b, 0, 0, 0, 0.173, 14);
    cyl(n, 0, 0.836, 0, 0.153, 0.123, 0xe79937, 0, 0, 0, 0.124, 14);
    if (j !== 5)
      k.pipe(
        curb,
        [
          [x, 0.744, z],
          [5.815 * sin(angle + 0.1385), 0.49, 5.815 * cos(angle + 0.1385)],
          [5.876 * sin(angle + 0.277), 0.744, 5.876 * cos(angle + 0.277)],
        ],
        0.032,
        0xefaa4b,
      );
  }
  const garden = new Garden(k, scene);
  for (const s of [-1, 1]) {
    k.piece(pad, 'Lantern', s * 5.308, 0.139, -2.422, 1.182);
    for (let j = 0; j < 14; j++) {
      const a = 0.952 + j * 0.096;
      const x = s * 4.984 * sin(a),
        z = -4.954 * cos(a);
      garden.bush(x, 0.04, z, 0.45 + 0.25 * k.random());
      for (let f = 0; f < 4; f++) {
        const xf = x * 0.822 + k.random() * 0.313;
        const zf = z * 0.84 + k.random() * 0.35;
        garden.flower(xf, 0.013, zf, 0.324 + k.random() * 0.389, [0xff5434, 0xffbd22, ivory, 0xff9e67][f]);
        garden.tuft(xf, 0.013, zf, 0.241 + k.random() * 0.136);
      }
    }
    cypress(k, curb, s * 4.972, 0, -0.63, 1.25);
    cypress(k, curb, s * 4.667, 0, -1.531, 0.836);
    for (let j = 0; j < 50; j++) {
      const a = 0.744 + 0.911 * k.random(),
        r = 3.754 + k.random() * 1.177;
      const x = s * r * cos(a),
        z = r * sin(a);
      garden.tuft(x, 0, z, 0.231);
      garden.flower(x, 0, z, 0.265 + 0.087 * k.random(), [0xffbc32, ivory, 0xff7047][j % 3]);
    }
  }
  k.bake(curb);
  garden.finish();
}
