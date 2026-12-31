import {expect, it} from 'vitest';
import {Box3} from 'three';
import {surfaceCounts, surfacePoints, variants} from './catalog-geometry';

const details: [string, string[]][] = [
  ['CAR113', ['Louvers', 'Reflector', 'LampBezel', 'Bulb', 'LensRibs']],
  ['CAR119', ['LampBezel', 'LampBowl', 'Bulb']],
  ['CAR152', ['ClearLens', 'RedLens', 'Grille', 'GrilleSupport']],
  ['CAR161', ['ClearLens', 'RedLens', 'Indicator', 'ReversingLamp', 'LensRibs']],
  ['CAR168', ['Cockpit', 'Seats', 'Upholstery', 'DoorGap']],
  ['CAR173', ['ClearLens', 'Reflector', 'Grille', 'Hubcap']],
  ['CAR182', ['RearGlass', 'WindowSeal', 'ClearLens', 'RedLens', 'Reflector', 'Projector']],
  ['CAR185', ['EngineVents', 'Indicator']],
  ['CAR221', ['Grille', 'ClearLens', 'DoorGap']],
  ['CAR238', ['Grille', 'FogLamp', 'FogRim', 'ClearLens', 'RedLens']],
];

it.each(details)('retains the small fittings of %s in both meshes', async (id, parts) => {
  const names = parts.map(p => 'CarTown_' + p);
  const counts = [];
  for await (const {doc, path} of variants(id)) {
    const actual = surfaceCounts(doc, names);
    for (const name of names) expect(actual[name], path + ' ' + name).toBeGreaterThan(0);
    counts.push(actual);
  }
  expect(counts[1]).toEqual(counts[0]);
});

it.each(details)('keeps the trim of %s on the measured panels', async (id) => {
  // X1 and E-Class were authored along opposite directions on X.
  const axis = id === 'CAR238' || id === 'CAR221' ? 'x' : 'z';
  const across = axis === 'x' ? 'z' : 'x';
  const forward = ['CAR221', 'CAR185'].includes(id) ? -1 : 1;
  for await (const {doc, path} of variants(id)) {
    const bounds = new Map<string, Box3>();
    for (const {name, point} of surfacePoints(doc, /^CarTown_/)) {
      if (!bounds.has(name)) bounds.set(name, new Box3());
      point[axis] *= forward;
      bounds.get(name)!.expandByPoint(point);
    }
    for (const [name, box] of bounds) {
      const label = path + ' ' + name;
      if (/ClearLens|Grille|LampBezel|LampBowl|Reflector|Bulb|FogLamp|FogRim|Projector/.test(name)) {
        expect(box.min[axis], label).toBeGreaterThan(350);
      }
      if (/RedLens|Indicator|ReversingLamp|RearGlass|EngineVents/.test(name)) {
        expect(box.max[axis], label).toBeLessThan(-350);
      }
      if (/DoorGap|FogLamp|LampBezel|Louvers|RedLens|Indicator|EngineVents/.test(name)) {
        expect(box.min[across], label).toBeLessThan(-95);
        expect(box.max[across], label).toBeGreaterThan(95);
      }
    }
    if (id === 'CAR161') {
      expect(bounds.get('CarTown_Indicator')!.min.y).toBeGreaterThan(bounds.get('CarTown_ReversingLamp')!.max.y);
    }
    if (id === 'CAR168') {
      const seats = bounds.get('CarTown_Seats')!;
      expect(seats.min.z).toBeLessThan(-250);
      expect(seats.max.z).toBeGreaterThan(45);
      expect(seats.max.y).toBeLessThan(130);
    }
  }
});

it('keeps the curved X5 rear pane under the spoiler with a clear view of the cabin', async () => {
  for await (const {doc, path} of variants('CAR182')) {
    const glass = doc.getRoot().listMaterials().find(m => m.getName() === 'CarTown_RearGlass')!;
    expect(glass.getAlphaMode(), path).toBe('BLEND');
    expect(glass.getBaseColorFactor()[3], path).toBeLessThan(.8);
    const box = new Box3();
    for (const {point} of surfacePoints(doc, /^CarTown_RearGlass$/)) box.expandByPoint(point);
    expect(box.min.x).toBeLessThan(-120);
    expect(box.max.x).toBeGreaterThan(120);
    expect(box.min.y).toBeLessThan(81);
    expect(box.max.y).toBeGreaterThan(138);
    expect(box.min.z).toBeLessThan(-460);
    expect(box.max.z).toBeGreaterThan(-400);
    let triangles = 0;
    for (const mesh of doc.getRoot().listMeshes()) for (const part of mesh.listPrimitives()) {
      expect(part.getMode(), path).toBe(4);
      triangles += part.getIndices()!.getCount() / 3;
    }
    expect(triangles, path).toBeLessThan(path.includes('/play/') ? 60000 : 150000);
  }
});

it('removes both isolated sill marks without dropping the 300 SL vent trim', async () => {
  for await (const {doc, path} of variants('CAR113')) {
    const dots = [...surfacePoints(doc, /^black$/)].filter(({point: p}) =>
      Math.abs(p.x) > 182 && p.y < -82 && p.z > 50 && p.z < 58);
    expect(dots, path).toHaveLength(0);
    const louvers = [...surfacePoints(doc, /^CarTown_Louvers$/)];
    expect(louvers.every(({point: p}) => Math.abs(p.x) > 170 && p.z > 120 && p.z < 210), path).toBe(true);
  }
});
