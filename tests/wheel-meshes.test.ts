import {backedWheels, fittedWheels} from './fitted-wheels';
import {it, expect, vi} from 'vitest';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {separateWheelMeshes} from '../src/three/wheel-meshes';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {disposeModel, fitRoadVehicle, removeModelNodes} from '../src/three/model';
import vehicleModels from '../content/vehicle-models.json';
import {separateRunningGear} from '../src/three/axle';

it('separates combined authored tire geometry into four physical parts without adding vertices', () => {
  const root = new T.Group(),
    parts = [];
  for (const x of [-1.5, 1.5])
    for (const z of [-0.8, 0.8]) {
      const g = new T.CylinderGeometry(0.35, 0.35, 0.2, 12);
      g.rotateX(Math.PI / 2);
      g.translate(x, 0.35, z);
      parts.push(g);
    }
  const geometry = mergeGeometries(parts),
    count = geometry.index!.count,
    mesh = new T.Mesh(geometry, new T.MeshStandardMaterial());
  mesh.name = 'Tires';
  root.add(mesh);
  separateWheelMeshes(root);
  expect(root.children).toHaveLength(4);
  expect(
    root.children.reduce((sum, m) => sum + (m as T.Mesh).geometry.getAttribute('position').count, 0),
  ).toBe(count);
  for (const part of root.children) {
    const box = new T.Box3().setFromObject(part),
      size = box.getSize(new T.Vector3());
    expect(size.x).toBeCloseTo(0.7);
    expect(size.y).toBeCloseTo(0.7);
    expect(size.z).toBeCloseTo(0.2);
  }
  disposeModel(root);
  parts.forEach((p) => p.dispose());
  geometry.dispose();
});
it('recognizes unnamed corner wheel meshes without treating the low body as a wheel', () => {
  const root = new T.Group(),
    parts = [];
  for (const x of [-1.4, 1.4])
    for (const z of [-0.8, 0.8]) {
      const g = new T.CylinderGeometry(0.35, 0.35, 0.2, 12);
      g.rotateX(Math.PI / 2);
      g.translate(x, 0.35, z);
      parts.push(g);
    }
  const wheels = new T.Mesh(mergeGeometries(parts), new T.MeshStandardMaterial());
  wheels.name = 'Object_27';
  root.add(wheels);
  const body = new T.Mesh(new T.BoxGeometry(4.65, 0.5, 1.8), new T.MeshStandardMaterial());
  body.position.y = 0.65;
  body.name = 'Object_4';
  root.add(body);
  separateWheelMeshes(root);
  expect(root.children.filter((m) => m.name.includes('_wheel_'))).toHaveLength(4);
  expect(root.children).toContain(body);
  expect(body.name).toBe('Object_4');
  disposeModel(root);
  parts.forEach((p) => p.dispose());
});

function triangleCount(node: T.Object3D) {
  let n = 0;
  node.traverse((o) => {
    if (o instanceof T.Mesh) n += (o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0) / 3;
  });
  return n;
}

