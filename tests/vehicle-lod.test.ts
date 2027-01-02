import {fittedWheels} from './fitted-wheels';
import {expect, it} from 'vitest';
import {getBounds, NodeIO} from '@gltf-transform/core';
import {Box3, Matrix4, Vector3} from 'three';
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
    ['CAR07', /_mm_ext1$/], ['CAR07', /_mm_wheel1$/], ['CAR21', /2020Paint_Material$/],
    ['CAR163', /1500011Mtl$/], ['CAR163', /1500201Mtl$/],
    ['CAR03', /_carPaint\.003$/], ['CAR10', /^Material\.001$/], ['CAR14', /^Glass\.013$/],
    ['CAR24', /^Wheel02lr0011Mtl$/], ['CAR24', /^Wheel02lr0091Mtl$/],
    ['CAR212', /^G-class_glass_tint$/], ['CAR48', /^senna_glass$/], ['CAR100', /^EXT_hubcaps$/],
    ['CAR143', /^Carpaint$/], ['CAR181', /^CAR_Cerchione$/], ['CAR201', /^CarTown_Alloy$/],
    ['CAR205', /^M_glass$/], ['CAR213', /^Car_Paint$/], ['CAR228', /2022Paint_Material1$/],
    ['CAR256', /^SL63_paint$/], ['CAR340', /^tyre_sidewall$/],
    ['CAR09', /^Body_Color$/], ['CAR09', /^Black$/], ['CAR15', /^Paint1Mtl$/],
    ['CAR32', /^GLASS$/], ['CAR108', /^f06d_body$/], ['CAR118', /^Car_Body$/],
    ['CAR125', /^glossblack$/], ['CAR212', /^bodypaint$/], ['CAR237', /^black_glass$/],
    ['CAR43', /^material$/], ['CAR66', /^amdb11$/], ['CAR89', /^WindowGlass$/],
    ['CAR105', /^M4xNME_Paint$/],
    ['CAR105', /^M4xNME_(Paint2|Carbon1)\.002$/], ['CAR135', /^decals$/],
    ['CAR171', /^glass\.1$/], ['CAR209', /^Interieur_texture$/], ['CAR233', /^primary\.002$/],
    ['CAR239', /^windowglass$/], ['CAR240', /RODACINZA|BRIDGESTONE/],
    ['CAR144', /^CarTown_Window$/], ['CAR158', /^car_glass$/],
    ['CAR203', /^CarTown_Window$/], ['CAR234', /^Glass\.001$/],
    ['CAR236', /^Carpaint_Pearl_Orange$/], ['CAR254', /^body$/],
    ['CAR261', /^CarTown_Window$/], ['CAR261', /^CarTown_FogLamp$/], ['CAR274', /^Carroserie$/],
    ['CAR111', /^CarTown_RedLens$/], ['CAR169', /^s210_lights_glass$/],
    ['CAR174', /^CarTown_(Clear|Red)Lens$/], ['CAR202', /^CarTown_(Clear|Red)Lens$/],
    ['CAR224', /^CarTown_ClearLens$/], ['CAR244', /^(Rleft1Mtl|CarTown_TailBand)$/],
    ['CAR265', /^(glass_darkB\.001|CarTown_WheelWell)$/], ['CAR266', /^vpc_v1_006_09$/],
    ['CAR05', /^CarTown_(Rotor|Hub|Caliper)$/], ['CAR56', /^CarTown_(RearPanel|RedLens)$/],
    ['CAR177', /^CarTown_Grille$/], ['CAR192', /^(Piano|BlackGlass|Headlight)$/],
    ['CAR218', /^CarTown_Window$/], ['CAR223', /^CarTown_ClearLens$/],
    ['CAR232', /^RED_GLASS$/], ['CAR235', /^CarTown_ClearLens$/],
    ['CAR147', /^CarTown_(Rotor|ClearLens|RedLens)$/], ['CAR206', /^winshield$/],
    ['CAR273', /^(0137_Black|CarTown_Window)$/], ['CAR275', /^CarTown_Window$/],
    ['CAR320', /^darkgray$/], ['CAR339', /^CarTown_(Window|ClearLens)$/],
    ['CAR342', /^(material_11|stTon|CarTown_ClearLens)$/], ['CAR343', /^object_11$/],
    ['CAR344', /_(Windows|HeadLightsGlass|BrakeLightsGlass)$/], ['CAR345', /^CarTown_(Window|RedLens|ClearLens)$/],
    ['CAR120', /^CarTown_Reflector$/], ['CAR149', /^CarTown_(ClearLens|RedLens)$/],
    ['CAR222', /^CarTown_Grille$/], ['CAR222', /^CarTown_(ClearLens|RedLens)$/],
    ['CAR267', /^CarTown_Window$/], ['CAR333', /^CarTown_Grille$/],
    ['CAR247', /Vidros/], ['CAR255', /^sw221_paint$/],
  ];
  for (const [id, name] of protectedParts) {
    const model = vehicleModel(id)!;
    const count = async (file: string) => (await surfaces(file, name))
      .reduce((sum, part) => sum + part.getIndices()!.getCount(), 0);
    expect(await count(model.playFile!), id).toEqual(await count(model.file));
  }
}, 20000);

