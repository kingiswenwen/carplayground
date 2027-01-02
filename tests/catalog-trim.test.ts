import {expect, it} from 'vitest';
import {Box3} from 'three';
import {surfaceCounts, surfacePoints, variants} from './catalog-geometry';

const optics = ['LensRibs', 'Bulb', 'Reflector'];
const rear = ['TailRibs', 'Indicator', 'ReversingLamp'];
const interior = ['Seats', 'Cockpit', 'Upholstery'];

const details: [string, string[]][] = [
  ['CAR323', [...optics, ...interior, 'ClearLens', 'RedLens', 'Indicator', 'Handle', 'HandlePocket']],
  ['CAR325', rear],
  ['CAR326', [...optics, 'ClearLens', 'ReflectorStrip']],
  ['CAR327', [...optics, 'DoorGap', 'RedLens', 'Indicator', 'ReversingLamp']],
  ['CAR332', ['Intake', 'IntakeRim', 'ClearLens']],
  ['CAR335', [...optics, ...rear, 'DoorGap', 'ClearLens', 'RedLens', 'Grille', 'Intake']],
  ['CAR336', [...optics, ...rear, 'BumperMount']],
  ['CAR338', [...optics, 'ClearLens']],
  ['CAR346', rear],
  ['CAR348', [...optics, ...rear, 'ClearLens', 'Fins']],
  ['CAR349', [...optics, ...interior, ...rear, 'DoorGap', 'Handle', 'Grille', 'GrilleRim', 'Fins', 'ClearLens']],
];

it.each(details)('retains the lights and trim on both sides of %s', async (id, parts) => {
  const names = parts.map(part => 'CarTown_' + part);
  const counts = [];
  for await (const {doc, path} of variants(id)) {
    const actual = surfaceCounts(doc, names);
    for (const name of names) expect(actual[name], path + ' ' + name).toBeGreaterThan(0);
    counts.push(actual);
    const bounds = new Map<string, Box3>();
    const trim = new RegExp('^CarTown_(' + parts.join('|') + ')$');
    for (const {name, point} of surfacePoints(doc, trim)) {
      if (!bounds.has(name)) bounds.set(name, new Box3());
      bounds.get(name)!.expandByPoint(point);
    }
    for (const [name, {min, max}] of bounds) {
      const label = path + ' ' + name;
      if (/Handle|DoorGap/.test(name)) {
        if (id === 'CAR323') {
          expect(max.x, label).toBeLessThan(-250);
        }
        expect(min.z, label).toBeLessThan(-140);
        expect(max.z, label).toBeGreaterThan(140);
      } else if (/BumperMount|TailRibs|RedLens|ReversingLamp|Indicator|ReflectorStrip/.test(name)) {
        expect(max.x, label).toBeLessThan(-337);
      } else if (/Seats|Upholstery|Cockpit/.test(name)) {
        expect(min.x, label).toBeGreaterThan(-450);
        expect(max.x, label).toBeLessThan(260);
        expect(max.y, label).toBeLessThan(150);
      } else {
        expect(min.x, label).toBeGreaterThan(307);
      }
      if (/Bulb|Indicator|TailRibs|ReversingLamp|Intake|ReflectorStrip/.test(name)) {
        expect(min.z, label).toBeLessThan(-40);
        expect(max.z, label).toBeGreaterThan(40);
      }
    }
  }
  expect(counts[1]).toEqual(counts[0]);
});
