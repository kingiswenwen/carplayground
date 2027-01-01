import {expect, it} from 'vitest';
import {Box3} from 'three';
import {surfaceCounts, surfacePoints, variants} from './catalog-geometry';

const lamps = ['LensRibs', 'Reflector', 'Bulb'];
const cabin = ['Cockpit', 'Seats', 'Upholstery'];
const toyota = '2021_Toyota_Fortuner_GV_and_Q_';
const cars: [string, string, string[]][] = [
  ['CAR208', 'glass', [...lamps, 'ClearLens', 'RedLens']],
  ['CAR214', 'Forester_window_glass', [...lamps, 'ClearLens', 'RedLens', 'Indicator', 'ReversingLamp']],
  ['CAR270', toyota + 'Windows', [...lamps, 'Handle']],
  ['CAR307', 'CarTown_Window', [...lamps, ...cabin, 'TailRibs', 'Indicator', 'Daylight']],
  ['CAR309', 'Windows1Mtl', lamps],
  ['CAR312', 'CarTown_Window', ['ClearLens', 'RedLens']],
  ['CAR313', 'glass', [...cabin, 'ReversingLamp', 'Indicator', 'TailRibs', 'RedLens']],
  ['CAR315', 'ttntraffic_darkglass', [...lamps, 'Grille']],
  ['CAR316', 'Vidros', [...lamps, ...cabin, 'BumperTrim', 'ReversingLamp', 'Indicator']],
  ['CAR318', 'glass', [...lamps, 'TailRibs', 'ReversingLamp']],
];

it.each(cars)('preserves the glazing and fine lamp geometry of %s', async (id, glass, parts) => {
  const names = parts.map(p => 'CarTown_' + p);
  if (id === 'CAR270') names.push(...['DRLs', 'HeadLightsGlass', 'TailightsGlass'].map(p => toyota + p));
  if (id === 'CAR214' || glass === 'CarTown_Window') names.push(glass);
  const counts = [];
  for await (const {doc, path} of variants(id)) {
    const panes = doc.getRoot().listMaterials().filter(m => m.getName() === glass);
    expect(panes, path).toHaveLength(1);
    expect(panes[0].getAlphaMode(), path).toBe('BLEND');
    expect(panes[0].getBaseColorFactor()[3], path).toBeLessThan(.72);
    const actual = surfaceCounts(doc, names);
    for (const name of names) expect(actual[name], path + ' ' + name).toBeGreaterThan(0);
    counts.push(actual);
  }
  expect(counts[1]).toEqual(counts[0]);
});

it('retains the Caprice roof crossbars without their payload', async () => {
  for await (const {doc, path} of variants('CAR309')) {
    const parts = surfaceCounts(doc, ['Boxes1Mtl', 'RoofRackB21Mtl', 'RoofRackB1Mtl']);
    expect(Object.keys(parts), path).toEqual(['RoofRackB1Mtl']);
    const rack = new Box3();
    for (const {point} of surfacePoints(doc, /^RoofRackB1Mtl$/)) rack.expandByPoint(point);
    expect(rack.min.x, path).toBeLessThan(-270);
    expect(rack.max.x, path).toBeGreaterThan(-90);
    expect(rack.min.z, path).toBeLessThan(-108);
    expect(rack.max.z, path).toBeGreaterThan(108);
    expect(rack.max.y - rack.min.y, path).toBeLessThan(20);
  }
});

it('keeps opaque Onix trim out of the side windows and both windscreens', async () => {
  for await (const {doc, path} of variants('CAR312')) {
    const panes = new Box3();
    let overlap = 0;
    for (const {point, name} of surfacePoints(doc, /^(onix_90_8\.0|CarTown_Window)$/)) {
      if (name === 'CarTown_Window') panes.expandByPoint(point);
      else if (point.y > 43 && Math.abs(point.z) < 174 &&
        (Math.abs(point.z) > 100 || point.x < -218 || point.x > 126)) overlap++;
    }
    expect(overlap, path).toBe(0);
    expect(panes.min.x, path).toBeLessThan(-375);
    expect(panes.max.x, path).toBeGreaterThan(272);
    expect(panes.min.z, path).toBeLessThan(-160);
    expect(panes.max.z, path).toBeGreaterThan(160);
  }
});

it('keeps all eight Onix panes connected and free of holes', async () => {
  for await (const {doc, path} of variants('CAR312')) {
    const window = doc.getRoot().listMeshes().flatMap(mesh => mesh.listPrimitives())
      .find(part => part.getMaterial()?.getName() === 'CarTown_Window')!;
    const triangles = window.getIndices()!.getArray()!;
    const neighbors = new Map<number, Set<number>>();
    const edges = new Map<string, number>();
    for (let i = 0; i < triangles.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        const a = triangles[i + j], b = triangles[i + (j + 1) % 3];
        if (!neighbors.has(a)) neighbors.set(a, new Set());
        neighbors.get(a)!.add(b);
        const edge = [Math.min(a, b), Math.max(a, b)].join('/');
        edges.set(edge, (edges.get(edge) ?? 0) + 1);
      }
    }
    expect(Math.max(...edges.values()), path).toBe(2);
    const seen = new Set<number>();
    let panes = 0;
    for (const start of neighbors.keys()) {
      if (seen.has(start)) continue;
      const pane = new Set([start]);
      for (const index of pane) {
        seen.add(index);
        for (const next of neighbors.get(index)!) pane.add(next);
      }
      expect(pane.size, path).toBeGreaterThan(100);
      panes++;
    }
    expect(panes, path).toBe(8);
    // Euler characteristic of a triangulated pane with one boundary is 1.
    expect(neighbors.size - edges.size + triangles.length / 3, path).toBe(panes);
  }
});
