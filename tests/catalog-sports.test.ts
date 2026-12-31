import {expect, it} from 'vitest';
import {Box3, Vector3} from 'three';
import {surfaceCounts, surfacePoints, variants} from './catalog-geometry';

it.each([
  ['CAR11', /^tire$/, 79],
  ['CAR39', /^pneu\.005$/, 71],
] as const)('keeps both axles straight and all four tires grounded on %s', async (id, pattern, maxWidth) => {
  for await (const {doc, path} of variants(id)) {
    const tires = Array.from({length: 4}, () => new Box3());
    for (const {point} of surfacePoints(doc, pattern)) {
      tires[(point.x > 0 ? 1 : 0) + (point.z > 0 ? 2 : 0)].expandByPoint(point);
    }
    for (const tire of tires) {
      const size = tire.getSize(new Vector3());
      expect(size.y, path).toBeGreaterThan(130);
      expect(size.x, path).toBeLessThan(maxWidth);
      expect(Math.abs(size.y - size.z), path).toBeLessThan(1.5);
      expect(Math.abs(tire.min.y - tires[0].min.y), path).toBeLessThan(.8);
    }
    for (const j of [0, 2]) {
      const left = tires[j].getCenter(new Vector3()), right = tires[j+1].getCenter(new Vector3());
      expect(Math.abs(left.z - right.z), path).toBeLessThan(1);
      expect(Math.abs(left.x + right.x), path).toBeLessThan(1.2);
    }
  }
});

it.each([
  ['CAR06', 360, 82],
  ['CAR08', 370, 82],
  ['CAR29', 420, 89],
  ['CAR45', 390, 80],
  ['CAR194', 390, 78],
] as const)('leaves no elevated wing fragments above the trunk on %s', async (id, rear, limit) => {
  for await (const {doc, path} of variants(id)) {
    let high = -Infinity;
    for (const {point} of surfacePoints(doc, /.*/)) {
      if (point.z < -rear) high = Math.max(high, point.y);
    }
    expect(high, path).toBeGreaterThan(30);
    expect(high, path).toBeLessThan(limit);
  }
});

it.each([
  ['CAR06', ['CarTown_ClearLens', 'CarTown_RedLens']],
  ['CAR08', ['CarTown_ClearLens', 'CarTown_RedLens']],
  ['CAR11', ['CarTown_ClearLens', 'CarTown_RedLens']],
  ['CAR29', ['CarTown_ClearLens', 'pickup_glass']],
  ['CAR30', ['CarTown_ClearLens', 'Material.012', 'Material.017']],
  ['CAR31', ['GLASS', 'CarTown_Cockpit', 'CarTown_Seats', 'CarTown_Upholstery']],
  ['CAR39', ['CarTown_ClearLens', 'CarTown_Caliper', 'CarTown_Hub']],
  ['CAR45', ['Glass_rearlight.002', 'Headlights_lights.002']],
  ['CAR62', ['CarTown_RedLens', 'CarTown_Exhaust', 'CarTown_Grille', 'CarTown_Duct']],
  ['CAR194', ['CarTown_ClearLens', 'CarTown_Indicator', 'Car_backlight_glass_red']],
] as [string, string[]][])('retains the repaired small surfaces in the road version of %s', async (id, names) => {
  const results = [];
  for await (const {doc, path} of variants(id)) {
    const counts = surfaceCounts(doc, names);
    for (const name of names) expect(counts[name], path + ' ' + name).toBeGreaterThan(0);
    results.push(counts);
    for (const mat of doc.getRoot().listMaterials()) {
      const name = mat.getName();
      if (!names.includes(name) || !/Lens|Indicator|glass_red/.test(name)) continue;
      const [r, g, b, a] = mat.getBaseColorFactor();
      expect(mat.getAlphaMode(), path).toBe('BLEND');
      expect(a, path).toBeLessThan(1);
      if (/RedLens|glass_red/.test(name)) expect(r, path).toBeGreaterThan(5 * Math.max(g, b));
      if (/ClearLens/.test(name)) expect(b, path).toBeGreaterThan(r);
      if (/Indicator/.test(name)) expect(g, path).toBeGreaterThan(5 * b);
    }
  }
  expect(results[1]).toEqual(results[0]);
});
