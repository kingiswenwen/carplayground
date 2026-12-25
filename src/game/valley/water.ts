import * as T from 'three';
import {Kit, group, PI, cos, sin, abs, clamp, smoothstep} from './kit';
import {landscape, Garden, fence, treeLine} from './meadow';
import {flag} from './friends';
import type {World} from './world';
export function channel(k: Kit, g: T.Object3D, length = 62, meander = true) {
  const wave = new T.PlaneGeometry(9.3, length, 48, 197).rotateX(-PI / 2);
  const surf = wave.attributes.position;
  if (meander) for (let i = 0; i < surf.count; i++) surf.setX(i, surf.getX(i) + bend(surf.getZ(i)));
  const waterMat = new T.MeshStandardMaterial({
    color: 0x239da0,
    roughness: 0.23,
    metalness: 0.16,
    side: T.DoubleSide,
  });
  const t = {value: 0};
  waterMat.onBeforeCompile = (sh) => {
    sh.uniforms.seconds = t;
    sh.vertexShader = 'uniform float seconds; varying vec2 river;\n' + sh.vertexShader;
    sh.vertexShader = sh.vertexShader.replace(
      '#include <begin_vertex>',
      `
   vec3 transformed=position;
   river=position.xz;
   transformed.y+=.023*sin(position.z*4.11+position.x*2.44-seconds*1.5)
     +.017*sin(position.x*7.1+position.z*1.97-seconds*1.69)+.011*sin(position.z*10.1-seconds*2.96);`,
    );
    sh.fragmentShader =
      `uniform float seconds;
   varying vec2 river;
   float wr(vec2 p,float t){
    p.y-=t*.47;
    return sin(p.y*6.123+1.35*sin(p.x*3.025+p.y*.6-t*.3))+.47*cos(p.y*16.3+1.34*sin(p.x*6.5-p.y*3.4+t*.781))
     +.277*sin(p.y*28.73+p.x*5.61-t*.714+1.334*cos(p.x*10.518+p.y*4.147));
   }
   ` + sh.fragmentShader;
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
   float wave=wr(river,seconds);
   float edge=smoothstep(1.67,2.96,abs(river.x)+wave*.171);
   float noise=sin(river.x*1.53+river.y*.69)*cos(river.y*.82+sin(river.x));
   diffuseColor.rgb=mix(vec3(.016,.278,.286),vec3(.056,.547,.508),.51+.29*noise+.218*wave);
   diffuseColor.rgb*=1.-.37*edge;
   float glints=smoothstep(1.39,1.68,wave+.23*sin(river.x*15.9));
   diffuseColor.rgb+=vec3(.59,.88,.81)*(glints*.78+edge*smoothstep(.69,1.264,wave)*.47);
   `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
   float dx=wr(river+vec2(.028,0.),seconds)-wave;
   float dz=wr(river+vec2(0.,.028),seconds)-wave;
   normal=normalize(normal+mat3(viewMatrix)*vec3(dx,0.,dz)*.24);`,
      );
  };
  const surface = k.put(g, wave, waterMat, 0, -1.075, 0);
  surface.castShadow = false;
  const foam = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({color: 0xc8f6e5, transparent: true, opacity: 0.78}),
    84,
  );
  g.add(foam);
  const rand = k.random,
    dummy = new T.Object3D();
  const particles = Array.from({length: foam.count}, () => ({
    x: (rand() - 0.5) * 5.44,
    z: rand() * 18,
    f: 0.18 + rand() * 0.97,
    a: rand() * 6.28,
  }));
  return (now: number) => {
    t.value = now;
    particles.forEach((p, i) => {
      const z = ((p.z + now * p.f) % 18) - 9;
      dummy.position.set(p.x + 0.08 * cos(p.a + now * 2), -1.065 + 0.018 * sin(now * 3 + p.a), z);
      const r = 0.046 + 0.026 * cos(now * 2 + p.a) * sin(now * 3 + p.a);
      dummy.scale.set(r * 0.43, 0.008, r * 1.875);
      dummy.rotation.y = 0.24 * sin(now + p.a);
      dummy.updateMatrix();
      foam.setMatrixAt(i, dummy.matrix);
    });
    foam.instanceMatrix.needsUpdate = true;
  };
}
export const bend = (z: number) => smoothstep(abs(z), 3.6, 13) * 4.53 * sin(0.289 * z + 0.63);
const swell = (z: number) =>
  smoothstep(abs(z), 1.7, 5.2) * (0.501 * sin(0.787 * z + 0.346) + 0.17 * cos(z * 2.62));
