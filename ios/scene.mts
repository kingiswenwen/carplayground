// Flatten the existing glTF at its resting pose into SceneKit geometry sources.
// Each range in the JSON header references bytes in the paired .bin. Rendering
// on iOS needs neither a JavaScript runtime nor a network model decoder.
import fs from 'node:fs/promises';
import sharp from 'sharp';
import {vehicleTextureScale} from '../src/three/texture-budget.ts';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {fitRoadVehicle,removeModelNodes,disposeModel} from '../src/three/model.ts';
import {vehicleSurface,isWindow} from '../src/three/vehicle-surface.ts';
import {tireContacts} from '../src/three/contact-shadow.ts';

// Only the largest image sets are resized. Budget decoded pixels with
// mipmaps, counting a packed green/blue map once, not once per channel.
async function fitStreetTextures(materials,maps){
 const keys=new Set();
 for(const m of materials.keys()){
  for(const map of [m.map,m.normalMap,m.roughnessMap])if(map)keys.add(map.image.index);
 }
 const images=await Promise.all([...keys].map(async index=>({index,...await sharp(maps[index]).metadata()})));
 const scale=vehicleTextureScale(images.reduce((sum,img)=>sum+img.width*img.height,0),true);
 if(scale===1)return;
 for(const {index,width,height,format} of images){
  const image=sharp(maps[index]).resize(Math.max(1,Math.floor(width*scale)),Math.max(1,Math.floor(height*scale)),{fit:'fill'});
  if(format==='webp')image.webp({quality:92,alphaQuality:100});
  else if(format==='jpeg')image.jpeg({quality:94,chromaSubsampling:'4:4:4'});
  maps[index]=await image.toBuffer();
 }
}

globalThis.self=globalThis;
export async function exportCar(spec,rule,bytes,base){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 // Preserve original embedded image bytes unless the decoded set is over budget.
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
 function imageKey(map){
  if(!map)return null;
  const index=map.image?.index;
  if(index===undefined||!maps[index])throw Error('Missing map '+spec.id);
  images[index]??=put(maps[index]);
  return String(index);
 }
 scene.traverseVisible(mesh=>{
  if(!mesh.isMesh)return;
  const m=mesh.material,g=mesh.geometry;
  if(!m.visible||m.opacity<=0)return;
  if(!g.attributes.normal)g.computeVertexNormals();
  if(!materials.has(m))materials.set(m,[]);
  materials.get(m).push(mesh);
 });
 await fitStreetTextures(materials,maps);
 for(const [m,meshes] of materials){
  const n=meshes.reduce((s,o)=>s+o.geometry.attributes.position.count,0);
  const colored=m.vertexColors&&meshes.some(o=>o.geometry.attributes.color);
  const floats=colored?12:8;
  const vertices=new Float32Array(n*floats),indices=[];
  const p=new T.Vector3(),normal=new T.Vector3(),uv=new T.Vector2();
  let start=0;
  // The first UV pair is interleaved as before. Only allocate another stream
  // when a texture actually has its own glTF UV channel or transform.
  const coordinates=[];
  function channel(map){
   map?.updateMatrix();
   const matrix=map?.matrix??new T.Matrix3(),index=map?.channel??0;
   const found=coordinates.findIndex(x=>x.index===index&&x.matrix.equals(matrix));
   if(found!==-1)return found;
   coordinates.push({index,matrix,values:coordinates.length?new Float32Array(n*2):vertices});
   return coordinates.length-1;
  }
  channel(m.map);
  const normalUV=m.normalMap?channel(m.normalMap):undefined;
  const surfaceUV=m.roughnessMap?channel(m.roughnessMap):undefined;
  const tangent=new T.Vector3();
  // Four signed normalized bytes per tangent, kept out of the legacy stride.
  const tangents=m.normalMap?new Int8Array(n*4):undefined;
  for(const mesh of meshes){
   const g=mesh.geometry,a=g.attributes,nm=new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
   const flip=mesh.matrixWorld.determinant()<0;
   for(let i=0;i<a.position.count;i++){
    const pos=(start+i)*floats;
    mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).toArray(vertices,pos);
    normal.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm).toArray(vertices,pos+3);
    for(const {index,matrix,values} of coordinates){
     const attribute=a[index?'uv'+index:'uv'];
     if(!attribute){
      if(index)throw Error(spec.id+' missing UV '+index);
      continue;
     }
     uv.fromBufferAttribute(attribute,i).applyMatrix3(matrix);
     uv.toArray(values,values===vertices?pos+6:(start+i)*2);
    }
    if(tangents){
     if(!a.tangent)throw Error(spec.id+' missing glTF tangent');
     tangent.fromBufferAttribute(a.tangent,i).transformDirection(mesh.matrixWorld);
     const t=(start+i)*4;
     tangents[t]=Math.round(127*tangent.x);
     tangents[t+1]=Math.round(127*tangent.y);
     tangents[t+2]=Math.round(127*tangent.z);
     tangents[t+3]=(flip?-127:127)*a.tangent.getW(i);
    }
    if(colored)vertices.set(a.color?[a.color.getX(i),a.color.getY(i),a.color.getZ(i),a.color.itemSize===4?a.color.getW(i):1]:[1,1,1,1],pos+8);
   }
   const at=i=>start+(g.index?g.index.getX(i):i);
   for(let i=0;i<(g.index?.count??a.position.count);i+=3)indices.push(at(i),at(i+(flip?2:1)),at(i+(flip?1:2)));
   start+=a.position.count;
  }
  if(indices.length===0)continue;
  if(!vertices.every(Number.isFinite)||!indices.every(i=>i>=0&&i<n))throw Error(spec.id+' invalid geometry');
  const texture=imageKey(m.map);
  const original=spec.paintMaterials.includes(m.name)&&!spec.preservePaint?new T.Color(spec.color):m.color;
  const selected=(rule?.materials??spec.paintMaterials).includes(m.name);
  const paint=(rule?.mode??'body')==='body'&&selected;
  const tint=!selected&&m.transparent&&!m.map&&isWindow(m.name);
  const surface=vehicleSurface(m.name,paint,selected&&!paint,m.roughness??.65,m.metalness??0,
   !!(m.roughnessMap||m.metalnessMap));
  if(m.roughnessMap?.image?.index!==m.metalnessMap?.image?.index)throw Error(spec.id+' packed map mismatch');
  const extraUV=coordinates.slice(1).map(({values})=>{
   if(!values.every(Number.isFinite))throw Error(spec.id+' invalid texture coordinates');
   return put(values);
  });
  parts.push({vertices:put(vertices),indices:put(n>65535?new Uint32Array(indices):new Uint16Array(indices)),
   floats,wide:n>65535,texture,color:original.getHex(),opacity:m.opacity,
   ...surface,tint:tint||undefined,extraUV:extraUV.length?extraUV:undefined,
   normalMap:imageKey(m.normalMap)??undefined,normalUV,normalScale:tangents?m.normalScale.x:undefined,
   tangents:tangents?put(tangents):undefined,
   surfaceMap:imageKey(m.roughnessMap)??undefined,surfaceUV,
   shine:Math.max(0,1-(m.roughness??.65)),paint});
 }
 if(!parts.length)throw Error(spec.id);
 await fs.writeFile(base+'.bin',Buffer.concat(chunks));
 await fs.writeFile(base+'.json',JSON.stringify({parts,images,size:size.toArray(),contacts}));
 disposeModel(scene);
}
