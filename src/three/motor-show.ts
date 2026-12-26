import * as T from 'three';
import {readPickup} from '../game/valley/kit';
import {originalToy} from '../game/valley/trip';
import {vehicleModel, type VehicleModelSpec} from '../domain/vehicle-models';

type StudioModel = Pick<
  VehicleModelSpec,
  | 'id'
  | 'rotationY'
  | 'paintMaterials'
  | 'lampMaterials'
  | 'recalculateNormals'
  | 'excludedNodes'
  | 'preservePaint'
  | 'color'
>;
const toy: StudioModel = {
  id: originalToy,
  color: '#ffb119',
  rotationY: 0,
  paintMaterials: ['Sunburst', 'Honey'],
  lampMaterials: ['Lens'],
  recalculateNormals: false,
  excludedNodes: [],
  preservePaint: true,
};
export function studioModel(id: string) {
  return id === originalToy ? toy : vehicleModel(id);
}

export async function turntablePickup() {
  const car = await readPickup();
  const wheel = car.getObjectByName('wheel')!;
  wheel.removeFromParent();
  for (const x of [-1.265, 1.265])
    for (const dir of [-1, 1]) {
      const tyre = wheel.clone();
      tyre.position.set(x, 0.486, 0.867 * dir);
      if (dir === -1) tyre.rotation.y = Math.PI;
      car.add(tyre);
    }
  car.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const m = o.material as T.MeshStandardMaterial;
    if (m.name === 'Glass') {
      m.color.set(0x66c9f1);
      m.transparent = true;
      m.opacity = 0.764;
      m.depthWrite = false;
    }
  });
  return car;
}

// The hall stays still. Orient the car on the turntable relative to a virtual orbit.
// A cylinder fits every azimuth, so the scale never pulses when inspecting the nose.
export function displayPose(
  camera: T.PerspectiveCamera,
  orbit: T.PerspectiveCamera,
  bounds: T.Box3,
  aspect: number,
) {
  const size = bounds.getSize(new T.Vector3());
  const pitch = Math.atan2(orbit.position.y, Math.hypot(orbit.position.x, orbit.position.z));
  const radius = Math.hypot(size.x, size.z) / 2;
  const c = Math.cos(pitch),
    s = Math.sin(pitch);
  const height = (c * size.y) / 2 + s * radius;
  const halfView = Math.max((radius * 1.19) / aspect, Math.max(2.443, height * 1.657));
  const distance = Math.max(8.738, Math.min(13.14, halfView * 3.01));
  const y = c * size.y * 0.43 - halfView * (aspect < 0.91 ? 0.061 : 0.031);
  camera.fov = T.MathUtils.radToDeg(2 * Math.atan(halfView / distance));
  camera.aspect = aspect;
  camera.zoom = 1 / orbit.position.length();
  camera.position.set(0, distance * s + y, distance * c);
  camera.lookAt(0, y, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return distance;
}