it.each([...fittedWheels])('keeps the fitted wheel faces on %s intact in the driving mesh', async id => {
  const model = vehicleModel(id)!;
  const faces = async (file: string) => {
    const parts = await surfaces(file, /^CarTown_(Spokes|Rim|Cap)$/);
    const counts: Record<string, number> = {};
    for (const part of parts) {
      const name = part.getMaterial()!.getName();
      counts[name] = (counts[name] ?? 0) + part.getIndices()!.getCount();
    }
    expect(Object.keys(counts).sort(), id).toEqual(['CarTown_Cap', 'CarTown_Rim', 'CarTown_Spokes']);
    return counts;
  };
  expect(await faces(model.playFile!), id).toEqual(await faces(model.file));
});

// Four wheels, two bevel edges on each blade, one vertex per profile row.
it.each([
  ['CAR30', 5, 4], ['CAR149', 5, 4], ['CAR160', 10, 3], ['CAR245', 8, 4],
  ['CAR250', 4, 4], ['CAR269', 5, 4], ['CAR278', 10, 4],
  ['CAR323', 5, 4], ['CAR326', 8, 4], ['CAR332', 10, 4], ['CAR346', 5, 4],
  ['CAR208', 10, 4], ['CAR270', 6, 4], ['CAR307', 10, 4], ['CAR312', 5, 4], ['CAR318', 10, 4],
  ['CAR264', 10, 4], ['CAR267', 5, 4], ['CAR306', 20, 3], ['CAR329', 5, 4],
] as const)('joins both edges of each machined face on %s after quantization', async (id, blades, rows) => {
  const model = vehicleModel(id)!;
  for (const file of [model.file, model.playFile!]) {
    const parts = await surfaces(file, /^CarTown_(Spokes|Rim)$/);
    const seams = new Set<string>();
    const faces = new Set<string>();
    for (const part of parts) {
      const points = part.getMaterial()!.getName() === 'CarTown_Rim' ? faces : seams;
      const pos = part.getAttribute('POSITION')!;
      for (const i of new Set(part.getIndices()!.getArray()!)) {
        points.add(pos.getElement(i, [0, 0, 0]).join(','));
      }
    }
    expect([...faces].filter(point => seams.has(point)), file).toHaveLength(4 * 2 * blades * rows);
  }
});

