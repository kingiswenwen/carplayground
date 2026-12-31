import {expect, it} from 'vitest';
import {Box3, Vector3} from 'three';
import {surfaceCounts, surfacePoints, variants} from './catalog-geometry';

const parts = [
  ['CAR225', ['SlidingDoor', 'DoorGap', 'Hinge', 'HingePin', 'ClearLens', 'RedLens']],
  ['CAR231', ['DoorGap', 'Hinge', 'HingePin', 'ClearLens']],
  ['CAR245', ['Grille', 'Tailgate', 'ClearLens']],
  ['CAR257', ['DoorGap', 'Hinge', 'HingePin', 'SlidingDoor']],
  ['CAR264', ['ClearLens', 'RedLens', 'Grille', 'Reflector']],
  ['CAR277', ['ClearLens', 'Grille', 'Tailgate']],
  ['CAR310', ['Hatch', 'SlidingDoor', 'Seal', 'ClearLens']],
  ['CAR329', ['HeadlightRim', 'Reflector', 'HeadlightSocket', 'Projector']],
  ['CAR331', ['DoorGap', 'Seal', 'Cap', 'Rim']],
  ['CAR337', ['ClearLens', 'LensRibs', 'ReversingLamp', 'Indicator']],
] as [string, string[]][];

it.each(parts)('keeps %s trim on the correct ends of the vehicle', async (id, suffixes) => {
  const names = suffixes.map(name => 'CarTown_' + name);
  const meshes = [];
  for await (const {doc, path} of variants(id)) {
    const counts = surfaceCounts(doc, names);
    for (const name of names) expect(counts[name], path + ' ' + name).toBeGreaterThan(0);
    meshes.push(counts);
    const trim = new Map<string, Box3>();
    for (const {name, point} of surfacePoints(doc, /^CarTown_(ClearLens|RedLens|Hatch|DoorGap|Tailgate|HingePin|HeadlightRim|Projector|Indicator|Grille|ReversingLamp)$/)) {
      if (!trim.has(name)) trim.set(name, new Box3());
      trim.get(name)!.expandByPoint(point);
    }
    for (const [name, box] of trim) {
      const label = path + ' ' + name;
      if (id === 'CAR331' && name === 'CarTown_DoorGap') {
        expect(box.min.x, label).toBeLessThan(-170);
        expect(box.max.x, label).toBeGreaterThan(200);
      } else if (/ClearLens|HeadlightRim|Projector|Grille/.test(name)) {
        expect(box.min.x, label).toBeGreaterThan(340);
      } else {
        expect(box.max.x, label).toBeLessThan(-330);
      }
      if (/Hatch|DoorGap|Tailgate|HingePin/.test(name)) {
        expect(box.min.z, label).toBeLessThan(-100);
        expect(box.max.z, label).toBeGreaterThan(100);
      }
    }
    if (id === 'CAR337') {
      expect(trim.get('CarTown_Indicator')!.min.y).toBeGreaterThan(trim.get('CarTown_ReversingLamp')!.max.y);
    }
  }
  expect(meshes[0]).toEqual(meshes[1]);
});

it.each(parts)('retains all four brakes on %s without the old outer rim shell', async id => {
  for await (const {doc, path} of variants(id)) {
    const wheels = Array.from({length: 4}, () => ({steel: new Box3(), tire: new Box3()}));
    for (const {name, point} of surfacePoints(doc, /^CarTown_(Steel|Rubber)$/)) {
      const wheel = wheels[(point.x > 0 ? 1 : 0) + (point.z > 0 ? 2 : 0)];
      (name === 'CarTown_Steel' ? wheel.steel : wheel.tire).expandByPoint(point);
    }
    for (const {steel, tire} of wheels) {
      const brake = steel.getSize(new Vector3());
      const size = tire.getSize(new Vector3());
      expect(brake.y / size.y, path).toBeGreaterThan(.3);
      expect(brake.y / size.y, path).toBeLessThan(.56);
      expect(steel.max.z, path).toBeLessThan(tire.max.z);
      expect(steel.min.z, path).toBeGreaterThan(tire.min.z);
    }
  }
});

it('routes the Damas hatch seam around the rear glass', async () => {
  for await (const {doc, path} of variants('CAR310')) {
    const hatch = new Box3(), glass = new Box3();
    for (const {name, point} of surfacePoints(doc, /^(CarTown_Hatch|material_5)$/)) {
      if (name === 'CarTown_Hatch') hatch.expandByPoint(point);
      else if (point.x < -420 && Math.abs(point.z) < 130) glass.expandByPoint(point);
    }
    expect(glass.isEmpty(), path).toBe(false);
    expect(hatch.max.y - glass.max.y, path).toBeGreaterThan(6);
    expect(hatch.min.y, path).toBeLessThan(-100);
  }
});

it('keeps the Ram dual tires under the rear flares and at the same ride height', async () => {
  for await (const {doc, path} of variants('CAR245')) {
    const outer = new Box3(), inner = new Box3();
    for (const {name, point} of surfacePoints(doc, /^CarTown_(TwinTire|Rubber)$/)) {
      if (name.endsWith('TwinTire')) {
        expect(point.x, path).toBeLessThan(-220);
        if (point.z > 0) inner.expandByPoint(point);
      } else if (point.x < 0 && point.z > 0) outer.expandByPoint(point);
    }
    expect(outer.max.z, path).toBeGreaterThan(188);
    expect(outer.max.z, path).toBeLessThan(199);
    expect(outer.min.z - inner.max.z, path).toBeGreaterThan(1);
    expect(Math.abs(inner.min.y - outer.min.y), path).toBeLessThan(1);
  }
});
