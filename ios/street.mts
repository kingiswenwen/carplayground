// Compile the same reviewed GLB used by Three.js. Keep every reusable mesh once,
// its original local pivot, and a small table of placements for SceneKit.
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';

export async function exportStreet(folder: string) {
  const spec = JSON.parse(await readFile('content/miniature-town.json', 'utf8'));
  const raw = await readFile('public/' + spec.path);
  if (createHash('sha256').update(raw).digest('hex') !== spec.sha256) throw Error('Street source differs');
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({'meshopt.decoder': MeshoptDecoder});
  const doc = await io.readBinary(raw);
  const root = doc.getRoot();
  let offset = 0;
  const blobs: Buffer[] = [];
  const put = (data: ArrayBufferView) => {
    const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    const range = [offset, b.length];
    const padding = (4 - (b.length % 4)) % 4;
    offset += b.length + padding;
    blobs.push(b, Buffer.alloc(padding));
    return range;
  };
  const parts: Record<string, unknown> = {};
  const layout = [];
  for (const node of root.listScenes()[0].listChildren()) {
    const {part, role} = node.getExtras();
    const child = node.listChildren()[0],
      mesh = child.getMesh();
    if (!mesh || typeof part !== 'string' || mesh.getName() !== part || mesh.listPrimitives().length !== 1)
      throw Error('Invalid miniature ' + node.getName());
    layout.push({
      part,
      role,
      position: node.getTranslation(),
      rotation: node.getRotation(),
      scale: node.getScale(),
    });
    if (parts[part]) continue;
    const p = mesh.listPrimitives()[0];
    const mat = p.getMaterial()!;
    const pos = p.getAttribute('POSITION')!,
      normal = p.getAttribute('NORMAL')!,
      color = p.getAttribute('COLOR_0')!;
    const uv = p.getAttribute('TEXCOORD_0');
    const n = pos.getCount();
    if (n > 65535 || !p.getIndices() || !normal || !color) throw Error('Invalid buffers for ' + part);
    const data = new Float32Array(n * 12),
      indexes = new Uint16Array(p.getIndices()!.getArray()!);
    const scale = child.getScale(),
      move = child.getTranslation();
    if (child.getRotation()[3] !== 1 || Math.max(...scale) - Math.min(...scale) > 0.0001)
      throw Error('Non-uniform encoding for ' + part);
    for (let i = 0; i < n; i++) {
      const v = pos.getElement(i, [0, 0, 0]),
        c = color.getElement(i, [1, 1, 1, 1]);
      data.set(
        v.map((x, j) => x * scale[j] + move[j]),
        i * 12,
      );
      data.set(normal.getElement(i, [0, 0, 0]), i * 12 + 3);
      data.set(c, i * 12 + 6);
      if (uv) data.set(uv.getElement(i, [0, 0]), i * 12 + 10);
    }
    if (!data.every(Number.isFinite) || !indexes.every((i) => i < n)) throw Error('Corrupt street mesh ' + part);
    parts[part] = {
      vertices: put(data),
      indices: put(indexes),
      textured: !!mat.getBaseColorTexture(),
      roughness: mat.getRoughnessFactor(),
      metalness: mat.getMetallicFactor(),
    };
  }
  const atlas = put(root.listTextures()[0].getImage()!);
  await writeFile(folder + '/street.bin', Buffer.concat(blobs));
  await writeFile(folder + '/street.json', JSON.stringify({parts, layout, atlas, sha256: spec.sha256}));
  console.log('Street:', layout.length, 'nodes,', Object.keys(parts).length, 'meshes,', offset, 'bytes');
}
