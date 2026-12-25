import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {meshopt, prune} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer';
import sharp from 'sharp';

export async function packTown(dir: string, register: boolean) {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });
  const doc = await io.read(dir + '/town.glb');
  const root = doc.getRoot();
  const scene = root.listScenes()[0];
  const atlas = await sharp(await readFile(dir + '/ground.raw'), {raw: {width: 1024, height: 1024, channels: 1}})
    .jpeg({quality: 76})
    .toBuffer();
  const texture = doc.createTexture('Street lightmap').setMimeType('image/jpeg').setImage(atlas);
  for (const mesh of root.listMeshes()) {
    const ground = ['loop', 'lawn'].includes(mesh.getName());
    for (const primitive of mesh.listPrimitives()) {
      const mat = primitive.getMaterial()!;
      mat.setDoubleSided(false);
      if (!ground) {
        primitive.setAttribute('TEXCOORD_0', null);
        continue;
      }
      const pos = primitive.getAttribute('POSITION')!,
        uv = primitive.getAttribute('TEXCOORD_0')!;
      for (let i = 0; i < pos.getCount(); i++) {
        const [x, , z] = pos.getElement(i, [0, 0, 0]);
        uv.setElement(i, [(x + 16) / 32, (z + 20) / 32]);
      }
      const baked = mat.clone().setName(mesh.getName()).setBaseColorTexture(texture);
      baked.getBaseColorTextureInfo()!.setWrapS(33071).setWrapT(33071);
      primitive.setMaterial(baked);
    }
  }
  // Separate local pivots from Meshopt's position dequantization transforms.
  for (const node of scene.listChildren()) {
    if (!node.getMesh()) throw Error('Expected a flat instance list');
    const child = doc.createNode().setMesh(node.getMesh());
    node.setMesh(null).addChild(child);
  }
  await doc.transform(
    prune({keepLeaves: true}),
    meshopt({encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14}),
  );
  const bytes = await io.writeBinary(doc);
  const check = await io.readBinary(bytes);
  const count = check.getRoot().listScenes()[0].listChildren().length;
  const stat = JSON.parse(await readFile(dir + '/budget.json', 'utf8'));
  if (count !== Object.values<number>(stat.instances).reduce((a, b) => a + b, 0)) throw Error('Lost instance');
  console.log('Street', bytes.length, 'bytes,', count, 'placements,', stat.triangles, 'triangles');
  await writeFile(dir + '/street.glb', bytes);
  if (!register) return;
  const hash = createHash('sha256').update(bytes).digest('hex');
  const path = 'media/models/street.glb',
    id = 'town-miniature';
  const manifest = JSON.parse(await readFile('content/r3.json', 'utf8'));
  const source = 'CarPlayground · 原创微缩街区，Blender 程序化建模与静态遮蔽烘焙。见 tools/blender/town.py。';
  const asset = {id, kind: 'model', path, sha256: hash, status: 'approved', source};
  const index = manifest.assets.findIndex((row: {id: string}) => row.id === id);
  if (index < 0) manifest.assets.push(asset);
  else manifest.assets[index] = asset;
  await writeFile('public/' + path, bytes);
  await writeFile('content/r3.json', JSON.stringify(manifest, null, 2) + '\n');
  await writeFile(
    'content/miniature-town.json',
    JSON.stringify(
      {
        ...asset,
        bytes: bytes.length,
        tool: 'Blender 5.2.2 LTS',
        license: 'Original project artwork',
        command: 'npm run town:build -- --register',
        atlas: [1024, 1024],
        ...stat,
      },
      null,
      2,
    ) + '\n',
  );
}
