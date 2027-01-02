import {expect, it} from 'vitest';
import {Box3} from 'three';
import {surfaceCounts, surfacePoints, variants} from './catalog-geometry';

const lamps = ['Bezel', 'Bulb', 'Fluting'];
const saloon = [...lamps, 'Radiator', 'Surround', 'DoorGap', 'Hinge', 'HingePin'];

const details: [string, string[]][] = [
  ['CAR308', [...lamps, 'Grille', 'DoorGap']],
  ['CAR322', saloon],
  ['CAR334', ['Window', 'StopLamp', 'TailRibs', 'Indicator']],
  ['CAR347', saloon],
];

it.each(details)('keeps the coachwork aligned on both versions of %s', async (id, parts) => {
  const names = parts.map(p => 'CarTown_' + p);
  const counts = [];
  for await (const {doc, path} of variants(id)) {
    const triangles = surfaceCounts(doc, names);
    counts.push(triangles);
    const bounds = new Map(names.map(n => [n, new Box3()]));
    const pins = new Set<string>();
    const bulbs = new Set<number>();
    for (const {name, point} of surfacePoints(doc, /^CarTown_/)) {
      bounds.get(name)?.expandByPoint(point);
      if (name === 'CarTown_HingePin') {
        pins.add([point.z > 0, point.x > 0, point.y > 0].join('/'));
      }
      if (name === 'CarTown_Bulb') bulbs.add(Math.sign(point.z) * (Math.abs(point.z) < 121 ? 1 : 2));
    }
    for (const [name, {min, max}] of bounds) {
      const label = path + ' ' + name;
      expect(triangles[name], label).toBeGreaterThan(0);
      expect(min.z, label).toBeLessThan(-40);
      expect(max.z, label).toBeGreaterThan(40);
      if (/Window/.test(name)) {
        expect(min.y, label).toBeGreaterThan(0);
        expect(max.x, label).toBeLessThan(180);
        expect(min.x, label).toBeGreaterThan(-310);
      } else if (/StopLamp|TailRibs/.test(name)) {
        expect(max.x, label).toBeLessThan(-440);
      } else if (/DoorGap|Hinge/.test(name)) {
        expect(max.x, label).toBeLessThan(205);
        expect(min.x, label).toBeGreaterThan(-260);
      } else {
        expect(min.x, label).toBeGreaterThan(375);
      }
    }
    if (parts.includes('HingePin')) expect(pins.size, path).toBe(8);
    if (parts.includes('Bulb')) expect(bulbs.size, path).toBe(id === 'CAR308' ? 4 : 2);
  }
  expect(counts[0]).toEqual(counts[1]);
});