it('keeps every triangle and the parked silhouette when articulating all 200 road models', async () => {
  // This geometry check needs neither a browser nor a GPU. Skip only image
  // decoding. The registered compressed geometry and its transforms are real.
  vi.stubGlobal('self', globalThis);
  vi.stubGlobal('createImageBitmap', async () => ({width: 1, height: 1, close() {}}));
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  try {
    expect(vehicleModels).toHaveLength(200);
    for (const spec of vehicleModels) {
      const bytes = await readFile('public/' + (spec.playFile ?? spec.file));
      const {scene: root} = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
      removeModelNodes(root, spec.excludedNodes);
      const box = fitRoadVehicle(root, spec.rotationY);
      // These four files are authored facing -X. The front overhang on
      // the road must agree with the reviewed nose and wing in the gallery.
      const frontCentre = new Map([
        ['CAR09', 1.285],
        ['CAR24', 1.304],
        ['CAR31', 1.306],
        ['CAR135', 1.342],
      ]).get(spec.id);
      const before = triangleCount(root);
      const hubs = separateRunningGear(root, box);
      expect(hubs, spec.id).toHaveLength(4);
      const vehicle = new T.Group();
      vehicle.add(root, ...hubs!);
      vehicle.updateMatrixWorld(true);
      const parked = new T.Box3().setFromObject(vehicle, true);
      expect(triangleCount(vehicle), spec.id).toBe(before);
      expect(parked.min.distanceTo(box.min), spec.id).toBeLessThan(0.0001);
      expect(parked.max.distanceTo(box.max), spec.id).toBeLessThan(0.0001);
      hubs!.forEach((hub, i) => {
        if (['CAR05', 'CAR147', 'CAR172', 'CAR177'].includes(spec.id)) {
          const materials = new Set<string>();
          hub.traverse((part) => {
            if (part instanceof T.Mesh) materials.add(part.material.name);
          });
          const expected = spec.id === 'CAR05' ? ['Rotor', 'Caliper', 'Hub']
            : spec.id === 'CAR147' ? ['Graphite', 'Rotor'] : ['Graphite'];
          for (const name of expected) expect(materials, spec.id + ' wheel ' + i).toContain('CarTown_' + name);
        }
        const tyre = new T.Box3().setFromObject(hub, true);
        expect(Math.abs(tyre.min.y), spec.id + ' contact ' + i).toBeLessThan(0.087);
        expect(Math.sign(hub.position.z), spec.id).toBe(i % 2 ? 1 : -1);
        expect(Math.sign(hub.position.x), spec.id).toBe(i < 2 ? -1 : 1);
        if (frontCentre !== undefined && i >= 2)
          expect(Math.abs(hub.position.x - frontCentre), spec.id + ' front wheel').toBeLessThan(0.016);
        if (fittedWheels.has(spec.id)) {
          // A parked wheel can look complete even if its face stays on the body when it turns.
          const mounts = new Map(hub.children.flatMap(child =>
            child instanceof T.Mesh ? [[child.material.name, child] as const] : []));
          for (const name of ['CarTown_Spokes', 'CarTown_Cap', 'CarTown_Rim', 'CarTown_Barrel', 'CarTown_Rubber']) {
            expect(mounts.has(name), spec.id + ' wheel ' + i + ' ' + name).toBe(true);
          }
          const center = (name: string) => new T.Box3().setFromObject(mounts.get(name)!, true).getCenter(new T.Vector3());
          if (spec.id === 'CAR245') {
            expect(mounts.has('CarTown_TwinTire'), 'Ram rear axle only').toBe(i < 2);
            if (i < 2) {
              const outer = new T.Box3().setFromObject(mounts.get('CarTown_Rubber')!, true);
              const inner = new T.Box3().setFromObject(mounts.get('CarTown_TwinTire')!, true);
              expect(Math.abs(inner.min.y - outer.min.y)).toBeLessThan(.005);
              expect(inner.intersectsBox(outer)).toBe(false);
              expect(Math.abs(center('CarTown_TwinTire').z)).toBeLessThan(Math.abs(center('CarTown_Rubber').z));
            }
          }
          const cap = center('CarTown_Cap'), tire = center('CarTown_Rubber');
          expect(Math.hypot(cap.x - tire.x, cap.y - tire.y), spec.id).toBeLessThan(.005);
          expect(Math.abs(cap.z), spec.id).toBeGreaterThan(Math.abs(tire.z));
          if (backedWheels.has(spec.id)) {
            // Sample the gap in the actual driving mesh. A missing face behind
            // the disc lets the road show through even with all spokes present.
            const barrel = mounts.get('CarTown_Barrel')!;
            const radius = new T.Box3().setFromObject(barrel, true).getSize(new T.Vector3()).y / 2;
            const side = Math.sign(tire.z);
            for (let j = 0; j < 12; j++) {
              const angle = Math.PI * j / 6;
              const origin = new T.Vector3(.8 * radius * Math.cos(angle), .8 * radius * Math.sin(angle), side).add(tire);
              const ray = new T.Raycaster(origin, new T.Vector3(0, 0, -side));
              expect(ray.intersectObject(barrel).length, spec.id + ' wheel ' + i).toBeGreaterThan(0);
            }
          }
        }
        expect(tyre.max.y, spec.id).toBeLessThan(1.182);
        expect(tyre.getSize(new T.Vector3()).z, spec.id).toBeLessThan(0.69);
      });
      disposeModel(vehicle);
    }
  } finally {
    vi.unstubAllGlobals();
  }
}, 60000);