export function riverBank(w: World) {
  const {scene, k} = w,
    {box, random: r} = k;
  const lawn = group(scene),
    walls = group(lawn),
    plants = new Garden(k, lawn);
  const path = (x: number, z: number) => abs(z - clamp((abs(x) - 8) * 0.345, 0, 3.1) * sin(x * 0.52)) - 1.525;
  const height = (x: number, z: number) =>
    smoothstep(abs(z), 1.9, 6.9) * (0.11 + 0.275 * sin(x * 0.422) * cos(z * 0.832));
  for (const side of [-1, 1]) {
    const land = landscape(k, lawn, path, height, 26, 58, side * 15.88);
    const ends = land.geometry.attributes.position;
    for (let j = 0; j < ends.count; j++) {
      const x = ends.getX(j),
        z = ends.getZ(j),
        edge = 1 - smoothstep(abs(x), 2.8, 9.8);
      const washed = (1 - smoothstep(abs(x), 2.87, 3.91)) * smoothstep(abs(z), 1.75, 4.85);
      ends.setX(j, x + (swell(z) * side + bend(z)) * edge);
      ends.setY(j, ends.getY(j) - washed * (1.369 + 0.173 * sin(z * 2 + x)));
    }
    land.geometry.computeVertexNormals();
    for (let i = -28; i <= 28; i++) {
      const z = i * 1.033;
      const shift = smoothstep(abs(z), 1.1, 4.1) * (0.245 - 0.36 * sin(z * 1.146));
      if (abs(z) < 3.7)
        for (let j = 0; j < 3; j++) {
          box(
            walls,
            side * (3.263 - shift + swell(z)) + bend(z),
            -0.228 - j * 0.435,
            z,
            0.787,
            0.466,
            1.052,
            k.rock([0xc1bca1, 0xe8dcbe, 0xc8c3ad][(Math.abs(i) + j) % 3]),
            0.092,
            0.013 * r(),
            0.012 * r(),
            0,
            1,
          );
        }
      if (side < 0 && z > 2.23 && z < 5.55) continue;
      if (abs(z) > 1.58 && abs(z) < 20) {
        const rad = 0.143 + 0.643 * r() ** 1.29;
        const x = bend(z) + side * (2.89 + swell(z));
        plants.stone(x - side * (shift + 0.53 * r()), -1.034, z, rad, 0.61 + r() * 0.55);
        if (abs(z) > 3.68 && abs(z) < 16) {
          plants.stone(x + side * 0.32, -0.702, z, 0.412 + r() * 0.586, 0.8);
          plants.stone(x + side * (0.637 + r() * 0.321), -0.295, z + r() * 0.24, 0.29 + r() * 0.574, 0.91);
          plants.tuft(x + side * 0.713, -0.227, z, 0.755);
        }
        plants.tuft(x + (1.23 + r() * 0.15) * side, height(x + side * 1.23, z), z, 0.395 + r() * 0.576);
        if (r() > 0.53)
          plants.stone(x + side * 1.257, height(x + side * 1.28, z) - 0.033, z, 0.189 + r() * 0.598);
      }
    }
    for (let i = 0; i < 8; i++) {
      const z = -2.66 - r() * 4.8,
        x = side * (4.23 + r() * 9.34);
      if (abs(x - bend(z)) > 4.6) plants.bush(x, height(x, z), z, 0.41 + r() * 0.65);
    }
    for (let i = 0; i < 14; i++) {
      const z = -6 - r() * 11,
        x = side * (4.17 + r() * 13.251);
      if (abs(x - bend(z)) > 4.8) plants.pine(x, height(x, z) - 0.15, z, 2.42 + 3.84 * r(), i >= 6);
    }
    fence(k, walls, [3.407 * side, 0.013, -1.72], [8.18 * side, 0.013, -1.72]);
    fence(k, walls, [7.37 * side, 0, 1.88], [9.874 * side, 0, 1.88]);
    for (let i = 0; i < 5; i++)
      plants.bush(side * (7.79 + i * 0.93), -0.035, 2.445 + r() * 0.77, 0.403 + r() * 0.62);
  }
  plants.oak(-8.66, 0, -3.961, 6.891);
  plants.oak(9.49, 0, -5.22, 7.04);
  plants.pine(-6.72, 0, -4.14, 4.623);
  plants.pine(6.98, 0, -3.986, 3.73);
  plants.sow(
    path,
    height,
    (x, z) => abs(x - bend(z)) > 4.32 && !(x < -1.98 && x > -6.486 && z > 1.76 && z < 5.12),
    13,
    8,
  );
  treeLine(plants, (x, z) => abs(x - bend(z)) < 4.4);
  const end = flag(k, lawn, 6.015, -1.185);
  k.bake(walls);
  plants.finish();
  const flow = channel(k, lawn);
  w.update((time) => {
    if (!w.quiet) {
      flow(time);
      end.cloth.rotation.y = 0.14 * sin(time * 4.3);
    }
  });
  return lawn;
}
