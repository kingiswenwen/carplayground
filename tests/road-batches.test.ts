import * as T from 'three';
import {it, expect} from 'vitest';
import {batchSolids} from '../src/three/road-batches';
import {disposeModel} from '../src/three/model';

it('batches mirrored trim into the same moving frame with its PBR values and winding intact', () => {
  const rig = new T.Group();
  rig.position.set(4, 5, 6);
  rig.rotateY(0.7);
  const box = new T.BoxGeometry(1, 2, 3);
  box.clearGroups();
  const a = new T.Mesh(box, new T.MeshStandardMaterial({color: '#cc5544', roughness: 0.2, metalness: 0.5}));
  const b = new T.Mesh(box, new T.MeshStandardMaterial({color: '#345777', roughness: 0.8, metalness: 0}));
  a.position.x = 1.3;
  b.position.x = -1.3;
  b.scale.x = -1;
  rig.add(a, b);
  const before = new T.Box3().setFromObject(rig, true);
  batchSolids(rig);
  expect(rig.children).toHaveLength(1);
  const after = new T.Box3().setFromObject(rig, true);
  expect(after.min.distanceTo(before.min)).toBeLessThan(1e-5);
  expect(after.max.distanceTo(before.max)).toBeLessThan(1e-5);
  const merged = rig.children[0] as T.Mesh;
  const surface = merged.geometry.getAttribute('roadSurface');
  expect(surface.getX(0)).toBeCloseTo(0.2);
  expect(surface.getX(surface.count - 1)).toBeCloseTo(0.8);
  expect(surface.getY(surface.count - 1)).toBeCloseTo(0);
  const colors = merged.geometry.getAttribute('color');
  expect(colors.getX(0)).toBeCloseTo(a.material.color.r);
  expect(colors.getZ(colors.count - 1)).toBeCloseTo(b.material.color.b);
  const indices = merged.geometry.index!;
  const read = (i: number) =>
    new T.Vector3().fromBufferAttribute(merged.geometry.attributes.position, indices.getX(i));
  for (let i = 0; i < indices.count; i += 3) {
    const tri = new T.Triangle(read(i), read(i + 1), read(i + 2));
    const normal = new T.Vector3().fromBufferAttribute(merged.geometry.attributes.normal, indices.getX(i));
    expect(tri.getNormal(new T.Vector3()).dot(normal)).toBeCloseTo(1);
  }
  disposeModel(rig);
  disposeModel(new T.Group().add(a, b));
});

it('keeps transparent glass and mapped paint out of the opaque batches', () => {
  const rig = new T.Group();
  const geo = new T.PlaneGeometry();
  const glass = new T.Mesh(geo, new T.MeshStandardMaterial({transparent: true, opacity: 0.3}));
  const paint = new T.Mesh(geo, new T.MeshStandardMaterial({map: new T.Texture()}));
  rig.add(glass, paint);
  batchSolids(rig);
  expect(rig.children).toEqual([glass, paint]);
  disposeModel(rig);
});
