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
    ['CAR09', /^Body_Color$/], ['CAR09', /^Black$/], ['CAR15', /^Paint1Mtl$/],
    ['CAR32', /^GLASS$/], ['CAR108', /^f06d_body$/], ['CAR118', /^Car_Body$/],
    ['CAR125', /^glossblack$/], ['CAR212', /^bodypaint$/], ['CAR237', /^black_glass$/],
    ['CAR43', /^material$/], ['CAR66', /^amdb11$/], ['CAR89', /^WindowGlass$/],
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