it('keeps graphite spokes distinct from dark rubber and the P1 brake discs in both views', async () => {
  const rims: [string, RegExp][] = [
    ['CAR48', /^CarTown_Graphite$/], ['CAR178', /^CarTown_Graphite$/],
    ['CAR01', /^material$/], ['CAR09', /^CarTown_Graphite$/], ['CAR205', /^CarTown_Graphite$/], ['CAR212', /^CarTown_Graphite$/],
    ['CAR14', /^glossy_black\.003$/], ['CAR143', /^material$/], ['CAR237', /^Scene_-_Root$/],
  ];
  for (const [id, name] of rims) {
    const car = vehicleModel(id)!;
    for (const file of [car.file, car.playFile!]) {
      const rim = (await surfaces(file, name))[0].getMaterial()!;
      const red = rim.getBaseColorFactor()[0];
      expect(red, file).toBeGreaterThan(.06);
      expect(red, file).toBeLessThan(.2);
      expect(rim.getMetallicFactor(), file).toBeGreaterThan(.55);
      expect(rim.getRoughnessFactor(), file).toBeGreaterThan(.2);
      expect(rim.getRoughnessFactor(), file).toBeLessThan(.4);
      if (id === 'CAR143') {
        const disc = (await surfaces(file, /^Brake_Disk$/))[0].getMaterial()!;
        expect(disc.getRoughnessFactor()).toBeGreaterThan(rim.getRoughnessFactor());
        expect(disc.getBaseColorFactor()[0]).toBeLessThan(red);
      }
    }
  }
});

it('restricts Bronco alloy to the four road wheels and the tailgate spare', async () => {
  await MeshoptDecoder.ready;
  const car = vehicleModel('CAR178')!;
  for (const file of [car.file, car.playFile!]) {
    const root = (await io.read('public/' + file)).getRoot();
    const {min, max} = getBounds(root.listScenes()[0]);
    const center = new Vector3(...min).lerp(new Vector3(...max), .5);
    const faces = new Set<string>();
    for (const node of root.listNodes()) {
      const world = new Matrix4().fromArray(node.getWorldMatrix());
      for (const part of node.getMesh()?.listPrimitives() ?? []) {
        if (part.getMaterial()?.getName() !== 'CarTown_Graphite') continue;
        const pos = part.getAttribute('POSITION')!;
        for (const i of new Set(part.getIndices()!.getArray()!)) {
          const point = new Vector3().fromArray(pos.getElement(i, [0, 0, 0]));
          const {x, y, z} = point.applyMatrix4(world).sub(center).divideScalar(max[2] - min[2]);
          if (z < -.46) {
            if (Math.hypot(x, y - .033) > .052) throw Error('Metal on spare tire');
            faces.add('spare');
          } else {
            const front = z > 0;
            const radius = Math.hypot(z - (front ? .34 : -.281), y + (front ? .11 : .104));
            if (Math.abs(x) < .17 || radius > .052) throw Error('Metal outside wheel face');
            faces.add((front ? 'front' : 'rear') + (x < 0 ? 'L' : 'R'));
          }
        }
      }
    }
    expect(faces, file).toEqual(new Set(['frontL', 'frontR', 'rearL', 'rearR', 'spare']));
  }
});

it('renders the Jesko hood, badge and trim once and retains the bonnet camera body details', async () => {
  await MeshoptDecoder.ready;
  const doc = await io.read('public/' + vehicleModel('CAR07')!.file);
  const nodes = doc.getRoot().listNodes().filter(n => n.getMesh());
  const hood = nodes.filter(n => n.getName().startsWith('jesko:LOD_A_HOOD_'));
  expect(hood).toHaveLength(3);
  for (const panel of hood) {
    expect(nodes.filter(n => n.getMesh() === panel.getMesh())).toHaveLength(1);
  }
  expect(nodes.some(n => n.getName().includes('BONNETCAM_BODY_mm_misc'))).toBe(true);
});

