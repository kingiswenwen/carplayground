import {expect, it} from 'vitest';
import {Box3} from 'three';
import {surfaceCounts, surfacePoints, variants} from './catalog-geometry';

const cabin = ['Cockpit', 'Seats', 'Upholstery'];
const lamps = ['LensRibs', 'Reflector', 'Bulb'];
const round = ['Bezel', 'Reflector', 'LampRing'];

const cars: [string, string, string[]][] = [
  ['CAR242', 'Windows1Mtl.002', ['Grille', 'ClearLens', 'RedLens']],
  ['CAR248', 'Material_2', [...lamps, 'Indicator', 'ClearLens']],
  ['CAR250', 'GLASS_shader', ['ClearLens', 'TailRibs']],
  ['CAR269', 'Window', [...lamps, 'ClearLens', 'RedLens']],
  ['CAR272', 'CarTown_Window', [...lamps, 'Window', 'TailRibs']],
  ['CAR278', 'CarTown_Window', [...cabin, 'Window', 'Handle']],
  ['CAR311', 'vidros', [...cabin, ...lamps, 'GrilleLiner', 'DoorGap', 'Handle', 'Indicator', 'ReversingLamp']],
  ['CAR314', 'BlackGlass', [...cabin, ...lamps, 'Indicator', 'TailRibs']],
  ['CAR317', 'Windows', [...cabin, ...lamps, 'DoorGap', 'Indicator', 'RedLens', 'ReversingLamp']],
  ['CAR319', 'glass', [...cabin, ...lamps, 'ClearLens']],
  ['CAR321', 'glass', [...cabin, ...round, 'Grille']],
  ['CAR328', 'Window', [...cabin, ...round, 'Antenna', 'Sill']],
  ['CAR330', 'CarTown_Window', [...lamps, 'Window', 'Indicator', 'RedLens', 'ClearLens', 'ReversingLamp']],
  ['CAR341', 'Window', [...lamps, 'ClearLens', 'Indicator', 'TailRibs']],
];

it.each(cars)('preserves the glazing and fittings of %s on the road', async (id, glass, parts) => {
  const names = parts.map(part => 'CarTown_' + part);
  const counts = [];
  for await (const {doc, path} of variants(id)) {
    const pane = doc.getRoot().listMaterials().find(m => m.getName() === glass)!;
    expect(pane.getAlphaMode(), path).toBe('BLEND');
    expect(pane.getBaseColorFactor()[3], path).toBeLessThan(.75);
    const actual = surfaceCounts(doc, names);
    for (const name of names) expect(actual[name], path + ' ' + name).toBeGreaterThan(0);
    counts.push(actual);
  }
  expect(counts[1]).toEqual(counts[0]);
});

it.each(cars)('locates lights, trim and seats within the body profile of %s', async (id) => {
  for await (const {doc, path} of variants(id)) {
    const boxes = new Map<string, Box3>();
    for (const {name, point} of surfacePoints(doc, /^CarTown_(Grille|Seats|Bulb|LampRing|TailRibs|Indicator|ReversingLamp|DoorGap|Sill)$/)) {
      if (!boxes.has(name)) boxes.set(name, new Box3());
      boxes.get(name)!.expandByPoint(point);
    }
    for (const [name, {min, max}] of boxes) {
      const label = path + ' ' + name;
      if (name === 'CarTown_Grille') {
        expect(min.x, label).toBeGreaterThan(380);
        expect(min.z, label).toBeLessThan(-55);
        expect(max.z, label).toBeGreaterThan(55);
      } else if (name === 'CarTown_Seats') {
        expect(min.x, label).toBeGreaterThan(-350);
        expect(max.x, label).toBeLessThan(120);
        expect(max.y, label).toBeLessThan(145);
        expect(Math.max(-min.z, max.z), label).toBeLessThan(160);
      } else {
        expect(min.z, label).toBeLessThan(-65);
        expect(max.z, label).toBeGreaterThan(65);
      }
      if (/Bulb|LampRing/.test(name)) expect(min.x, label).toBeGreaterThan(365);
      if (/TailRibs|Indicator|ReversingLamp/.test(name)) expect(max.x, label).toBeLessThan(-360);
    }
  }
});
