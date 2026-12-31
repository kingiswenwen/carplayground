import {Accessor,getBounds} from '@gltf-transform/core';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Measurements use the source axes and thousandths of the car's overall length.
export function detailFrame(doc,scene){
 const {min,max}=getBounds(scene),center=new T.Vector3(...min).lerp(new T.Vector3(...max),.5);
 const unit=Math.max(max[0]-min[0],max[2]-min[2])/1000;
 const buffer=doc.getRoot().listBuffers()[0];
 function add(name,parts,color,metal,rough){
  const geom=mergeGeometries(parts);
  geom.scale(unit,unit,unit).translate(...center);
  if(!geom.getAttribute('normal'))geom.computeVertexNormals();
  const material=doc.createMaterial(name).setBaseColorFactor([...color,1])
   .setDoubleSided(true).setRoughnessFactor(rough).setMetallicFactor(metal);
  const part=doc.createPrimitive().setMaterial(material);
  for(const key of ['position','normal']){
   const field=doc.createAccessor().setType(Accessor.Type.VEC3).setBuffer(buffer).setArray(geom.getAttribute(key).array);
   part.setAttribute(key.toUpperCase(),field);
  }
  const indices=geom.index?.array??Uint16Array.from({length:geom.getAttribute('position').count},(_,i)=>i);
  part.setIndices(doc.createAccessor().setType(Accessor.Type.SCALAR).setBuffer(buffer).setArray(indices));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(part)));
  for(const g of parts)g.dispose();
  geom.dispose();
 }
 return {center,unit,add};
}

// The original Chiron wheels have blue accent rings, spokes and a solid
// black backing cylinder. Recess its outer face to make room behind the spokes.
export function fitChironBrakes(doc,scene){
 const {center,unit,add}=detailFrame(doc,scene);
 const root=doc.getRoot();
 for(const node of root.listNodes())for(const p of node.getMesh()?.listPrimitives()??[]){
  if(p.getMaterial()?.getName()!=='Sombra1Mtl')continue;
  const world=new T.Matrix4().fromArray(node.getWorldMatrix()),local=world.clone().invert();
  const pos=p.getAttribute('POSITION');
  for(let i=0;i<pos.getCount();i++){
   const point=new T.Vector3(...pos.getElement(i,[])).applyMatrix4(world);
   const z=(point.z-center.z)/unit;
   if(Math.abs(z)<198)continue;
   point.z=center.z+Math.sign(z)*186*unit;
   pos.setElement(i,point.applyMatrix4(local).toArray());
  }
 }
 const discs=[],calipers=[],hats=[];
 for(const [x,y,r] of [[-286.8,-58.5,43],[298.5,-54.7,44]])for(const side of [-1,1]){
  discs.push(new T.RingGeometry(17,r,40).translate(x,y,192*side));
  hats.push(new T.CylinderGeometry(17,17,9,28).rotateX(Math.PI/2).translate(x,y,195*side));
  calipers.push(new RoundedBoxGeometry(13,34,8,1,3).translate(x-Math.sign(x)*(r-6),y,197*side));
 }
 add('CarTown_Rotor',discs,[.168,.184,.207],.64,.46);
 add('CarTown_Hub',hats,[.042,.055,.075],.6,.34);
 add('CarTown_Caliper',calipers,[.028,.246,.51],.38,.27);
}

// A shallow curved panel follows the recess between the 918's two lamp
// covers. The narrower upper edge sits below the existing spoiler and badge.
export function fitSpyderPanel(doc,scene){
 const {add}=detailFrame(doc,scene);
 const panel=new T.BufferGeometry(),points=[],indices=[],steps=20;
 for(const [y,depth,half] of [[13,492,97],[16,490.8,96],[19,488,95],[22,484.6,93],[25,479.3,90],[28,473,86]]){
  for(let k=0;k<=steps;k++){
   const x=half*(2*k/steps-1),a=points.length/3;
   points.push(x,y,-depth+.0014*x*x);
   if(k && a>steps)indices.push(a-steps-2,a-1,a,a-steps-2,a,a-steps-1);
  }
 }
 panel.setAttribute('position',new T.Float32BufferAttribute(points,3)).setIndex(indices);
 add('CarTown_RearPanel',[panel],[.013,.018,.024],.34,.32);
}

// The top and bottom of the Dolphin windscreen use different materials.
// Match the curvature in world space across the seam, preserving the pillars.
export function smoothDolphinGlass(doc,scene){
 const {center,unit}=detailFrame(doc,scene);
 for(const node of doc.getRoot().listNodes())for(const p of node.getMesh()?.listPrimitives()??[]){
  if(!['Piano','BlackGlass'].includes(p.getMaterial()?.getName()))continue;
  const world=new T.Matrix4().fromArray(node.getWorldMatrix());
  const toWorld=new T.Matrix3().getNormalMatrix(world),toLocal=toWorld.clone().invert();
  const pos=p.getAttribute('POSITION'),normals=p.getAttribute('NORMAL');
  for(let i=0;i<pos.getCount();i++){
   const point=new T.Vector3(...pos.getElement(i,[])).applyMatrix4(world).sub(center).divideScalar(unit);
   const {x,y,z}=point;
   if(x<70 || x>311 || Math.abs(z)>176 || y<58 || y>165)continue;
   const n=new T.Vector3(...normals.getElement(i,[])).applyMatrix3(toWorld).normalize();
   const target=new T.Vector3(.29+.00082*x,1,.0013*z).normalize();
   if(n.dot(target)<.75)continue;
   normals.setElement(i,target.applyMatrix3(toLocal).normalize().toArray());
  }
 }
}
