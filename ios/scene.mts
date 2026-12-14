// Flatten the existing glTF at its resting pose into SceneKit geometry sources.
// Each range in the JSON header references bytes in the paired .bin. Rendering
// on iOS needs neither a JavaScript runtime nor a network model decoder.
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {fitRoadVehicle,removeModelNodes,disposeModel} from '../src/three/model.ts';
import {tireContacts} from '../src/three/contact-shadow.ts';

globalThis.self=globalThis;
export async function exportCar(spec,rule,bytes,base){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 // Embedded maps pass through unmodified. Decode on the device with ImageIO.
 const maps=[];
 loader.register(parser=>{
  parser.loadImageSource=async function(index){
   const image=parser.json.images[index];
   maps[index]??=Buffer.from(await parser.getDependency('bufferView',image.bufferView));
   const texture=new T.Texture({index});
   return texture;
  };
  return {name:'EmbeddedMaps'};
 });
 const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 removeModelNodes(scene,spec.excludedNodes);
 const box=fitRoadVehicle(scene,spec.rotationY),size=box.getSize(new T.Vector3());
 const contacts=tireContacts(scene,size).map(v=>v.toArray());
 if(contacts.length!==4)throw Error(spec.id+' wheel positions');
 const chunks=[],parts=[],images={},materials=new Map();
 let offset=0;
 function put(data){
  const b=Buffer.from(data.buffer,data.byteOffset,data.byteLength);
  const range=[offset,b.length];chunks.push(b);offset+=b.length;
  const padding=(4-offset%4)%4;chunks.push(Buffer.alloc(padding));offset+=padding;
  return range;
 }
 scene.traverseVisible(mesh=>{
  if(!mesh.isMesh)return;
  const m=mesh.material,g=mesh.geometry;
  if(!m.visible||m.opacity<=0)return;
  if(!g.attributes.normal)g.computeVertexNormals();
  if(!materials.has(m))materials.set(m,[]);
  materials.get(m).push(mesh);
 });
 for(const [m,meshes] of materials){
  const n=meshes.reduce((s,o)=>s+o.geometry.attributes.position.count,0);
  const colored=m.vertexColors&&meshes.some(o=>o.geometry.attributes.color);
  const floats=colored?12:8;
  const vertices=new Float32Array(n*floats),indices=[];
  const p=new T.Vector3(),normal=new T.Vector3(),uv=new T.Vector2();
  let start=0;
  if(m.map)m.map.updateMatrix();
  for(const mesh of meshes){
   const g=mesh.geometry,a=g.attributes,nm=new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
   const flip=mesh.matrixWorld.determinant()<0;
   for(let i=0;i<a.position.count;i++){
    const pos=(start+i)*floats;
    mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).toArray(vertices,pos);
    normal.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm).toArray(vertices,pos+3);
    if(a.uv){
     uv.fromBufferAttribute(a.uv,i);
     if(m.map)uv.applyMatrix3(m.map.matrix);
     uv.toArray(vertices,pos+6);
    }
    if(colored)vertices.set(a.color?[a.color.getX(i),a.color.getY(i),a.color.getZ(i),a.color.itemSize===4?a.color.getW(i):1]:[1,1,1,1],pos+8);
   }
   const at=i=>start+(g.index?g.index.getX(i):i);
   for(let i=0;i<(g.index?.count??a.position.count);i+=3)indices.push(at(i),at(i+(flip?2:1)),at(i+(flip?1:2)));
   start+=a.position.count;
  }
  if(indices.length===0)continue;
  if(!vertices.every(Number.isFinite)||!indices.every(i=>i>=0&&i<n))throw Error(spec.id+' invalid geometry');
  const texture=m.map?.image?.index;
  if(m.map&&texture===undefined)throw Error('Missing map '+spec.id);
  if(texture!==undefined)images[texture]??=put(maps[texture]);
  const original=spec.paintMaterials.includes(m.name)&&!spec.preservePaint?new T.Color(spec.color):m.color;
  const paint=(rule?.mode??'body')==='body'&&(rule?.materials??spec.paintMaterials).includes(m.name);
  parts.push({vertices:put(vertices),indices:put(n>65535?new Uint32Array(indices):new Uint16Array(indices)),
   floats,wide:n>65535,texture:texture===undefined?null:String(texture),color:original.getHex(),opacity:m.opacity,
   shine:Math.max(0,1-(m.roughness??.65)),paint});
 }
 if(!parts.length)throw Error(spec.id);
 await fs.writeFile(base+'.bin',Buffer.concat(chunks));
 await fs.writeFile(base+'.json',JSON.stringify({parts,images,size:size.toArray(),contacts}));
 disposeModel(scene);
}
