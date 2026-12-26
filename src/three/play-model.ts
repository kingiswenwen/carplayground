import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {separateWheelMeshes, isWheelMesh} from './wheel-meshes';
import {isVehicleLampName} from './part-names';
import {vehicleSurface, isWindow} from './vehicle-surface';
import {viewerPaintSelection} from './ViewerPaint';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {assetUrl} from '../domain/content';
import {vehicleModel} from '../domain/vehicle-models';
import {fitRoadVehicle, disposeModel, removeModelNodes} from './model';
import {loadModelBytes} from './model-bytes';

export type PlayVehicle = {
  root: T.Group;
  wheels: T.Object3D[];
  paint: T.MeshStandardMaterial[];
  lights: T.MeshStandardMaterial[];
  bounds: T.Box3;
};
export async function loadPlayVehicle(
  carId: string,
  signal: AbortSignal,
  street = true,
): Promise<PlayVehicle> {
  const spec = vehicleModel(carId);
  if (!spec) throw Error('该车型独立模型尚未接入');
  const bytes = await loadModelBytes(
    assetUrl((spec.playFile ? 'model-play-' : 'model-') + carId),
    {bytes: spec.playBytes ?? spec.bytes, sha256: spec.playSha256 ?? spec.sha256},
    signal,
  );
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, '');
  if (signal.aborted) {
    disposeModel(gltf.scene);
    throw Error('模型已取消');
  }
  const root = gltf.scene;
  removeModelNodes(root, spec.excludedNodes);
  const bounds = fitRoadVehicle(root, spec.rotationY);
  if (street) separateWheelMeshes(root);
  const surfaces = viewerPaintSelection(spec);
  const tuned = new Set<T.Material>();
  const wheels: T.Object3D[] = [],
    paint: T.MeshStandardMaterial[] = [],
    lights: T.MeshStandardMaterial[] = [];
  root.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    object.castShadow = true;
    object.receiveShadow = true;
    // Transmission / clearcoat require costly extra scene passes. Gameplay uses the
    // same authored color, textures and mesh with a standard PBR surface.
    const standard = (m: T.Material) => {
      if (!(m instanceof T.MeshPhysicalMaterial)) return m;
      const out = new T.MeshStandardMaterial();
      T.MeshStandardMaterial.prototype.copy.call(out, m);
      out.name = m.name;
      m.dispose();
      return out;
    };
    object.material = Array.isArray(object.material)
      ? object.material.map(standard)
      : standard(object.material);
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!(material instanceof T.MeshStandardMaterial)) continue;
      if (spec.paintMaterials.includes(material.name)) {
        if (spec.recalculateNormals) {
          const original = object.geometry;
          object.geometry = toCreasedNormals(original, Math.PI / 4);
          if (original !== object.geometry) original.dispose();
        }
        if (!spec.preservePaint) material.color.set(spec.color);
        paint.push(material);
      }
      if (!tuned.has(material)) {
        const selected = surfaces.materials.includes(material.name);
        if (!selected && material.transparent && !material.map && isWindow(material.name))
          material.color.multiply(new T.Color(0.24, 0.36, 0.48));
        Object.assign(
          material,
          vehicleSurface(
            material.name,
            selected && surfaces.mode === 'body',
            selected && surfaces.mode === 'masked',
            material.roughness,
            material.metalness,
            !!(material.roughnessMap || material.metalnessMap),
          ),
        );
        if (selected && surfaces.mode === 'body') material.envMapIntensity = 1.27;
        tuned.add(material);
      }
      if (spec.lampMaterials.includes(material.name) || isVehicleLampName(material.name))
        lights.push(material);
    }
    if (street && isWheelMesh(object)) wheels.push(object);
  });
  return {root, wheels, paint: [...new Set(paint)], lights: [...new Set(lights)], bounds};
}