it('keeps Cayman lamp covers separate from the cabin glass in both models', async () => {
  const car = vehicleModel('CAR21')!;
  await MeshoptDecoder.ready;
  for (const file of [car.file, car.playFile!]) {
    const doc = await io.read('public/' + file);
    const parts = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives());
    const glass = (name: string, triangles: number) => {
      const panes = parts.filter(p => p.getMaterial()?.getName() === name);
      expect(panes.reduce((sum, p) => sum + p.getIndices()!.getCount(), 0), file).toBe(3 * triangles);
      const material = panes[0].getMaterial()!;
      expect(material.getAlphaMode()).toBe('BLEND');
      return material.getBaseColorFactor();
    };
    const front = glass('CarTown_ClearLens', 244);
    const rear = glass('CarTown_RedLens', 99);
    const cabin = glass('Porsche_718CaymanGT4_2020Window_Material', 509);
    expect(front[3]).toBeLessThan(cabin[3]);
    expect(rear[0]).toBeGreaterThan(4 * rear[2]);
    expect(cabin[2]).toBeGreaterThan(cabin[0]);
    const backing = doc.getRoot().listMaterials().find(m => m.getName().endsWith('2020LightA_Material'));
    expect(backing?.getAlphaMode()).toBe('OPAQUE');
  }
});

it('uses the same translucent glass on both rear doors of the G-Class', async () => {
  await MeshoptDecoder.ready;
  const doc = await io.read('public/' + vehicleModel('CAR212')!.file);
  const panes = doc.getRoot().listMeshes().filter(mesh => /doorglass_R[LR]_tint/.test(mesh.getName()));
  expect(panes).toHaveLength(2);
  for (const pane of panes) {
    const glass = pane.listPrimitives()[0].getMaterial()!;
    expect(glass.getName()).toBe('G-class_glass_tint');
    expect(glass.getAlphaMode()).toBe('BLEND');
    expect(glass.getMetallicFactor()).toBeLessThan(.3);
  }
});

it('keeps the Emira front badge and bezel together outside the brake disc', async () => {
  const car = vehicleModel('CAR24')!;
  for (const file of [car.file, car.playFile!]) {
    const wheel = (await surfaces(file, /^Wheel02lr0091Mtl$/))[0];
    const pos = wheel.getAttribute('POSITION')!;
    const uv = wheel.getAttribute('TEXCOORD_0')!;
    const badge: number[] = [], bezel: number[] = [];
    for (const i of new Set(wheel.getIndices()!.getArray()!)) {
      const [x, y, z] = pos.getElement(i, [0, 0, 0]);
      if (x <= 0 || Math.hypot(y - .78973, z) >= .02) continue;
      const [u, v] = uv.getElement(i, [0, 0]);
      if (u < .34 && v > 1.03 && v < 1.24) badge.push(x);
      if (u > .91 && u < .96 && v > 1.4 && v < 1.46) bezel.push(x);
    }
    expect(badge.length, file).toBeGreaterThanOrEqual(3);
    expect(bezel.length, file).toBeGreaterThanOrEqual(3);
    expect(Math.min(...badge, ...bezel), file).toBeGreaterThan(.535);
    expect(Math.max(...badge, ...bezel), file).toBeLessThan(.54);
  }
});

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

