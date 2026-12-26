import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {flatten,join,weld,simplifyPrimitive,prune,textureCompress,meshopt,getSceneVertexCount,VertexCountMethod} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const models=JSON.parse(await fs.readFile('content/vehicle-models.json','utf8'));
const release=JSON.parse(await fs.readFile('content/r3.json','utf8'));
const selected=process.argv.slice(2);
const statistics=[];
// A compact car that is already inside the road budget should keep its door
// seams, arches and lights. Limit the geometric error on larger models too.
const targetTriangles=42000;
const maxRelativeError=0.003;
// Preserve thin aerials and the silhouettes of separate parts. Position-only
// decimation can also slide reflections or smear a texture across panel gaps.
function simplifyRoadMesh(document, ratio) {
 if (ratio >= 1) return;
 for (const mesh of document.getRoot().listMeshes()) for (const part of mesh.listPrimitives()) {
  // If the source is already close to target, preserve small parts like aerials intact.
  if ((part.getIndices()?.getCount() ?? 0) < (ratio > 0.5 ? 1800 : 180)) continue;
  const simplifier = {
   ...MeshoptSimplifier,
   simplify(indices, positions, stride, target, error) {
    const count = positions.length / stride;
    const lock = new Uint8Array(count);
    for (let axis = 0; axis < 3; axis++) {
     let low = 0, high = 0;
     for (let i = 1; i < count; i++) {
      const value = positions[i * stride + axis];
      if (value > positions[high * stride + axis]) high = i;
      if (value < positions[low * stride + axis]) low = i;
     }
     lock[low] = lock[high] = 1;
    }
    const attributes = [];
    const weights = [];
    for (const [name, weight] of [['NORMAL', 0.006], ['TEXCOORD_0', 0.025], ['COLOR_0', 0.035]]) {
     const field = part.getAttribute(name);
     if (!field) continue;
     attributes.push(field);
     for (let j = 0; j < field.getElementSize(); j++) weights.push(weight);
    }
    const data = new Float32Array(count * weights.length);
    let offset = 0;
    for (const field of attributes) {
     const value = [];
     for (let i = 0; i < count; i++) data.set(field.getElement(i, value), i * weights.length + offset);
     offset += field.getElementSize();
    }
    const reduced = MeshoptSimplifier.simplifyWithAttributes(indices, positions, stride, data, weights.length,
     weights, lock, target, error, ['Permissive', 'Prune']);
    // Tiny disconnected details may otherwise disappear as a whole group.
    return reduced[0].length ? reduced : [indices, 0];
   },
  };
  simplifyPrimitive(part, {simplifier, ratio, error: maxRelativeError, lockBorder: false});
 }
}
for(const model of models){
 if(selected.length&&!selected.includes(model.id))continue;
 const document=await io.read(path.join('public',model.file));
 // Exported wire overlays can contain more edges than the solid car has faces.
 for(const mesh of document.getRoot().listMeshes())for(const primitive of mesh.listPrimitives())if(![4,5,6].includes(primitive.getMode()))mesh.removePrimitive(primitive);
 const triangles=document.getRoot().listScenes().reduce((sum,scene)=>sum+getSceneVertexCount(scene,VertexCountMethod.RENDER)/3,0);
 // Budget the actual scene, including repeated wheels and other mesh instances.
 // Locking every UV border can leave a 300k-triangle source almost unchanged.
 await document.transform(flatten(),join(),weld());
 simplifyRoadMesh(document, targetTriangles / Math.max(1,triangles));
 await document.transform(prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512]}),meshopt({encoder:MeshoptEncoder,level:'medium'}));
 const output=`media/models/play/${model.id.toLowerCase()}.glb`;await fs.mkdir(path.dirname(path.join('public',output)),{recursive:true});
 await io.write(path.join('public',output),document);const bytes=await fs.readFile(path.join('public',output));const hash=createHash('sha256').update(bytes).digest('hex');
 model.playFile=output;model.playBytes=bytes.length;model.playSha256=hash;
 const asset={id:'model-play-'+model.id,kind:'model',path:output,sha256:hash,status:'approved',source:`Gameplay LOD derived from ${model.source.url}; solid surfaces retained, exporter wire overlays removed, compatible static meshes batched, bounded-error simplification, 512px WebP textures and meshopt compression. ${model.source.license}; ${model.source.author}.`};
 const index=release.assets.findIndex(a=>a.id===asset.id);if(index>=0)release.assets[index]=asset;else release.assets.push(asset);
 const after=document.getRoot().listScenes().reduce((sum,scene)=>sum+getSceneVertexCount(scene,VertexCountMethod.RENDER)/3,0);
 statistics.push({id:model.id,sourceModelSha256:model.sha256,playSha256:hash,inputTriangles:Math.round(triangles),outputTriangles:Math.round(after),bytes:bytes.length,targetTriangles,maxRelativeError});
 console.log(`${model.id}: ${model.bytes} -> ${bytes.length} bytes; ${Math.round(triangles)} -> ${Math.round(after)} rendered triangles`);
}
await fs.writeFile('content/vehicle-models.json',JSON.stringify(models,null,2)+'\n');
await fs.writeFile('content/r3.json',JSON.stringify(release,null,2)+'\n');
let previous=[];try{previous=JSON.parse(await fs.readFile('content/model-lods.json','utf8'));}catch{}
await fs.writeFile('content/model-lods.json',JSON.stringify([...previous.filter(row=>!statistics.some(current=>current.id===row.id)),...statistics],null,2)+'\n');
