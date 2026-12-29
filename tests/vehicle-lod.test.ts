import {expect, it} from 'vitest';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import models from '../content/vehicle-models.json';

// Verify registered assets even when a later exhibition rotates them out.
const vehicleModel = (id: string) => models.find(model => model.id === id);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder': MeshoptDecoder});

async function surfaces(file: string, material: RegExp) {
  await MeshoptDecoder.ready;
  const doc = await io.read('public/' + file);
  // Count each instance, including meshes expanded by the LOD flatten step.
  const parts = doc.getRoot().listNodes().flatMap(node => node.getMesh()?.listPrimitives() ?? [])
    .filter(p => material.test(p.getMaterial()?.getName() ?? ''));
  expect(parts.length, file).toBeGreaterThan(0);
  return parts;
}

it('keeps the window panes, decals, wheel faces and panels that broke during road simplification', async () => {
  const protectedParts: [string, RegExp][] = [
    ['CAR03', /_carPaint\.003$/], ['CAR10', /^Material\.001$/], ['CAR14', /^Glass\.013$/],
    ['CAR24', /^Wheel02lr0011Mtl$/], ['CAR48', /^senna_glass$/], ['CAR100', /^EXT_hubcaps$/],
    ['CAR143', /^Carpaint$/], ['CAR181', /^CAR_Cerchione$/], ['CAR201', /^CarTown_Alloy$/],
    ['CAR205', /^M_glass$/], ['CAR213', /^Car_Paint$/], ['CAR228', /2022Paint_Material1$/],
    ['CAR256', /^SL63_paint$/], ['CAR340', /^tyre_sidewall$/],
    ['CAR09', /^Body_Color$/], ['CAR09', /^Black$/], ['CAR15', /^Paint1Mtl$/],
    ['CAR32', /^GLASS$/], ['CAR108', /^f06d_body$/], ['CAR118', /^Car_Body$/],
    ['CAR125', /^glossblack$/], ['CAR212', /^bodypaint$/], ['CAR237', /^black_glass$/],
    ['CAR43', /^material$/], ['CAR66', /^amdb11$/], ['CAR89', /^WindowGlass$/],
    ['CAR105', /^M4xNME_Paint$/],
    ['CAR105', /^M4xNME_(Paint2|Carbon1)\.002$/], ['CAR135', /^decals$/],
    ['CAR171', /^glass\.1$/], ['CAR209', /^Interieur_texture$/], ['CAR233', /^primary\.002$/],
    ['CAR239', /^windowglass$/], ['CAR240', /RODACINZA|BRIDGESTONE/],
    ['CAR247', /Vidros/], ['CAR255', /^sw221_paint$/],
  ];
  for (const [id, name] of protectedParts) {
    const model = vehicleModel(id)!;
    const count = async (file: string) => (await surfaces(file, name))
      .reduce((sum, part) => sum + part.getIndices()!.getCount(), 0);
    expect(await count(model.playFile!), id).toEqual(await count(model.file));
  }
}, 20000);

it('keeps graphite spokes distinct from dark rubber and the P1 brake discs in both views', async () => {
  const rims: [string, RegExp][] = [
    ['CAR14', /^glossy_black\.003$/], ['CAR143', /^material$/], ['CAR237', /^Scene_-_Root$/],
  ];
  for (const [id, name] of rims) {
    const car = vehicleModel(id)!;
    for (const file of [car.file, car.playFile!]) {
      const rim = (await surfaces(file, name))[0].getMaterial()!;
      const red = rim.getBaseColorFactor()[0];
      expect(red, file).toBeGreaterThan(.06);
      expect(red, file).toBeLessThan(.2);
      expect(rim.getMetallicFactor(), file).toBeGreaterThan(.55);
      expect(rim.getRoughnessFactor(), file).toBeGreaterThan(.2);
      expect(rim.getRoughnessFactor(), file).toBeLessThan(.4);
      if (id === 'CAR143') {
        const disc = (await surfaces(file, /^Brake_Disk$/))[0].getMaterial()!;
        expect(disc.getRoughnessFactor()).toBeGreaterThan(rim.getRoughnessFactor());
        expect(disc.getBaseColorFactor()[0]).toBeLessThan(red);
      }
    }
  }
});

it('retains a two-sided paint shell on the MC20 and Bronco without the duplicate back layer', async () => {
  for (const id of ['CAR23', 'CAR178']) {
    const model = vehicleModel(id)!;
    const paint = new RegExp('^' + model.paintMaterials[0] + '$');
    const road = await surfaces(model.playFile!, paint);
    expect(road.every(part => part.getMaterial()!.getDoubleSided())).toBe(true);
    const source = await surfaces(model.file, paint);
    const count = (parts: typeof road) => parts.reduce((n, p) => n + p.getIndices()!.getCount(), 0);
    // Most triangles have an inverse copy. Unpaired details must also survive.
    expect(count(road)).toBeGreaterThanOrEqual(count(source) / 2);
    expect(count(road)).toBeLessThan(count(source) * .6);
  }
});

it('does not multiply the Artura and Roma glazing opacity by near-zero vertex alpha', async () => {
  for (const id of ['CAR22', 'CAR141']) {
    const model = vehicleModel(id)!;
    for (const file of [model.file, model.playFile!]) {
      for (const part of await surfaces(file, /Window_Material$/)) {
        const color = part.getAttribute('COLOR_0');
        const alpha = color?.getType() === 'VEC4' ? color.getMinNormalized([])[3] : 1;
        const opacity = alpha * part.getMaterial()!.getBaseColorFactor()[3];
        expect(opacity).toBeGreaterThan(.3);
        expect(opacity).toBeLessThan(.9);
      }
    }
  }
});

it('keeps the SVJ windshield as one outward-facing pane with double-sided shading', async () => {
  const model = vehicleModel('CAR32')!;
  const doc = await io.read('public/' + model.file);
  const glass = doc.getRoot().listNodes().find(n => n.getName() === 'Object_21')!
    .getMesh()!.listPrimitives().find(p => p.getMaterial()?.getName() === 'GLASS')!;
  expect(glass.getMaterial()!.getDoubleSided()).toBe(true);
  const positions = glass.getAttribute('POSITION')!;
  const normals = glass.getAttribute('NORMAL')!;
  const indices = new Set(glass.getIndices()!.getArray()!);
  // The side windows in this same primitive lie outside the centre strip.
  const centre = [...indices].filter(i => Math.abs(positions.getElement(i, [])[0]) < .15);
  expect(centre.length).toBeGreaterThan(3);
  for (const i of centre) expect(normals.getElement(i, [])[1]).toBeGreaterThan(.85);
});

it('keeps the reflections below both A6 door handles free of large normal jumps', async () => {
  const parts = await surfaces(vehicleModel('CAR201')!.file, /^Metallic$/);
  for (const side of [-1, 1]) {
    const slopes: number[] = [];
    for (const part of parts) {
      const positions = part.getAttribute('POSITION')!;
      const normals = part.getAttribute('NORMAL')!;
      for (let i = 0; i < positions.getCount(); i++) {
        const [x, y, z] = positions.getElement(i, [0, 0, 0]);
        const [nx, , nz] = normals.getElement(i, [0, 0, 0]);
        // Sample only the broad door skin, leaving seams and handles out.
        if (Math.abs(x) < .39 && y < -.02 && y > -.13 && z * side > .365 && nz * side > .92)
          slopes.push(Math.abs(nx));
      }
    }
    expect(slopes.length).toBeGreaterThan(60);
    expect(slopes.filter(x => x > .05).length / slopes.length).toBeLessThan(.05);
  }
});