it('keeps tinted cabin windows separate from the 570S, RS Q8 and 206 lamp covers', async () => {
  await MeshoptDecoder.ready;
  for (const [id, lens] of [
    ['CAR144', 'glass'], ['CAR203', 'Translucent'], ['CAR261', 'Matte__82000000__env_5_spec_trans'],
  ]) {
    const model = vehicleModel(id)!;
    for (const file of [model.file, model.playFile!]) {
      const doc = await io.read('public/' + file);
      const root = doc.getRoot();
      const {min, max} = getBounds(root.listScenes()[0]);
      const middle = (min[2] + max[2]) / 2;
      const length = max[2] - min[2];
      const seen = new Set<string>();
      for (const node of root.listNodes()) {
        const world = new Matrix4().fromArray(node.getWorldMatrix());
        for (const part of node.getMesh()?.listPrimitives() ?? []) {
          const material = part.getMaterial()!;
          const name = material.getName();
          if (name !== 'CarTown_Window' && name !== lens) continue;
          seen.add(name);
          if (name === 'CarTown_Window') {
            expect(material.getAlphaMode()).toBe('BLEND');
            expect(material.getBaseColorFactor()[3]).toBeGreaterThan(.35);
            expect(material.getBaseColorFactor()[3]).toBeLessThan(.8);
          }
          const positions = part.getAttribute('POSITION')!;
          // Split primitives may still share a position buffer. Check referenced vertices only.
          const endDistances = Array.from(new Set(part.getIndices()!.getArray()!), i => {
            const point = new Vector3().fromArray(positions.getElement(i, [0, 0, 0])).applyMatrix4(world);
            return Math.abs(point.z - middle) / length;
          });
          if (name === lens) expect(Math.min(...endDistances), file).toBeGreaterThan(.35);
          else expect(Math.min(...endDistances), file).toBeLessThan(.35);
        }
      }
      expect(seen, file).toEqual(new Set(['CarTown_Window', lens]));
    }
  }
});

it('confines glazing, grille bars and reflectors to their intended panels', async () => {
  await MeshoptDecoder.ready;
  for (const [id, name, axis, limit] of [
    ['CAR120', 'CarTown_Reflector', 'x', .44],
    ['CAR147', 'CarTown_ClearLens', 'z', .43],
    ['CAR149', 'CarTown_ClearLens', 'x', .38],
    ['CAR222', 'CarTown_Grille', 'x', .44],
    ['CAR222', 'CarTown_ClearLens', 'x', .36],
    ['CAR206', 'CarTown_ClearLens', 'z', .36],
    ['CAR218', 'CarTown_Window', 'y', .045],
    ['CAR267', 'CarTown_Window', 'y', .052],
    ['CAR273', 'CarTown_Window', 'y', .06],
    ['CAR333', 'CarTown_Grille', 'x', .44],
    ['CAR275', 'CarTown_Window', 'y', .04],
    ['CAR339', 'CarTown_Window', 'y', .025],
    ['CAR339', 'CarTown_ClearLens', 'x', .35],
    ['CAR342', 'CarTown_ClearLens', 'x', .4],
    ['CAR345', 'CarTown_Window', 'y', .04],
    ['CAR223', 'CarTown_ClearLens', 'z', .37],
    ['CAR235', 'CarTown_ClearLens', 'x', .39],
  ] as const) {
    const model = vehicleModel(id)!;
    for (const file of [model.file, model.playFile!]) {
      const root = (await io.read('public/' + file)).getRoot();
      const {min, max} = getBounds(root.listScenes()[0]);
      const center = new Vector3(...min).lerp(new Vector3(...max), .5);
      const length = Math.max(max[0] - min[0], max[2] - min[2]);
      const bounds = new Box3();
      for (const node of root.listNodes()) {
        const world = new Matrix4().fromArray(node.getWorldMatrix());
        for (const part of node.getMesh()?.listPrimitives() ?? []) {
          if (part.getMaterial()?.getName() !== name) continue;
          const positions = part.getAttribute('POSITION')!;
          for (const i of new Set(part.getIndices()!.getArray()!)) {
            const point = new Vector3().fromArray(positions.getElement(i, [0, 0, 0])).applyMatrix4(world);
            bounds.expandByPoint(point.sub(center).divideScalar(length));
          }
        }
      }
      expect(bounds.isEmpty(), file).toBe(false);
      expect(bounds.min[axis], file).toBeGreaterThan(limit);
    }
  }
});

