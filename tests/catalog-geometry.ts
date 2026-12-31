import {getBounds, NodeIO, type Document} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import {Matrix4, Vector3} from 'three';
import models from '../content/vehicle-models.json';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder': MeshoptDecoder});

export async function* variants(id: string) {
  await MeshoptDecoder.ready;
  const model = models.find(row => row.id === id)!;
  for (const path of [model.file, model.playFile]) {
    yield {doc: await io.read('public/' + path), path};
  }
}

// Use only vertices referenced by the surface. Several materials can
// share a position array before the road simplifier compacts the mesh.
export function* surfacePoints(doc: Document, names: RegExp) {
  const root = doc.getRoot();
  const {min, max} = getBounds(root.listScenes()[0]);
  const center = new Vector3(...min).lerp(new Vector3(...max), .5);
  const unit = Math.max(max[0] - min[0], max[2] - min[2]) / 1000;
  for (const node of root.listNodes()) for (const p of node.getMesh()?.listPrimitives() ?? []) {
    const name = p.getMaterial()?.getName() ?? '';
    if (!names.test(name)) continue;
    const matrix = new Matrix4().fromArray(node.getWorldMatrix());
    const pos = p.getAttribute('POSITION')!;
    for (const i of new Set(p.getIndices()!.getArray()!)) {
      const point = new Vector3(...pos.getElement(i, [])).applyMatrix4(matrix).sub(center).divideScalar(unit);
      yield {name, point};
    }
  }
}

export function surfaceCounts(doc: Document, names: string[]) {
  const counts: Record<string, number> = {};
  for (const node of doc.getRoot().listNodes()) for (const p of node.getMesh()?.listPrimitives() ?? []) {
    const name = p.getMaterial()?.getName() ?? '';
    if (names.includes(name)) counts[name] = (counts[name] ?? 0) + p.getIndices()!.getCount() / 3;
  }
  return counts;
}
