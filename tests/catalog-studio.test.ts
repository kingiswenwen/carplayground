import {expect, it} from 'vitest';
import {Box3} from 'three';
import models from '../content/vehicle-models.json';
import {surfaceCounts, surfacePoints, variants} from './catalog-geometry';

const projector = ['Projector', 'LensRing'];
const details: [string, string[]][] = [
  ['CAR279', ['Fascia', 'LampPocket', 'Lens', 'LensRibs']],
  ['CAR280', ['Grille', 'Marker']],
  ['CAR281', [...projector, 'Vane']],
  ['CAR282', ['LampPocket', 'Daylight', 'Projector']],
  ['CAR283', [...projector, 'LampPocket', 'Marker']],
  ['CAR284', ['Grille', 'LampPocket', 'CornerLamp']],
  ['CAR285', ['Grille', 'Bezel']],
  ['CAR286', projector],
  ['CAR287', ['Bonnet', 'Spine', 'GrilleSpine', 'Surround', 'TailRibs']],
  ['CAR288', [...projector, 'TailRibs']],
  ['CAR289', [...projector, 'LampPocket']],
  ['CAR290', [...projector, 'Daylight']],
  ['CAR291', ['Arrow', 'Deflector']],
  ['CAR292', [...projector, 'RoofRail']],
  ['CAR293', ['DoorGap', 'LampPocket', 'Lens']],
  ['CAR294', [...projector, 'Guide', 'GuideRail']],
  ['CAR295', [...projector, 'HingeBolt', 'Grille']],
  ['CAR296', [...projector, 'BedCleat', 'LampPocket', 'Grille']],
  ['CAR297', [...projector, 'SpareRim', 'Grille']],
  ['CAR298', ['Grille', 'LensRibs', 'DoorGap']],
  ['CAR299', [...projector, 'TailRing', 'TailCore']],
  ['CAR300', [...projector, 'Bezel', 'BumperGuard']],
  ['CAR301', [...projector, 'HoodRib']],
  ['CAR302', [...projector, 'GrilleRim', 'Daylight']],
  ['CAR303', ['Grille', 'TailRibs']],
  ['CAR304', [...projector, 'GrilleRim', 'Guide']],
];

it.each(details)('retains the studio design and road details for %s', async (id, parts) => {
  const model = models.find(m => m.id === id)!;
  const names = parts.map(p => 'CarTown_' + p);
  const counts = [];
  for await (const {doc, path} of variants(id)) {
    const root = doc.getRoot();
    expect(root.getAsset().extras, path).toMatchObject({model: id, designSha256: model.source.designSha256});
    if (path.endsWith(model.file)) {
      const wheels = root.listNodes().filter(node => node.getName().startsWith('wheel_'));
      expect(wheels, path).toHaveLength(4);
      expect(new Set(wheels.map(node => node.getWorldTranslation().join(','))).size, path).toBe(4);
    }
    const materials = root.listMaterials().map(m => m.getName());
    expect(materials, path).toEqual(expect.arrayContaining(['Paint', 'Headlight', ...model.lampMaterials]));
    const triangles = surfaceCounts(doc, names);
    counts.push(triangles);
    const bounds = new Map(names.map(n => [n, new Box3()]));
    for (const {name, point} of surfacePoints(doc, /^CarTown_/)) bounds.get(name)?.expandByPoint(point);
    for (const [name, {min, max}] of bounds) {
      const label = path + ' ' + name;
      expect(triangles[name], label).toBeGreaterThan(0);
      if (!name.endsWith('Spine')) {
        expect(min.z, label).toBeLessThan(-40);
        expect(max.z, label).toBeGreaterThan(40);
      }
      if (/_(Lens|Projector|Daylight|CornerLamp)$/.test(name)) {
        expect(model.lampMaterials, label).toContain(name);
        expect(min.x, label).toBeGreaterThan(318);
      }
      if (/Tail|Arrow|SpareRim/.test(name)) expect(max.x, label).toBeLessThan(-404);
    }
  }
  expect(counts[0]).toEqual(counts[1]);
});
