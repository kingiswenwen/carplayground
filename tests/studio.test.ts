import {ViewerPaint} from '../src/three/ViewerPaint';
import {vehicleModel} from '../src/domain/vehicle-models';
import {vehicleTextureScale} from '../src/three/texture-budget';
import {it, expect} from 'vitest';
import * as T from 'three';
import {frameStudio} from '../src/three/studio';
import {deliveryAngle, frameMiniature} from '../src/three/coachwork';
import {displayPose} from '../src/three/motor-show';
import {vehicleSurface} from '../src/three/vehicle-surface';

it('fits a whole orbit without zoom pulsing as the camera turns', () => {
  const orbit = new T.PerspectiveCamera(),
    camera = new T.PerspectiveCamera();
  const point = new T.Vector3();
  let extent = 0;
  for (const h of [1.1, 1.65, 2.34])
    for (const aspect of [0.45, 1, 1.57, 2, 3.2]) {
      const box = new T.Box3(new T.Vector3(-2.325, 0, -1.14), new T.Vector3(2.325, h, 1.14));
      for (const pitch of [0.045, 0.19, 0.31, 0.6, 1.45]) {
        let first = 0;
        for (let i = 0; i < 32; i++) {
          orbit.position.setFromSphericalCoords(1, Math.PI / 2 - pitch, (Math.PI * i) / 16);
          const distance = frameStudio(camera, orbit, box, aspect);
          if (!i) first = distance;
          expect(distance).toBeCloseTo(first, 6);
          for (const x of [-2.325, 2.325])
            for (const y of [0, h])
              for (const z of [-1.14, 1.14]) {
                point.set(x, y, z).project(camera);
                extent = Math.max(extent, Math.abs(point.x), Math.abs(point.y));
              }
        }
      }
    }
  expect(extent).toBeLessThan(0.931);
  expect(extent).toBeGreaterThan(0.91);
});

it('keeps the same magnification across orientation changes', () => {
  const orbit = new T.PerspectiveCamera(),
    camera = new T.PerspectiveCamera();
  const box = new T.Box3(new T.Vector3(-2, 0, -1), new T.Vector3(2, 1, 1));
  for (const zoom of [0.75, 1, 1.25, 2.5]) {
    orbit.position.set(5, 1.52, 6).setLength(1 / zoom);
    for (const aspect of [0.6, 2, 1.3]) {
      frameStudio(camera, orbit, box, aspect);
      expect(camera.zoom).toBeCloseTo(zoom);
    }
  }
});

it('preserves shared atlases, authored maps and original lamp materials', () => {
  expect(vehicleSurface('Windows', false, true, 0.46, 0.2, false)).toEqual({roughness: 0.46, metalness: 0.2});
  expect(vehicleSurface('Paint', true, false, 1, 1, true)).toEqual({roughness: 1, metalness: 1});
  expect(vehicleSurface('Headlight_glass', false, false, 0.03, 0.5, false)).toEqual({
    roughness: 0.03,
    metalness: 0.5,
  });
  expect(vehicleSurface('Tire', false, false, 0.1, 0.7, false)).toEqual({roughness: 0.75, metalness: 0});
  expect(vehicleSurface('paint', true, false, 0.05, 1, false)).toEqual({roughness: 0.2, metalness: 0.48});
});

it('keeps small maps unmodified and budgets large mip chains for the street or garage', () => {
  expect(vehicleTextureScale(0, true)).toBe(1);
  expect(vehicleTextureScale(1024 * 1024, false)).toBe(1);
  for (const street of [true, false]) {
    const pixels = 21 * 768 * 768;
    const scale = vehicleTextureScale(pixels, street);
    expect(scale).toBeLessThan(1);
    expect((4 * (4 / 3) * pixels * scale ** 2) / 1024 ** 2).toBeCloseTo(street ? 36 : 46);
  }
});

it('preserves the physical shader for clearcoat and restores it after a matte repaint', () => {
  const spec = vehicleModel('CAR01')!;
  const original = new T.MeshStandardMaterial();
  original.name = spec.paintMaterials[0];
  const mesh = new T.Mesh(new T.BoxGeometry(), original);
  const root = new T.Group().add(mesh);
  const paint = new ViewerPaint(root, spec, new T.Box3().setFromObject(root), true);
  const body = mesh.material as T.MeshPhysicalMaterial;
  expect(body.isMeshPhysicalMaterial).toBe(true);
  expect(body.defines).toHaveProperty('PHYSICAL');
  const coat = body.clearcoat;
  expect(coat).toBeGreaterThan(0);
  paint.setPaint('#0088ff', 'matte');
  expect(body.clearcoat).toBe(0);
  paint.setPaint(null, 'gloss');
  expect(body.clearcoat).toBe(coat);
  paint.dispose();
  original.dispose();
  body.dispose();
  mesh.geometry.dispose();
});

it('keeps a tall city car and a low coupe in frame with a consistent angle from shelf to turntable', () => {
  const low = new T.Vector3(4.65, 1.12, 2.12);
  const tall = new T.Vector3(4.65, 2.66, 3.32);
  expect(deliveryAngle(low).pitch).toBeLessThan(deliveryAngle(tall).pitch);
  expect(deliveryAngle(low).yaw).toBeGreaterThan(deliveryAngle(tall).yaw);
  for (const size of [low,tall]) {
    const camera = new T.PerspectiveCamera();
    const {pitch,yaw} = deliveryAngle(size);
    expect(frameMiniature(camera, size, 5 / 3)).toBeCloseTo(yaw);
    camera.updateMatrixWorld();
    expect(Math.atan2(camera.position.y - size.y * 0.438, camera.position.z)).toBeCloseTo(pitch);
    const orbit = new T.PerspectiveCamera();
    orbit.position.setFromSphericalCoords(1, Math.PI / 2 - pitch, yaw);
    const half = size.clone().multiplyScalar(0.5);
    const bounds = new T.Box3(new T.Vector3(-half.x,0,-half.z),new T.Vector3(half.x,size.y,half.z));
    for (const aspect of [0.46, 1, 1.44, 2.15]) {
      displayPose(camera, orbit, bounds, aspect);
      for (const x of [-half.x,half.x]) for (const y of [0,size.y]) for (const z of [-half.z,half.z]) {
        const corner = new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),-yaw).project(camera);
        expect(Math.abs(corner.x)).toBeLessThan(1);
        expect(Math.abs(corner.y)).toBeLessThan(1);
      }
    }
  }
});