it('keeps the 405 seals textured and separates the four large panes in both versions', async () => {
  const model = vehicleModel('CAR275')!;
  for (const file of [model.file, model.playFile!]) {
    const seals = await surfaces(file, /^1994_405_Plastic$/);
    for (const part of seals) expect(part.getMaterial()!.getBaseColorTexture()).toBeTruthy();
    const panes = await surfaces(file, /^CarTown_Window$/);
    let count = 0;
    for (const part of panes) {
      const material = part.getMaterial()!;
      expect(material.getAlphaMode()).toBe('BLEND');
      expect(material.getBaseColorTexture()).toBeNull();
      const indices = part.getIndices()!.getArray()!;
      const links = new Map<number, Set<number>>();
      for (let i = 0; i < indices.length; i += 3) {
        const face = Array.from(indices.slice(i, i + 3));
        for (const v of face) {
          if (!links.has(v)) links.set(v, new Set());
          for (const w of face) links.get(v)!.add(w);
        }
      }
      for (const seed of links.keys()) {
        const pane = new Set([seed]);
        for (const v of pane) {
          for (const w of links.get(v)!) pane.add(w);
          links.delete(v);
        }
        expect(pane.size).toBeGreaterThan(20);
        count++;
      }
    }
    expect(count, file).toBe(4);
  }
});

it('keeps the E30 wheels straight and the Crown body clear of the road in both models', async () => {
  await MeshoptDecoder.ready;
  for (const [id, tire, body] of [
    ['CAR111', 'BMW_E30_M3_TIRE', 'BMW_E30_M3_PAINT'],
    ['CAR169', 'Scene_-_Root.002', 's210_body'],
  ]) {
    const model = vehicleModel(id)!;
    for (const file of [model.file, model.playFile!]) {
      const root = (await io.read('public/' + file)).getRoot();
      const {min, max} = getBounds(root.listScenes()[0]);
      // Both sources use Z for length. Road meshes can merge all four tires.
      const length = max[2] - min[2];
      const center = new Vector3(...min).lerp(new Vector3(...max), .5);
      const tires = Array.from({length: 4}, () => new Box3());
      const paint = new Box3();
      for (const node of root.listNodes()) {
        const world = new Matrix4().fromArray(node.getWorldMatrix());
        for (const part of node.getMesh()?.listPrimitives() ?? []) {
          const name = part.getMaterial()?.getName();
          if (name !== tire && name !== body) continue;
          const positions = part.getAttribute('POSITION')!;
          for (const j of new Set(part.getIndices()!.getArray()!)) {
            const p = new Vector3().fromArray(positions.getElement(j, [0, 0, 0])).applyMatrix4(world);
            const quadrant = (p.z > center.z ? 2 : 0) + (p.x > center.x ? 1 : 0);
            (name === tire ? tires[quadrant] : paint).expandByPoint(p);
          }
        }
      }
      for (const wheel of tires) {
        const size = wheel.getSize(new Vector3()).divideScalar(length);
        expect(size.x, file).toBeGreaterThan(.05);
        expect(size.x, file).toBeLessThan(.066);
        expect(size.z, file).toBeCloseTo(size.y, 2);
        expect((wheel.min.y - min[1]) / length, file).toBeLessThan(.002);
      }
      if (id === 'CAR169') expect((paint.min.y - min[1]) / length, file).toBeCloseTo(.042, 2);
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

it('keeps the reflections below both A6 door handles free of large normal jumps', async () => {
  const parts = await surfaces(vehicleModel('CAR201')!.file, /^Metallic$/);
  for (const side of [-1, 1]) {
    const slopes: number[] = [];
    for (const part of parts) {
      const positions = part.getAttribute('POSITION')!;
      const normals = part.getAttribute('NORMAL')!;
      for (let i = 0; i < positions.getCount(); i++) {
        const [x, y, z] = positions.getElement(i, [0, 0, 0]);
        const [nx, , nz] = normals.getElement(i, [0, 0, 0]);
        // Sample only the broad door skin, leaving seams and handles out.
        if (Math.abs(x) < .39 && y < -.02 && y > -.13 && z * side > .365 && nz * side > .92)
          slopes.push(Math.abs(nx));
      }
    }
    expect(slopes.length).toBeGreaterThan(60);
    expect(slopes.filter(x => x > .05).length / slopes.length).toBeLessThan(.05);
  }
});
