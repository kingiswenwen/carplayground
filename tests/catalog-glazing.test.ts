import {expect, it} from 'vitest';
import {Box3, Vector3} from 'three';
import models from '../content/vehicle-models.json';
import {surfaceCounts, surfacePoints, variants} from './catalog-geometry';

const optics = ['LensRibs', 'Reflector', 'Bulb'];
const details: [string, string[]][] = [
  ['CAR210', [...optics, 'ClearLens', 'RedLens']],
  ['CAR215', ['DoorGap', 'Hinge', 'HingePin', 'Bezel']],
  ['CAR220', [...optics, 'DoorGap']],
  ['CAR230', ['Intake', 'IntakeRim']],
  ['CAR241', ['Window', 'SideGlass', 'Pillar', 'Bezel']],
  ['CAR246', [...optics, 'DoorGap', 'Grille']],
  ['CAR251', [...optics, 'Window', 'ClearLens']],
  ['CAR253', optics],
  ['CAR324', [...optics, 'Cockpit', 'Seats', 'Upholstery', 'FogRim']],
];

it.each(details)('aligns glazing and fittings with the display orientation of %s', async (id, parts) => {
  const angle = models.find(m => m.id === id)!.rotationY;
  const up = new Vector3(0, 1, 0);
  const counts = [];
  const names = parts.map(p => 'CarTown_' + p);
  for await (const {doc, path} of variants(id)) {
    const triangles = surfaceCounts(doc, names);
    counts.push(triangles);
    const bounds = new Map(names.map(n => [n, new Box3()]));
    for (const {name, point} of surfacePoints(doc, /^CarTown_/)) {
      bounds.get(name)?.expandByPoint(point.applyAxisAngle(up, angle));
    }
    for (const [name, {min, max}] of bounds) {
      const label = path + ' ' + name;
      expect(triangles[name], label).toBeGreaterThan(0);
      expect(min.z, label).toBeLessThan(-45);
      expect(max.z, label).toBeGreaterThan(45);
      if (/Window|SideGlass|Pillar/.test(name)) {
        expect(min.y, label).toBeGreaterThan(0);
        expect(max.x, label).toBeLessThan(275);
      } else if (/Cockpit|Seats|Upholstery/.test(name)) {
        expect(max.x, label).toBeLessThan(275);
        expect(max.y, label).toBeLessThan(165);
      } else if (/RedLens/.test(name)) {
        expect(max.x, label).toBeLessThan(-335);
      } else if (/DoorGap|Hinge/.test(name)) {
        expect(min.z, label).toBeLessThan(-155);
        expect(max.z, label).toBeGreaterThan(155);
      } else {
        expect(min.x, label).toBeGreaterThan(310);
        expect(max.x, label).toBeLessThan(501);
      }
    }
  }
  expect(counts[1]).toEqual(counts[0]);
});
