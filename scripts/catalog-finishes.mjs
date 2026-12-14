import {Accessor, getBounds} from '@gltf-transform/core';
import * as T from 'three';

// Linear RGB. Only named surfaces inspected on each source are changed.
export const repairs = {
 CAR30: 'Smoothed the i8 body normals and restored dark glazing in place of opaque white glazing.',
 CAR140: 'Restored satin alloy shading on the five-spoke GTO rims.',
 CAR152: 'Reduced the green tint of the Lancer glass to retain a view of the interior.',
 CAR182: 'Separated the X5 glazing, pearl paint and wheel finishes.',
 CAR214: 'Added fitted game glazing to the open Forester window frames and toned the silver wheels.',
 CAR238: 'Adjusted X1 glass tint and alloy reflections.',
 CAR277: 'Separated Frontier glazing, alloy, rubber and step finishes.',
};

function finish(root,name,rgb,roughness,metalness,alpha=1){
 const material=root.listMaterials().find(m=>m.getName()===name);
 if(!material)throw Error('Missing inspected surface '+name);
 material.setBaseColorFactor([...rgb,alpha]).setRoughnessFactor(roughness).setMetallicFactor(metalness);
 if(alpha<1)material.setAlphaMode('BLEND').setDoubleSided(true);
 return material;
}

// Smooth triangles within each curved panel, without welding across trim seams.
function smoothPanels(root){
 for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives()){
  if(!['Material.002','Material.011','Material.014'].includes(p.getMaterial()?.getName()))continue;
  const pos=p.getAttribute('POSITION'),normal=p.getAttribute('NORMAL');
  const groups=new Map();
  for(let i=0;i<pos.getCount();i++){
   const key=pos.getElement(i,[]).join(',');
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push([i,new T.Vector3().fromArray(normal.getElement(i,[])).normalize()]);
  }
  const limit=Math.cos(Math.PI/5);
  for(const group of groups.values())for(const [i,n] of group){
   const sum=new T.Vector3();
   for(const [,other] of group)if(n.dot(other)>limit)sum.add(other);
   if(sum.lengthSq())normal.setElement(i,sum.normalize().toArray());
  }
 }
}

// CAR214 has a sunroof but lacks the glass between its window pillars. The
// frame measurements below are in the source scene's normalized XYZ coordinates.
function fitForesterGlass(doc,scene){
 const root=doc.getRoot(),{min,max}=getBounds(scene),buffer=root.listBuffers()[0];
 const glass=doc.createMaterial('Forester_window_glass').setDoubleSided(true)
  .setBaseColorFactor([.021,.045,.062,.61]).setAlphaMode('BLEND').setRoughnessFactor(.15).setMetallicFactor(.16);
 const mesh=doc.createMesh('Forester glazing');
 function pane(rows){
  const geometry=new T.BufferGeometry(),points=[],indices=[],width=rows[0].length;
  for(const row of rows)for(const vertex of row)points.push(...vertex.map((x,i)=>min[i]+x*(max[i]-min[i])));
  for(let y=0;y<rows.length-1;y++)for(let x=0;x<width-1;x++){
   const a=y*width+x;
   indices.push(a,a+1,a+width,a+1,a+width+1,a+width);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const primitive=doc.createPrimitive().setMaterial(glass);
  for(const key of ['position','normal'])primitive.setAttribute(key.toUpperCase(),doc.createAccessor()
   .setType(Accessor.Type.VEC3).setArray(geometry.getAttribute(key).array).setBuffer(buffer));
  primitive.setIndices(doc.createAccessor().setType(Accessor.Type.SCALAR).setArray(new Uint16Array(indices)).setBuffer(buffer));
  mesh.addPrimitive(primitive);geometry.dispose();
 }
 pane([
  [[.321,.611,.154],[.293,.602,.312],[.278,.6,.5],[.293,.602,.688],[.321,.611,.846]],
  [[.369,.726,.18],[.348,.73,.33],[.338,.733,.5],[.348,.73,.67],[.369,.726,.82]],
  [[.427,.831,.207],[.408,.844,.347],[.402,.848,.5],[.408,.844,.653],[.427,.831,.793]],
 ]);
 for(const left of [true,false]){
  const edge=(x,y,z)=>[x,y,left?z:1-z];
  pane([
   [edge(.339,.613,.134),edge(.558,.61,.137),edge(.752,.623,.141),edge(.931,.633,.151)],
   [edge(.389,.736,.158),edge(.558,.738,.155),edge(.744,.74,.16),edge(.9,.74,.167)],
   [edge(.443,.833,.189),edge(.558,.84,.187),edge(.743,.841,.19),edge(.869,.832,.198)],
  ]);
 }
 pane([
  [[.951,.627,.177],[.963,.626,.5],[.951,.627,.823]],
  [[.899,.833,.21],[.914,.845,.5],[.899,.833,.79]],
 ]);
 scene.addChild(doc.createNode('Forester glazing').setMesh(mesh));
}

export function repairSurfaces(id,doc,scene){
 const root=doc.getRoot();
 switch(id){
  case 'CAR30':
   smoothPanels(root);
   finish(root,'Material.011',[.012,.023,.033],.14,.16);
   finish(root,'Material.014',[.023,.035,.048],.19,.18);
   finish(root,'Material.002',[.19,.21,.235],.28,.45);
   finish(root,'Material.021',[.012,.014,.016],.8,0);
   break;
  case 'CAR140':
   finish(root,'Gto84fenderr1Mtl',[.255,.27,.295],.29,.68);
   break;
  case 'CAR152':
   finish(root,'windows',[.022,.045,.046],.16,.1,.58);
   break;
  case 'CAR182':
   finish(root,'Windows',[.025,.044,.055],.14,.1,.68);
   finish(root,'Marina_Bay_Blue_Metallic',[.68,.725,.79],.28,.32);
   finish(root,'Rims1',[.18,.205,.22],.3,.72);
   break;
  case 'CAR214':
   fitForesterGlass(doc,scene);
   finish(root,'0131_Silver',[.29,.32,.35],.3,.65);
   break;
  case 'CAR238':
   finish(root,'Material_0',[.54,.022,.013],.27,.32);
   finish(root,'Material_8',[.025,.046,.061],.14,.12,.66);
   finish(root,'Material_1',[.255,.285,.315],.28,.64);
   break;
  case 'CAR277':
   finish(root,'Glass1',[.018,.037,.054],.16,.12,.62);
   finish(root,'material',[.21,.235,.25],.34,.7);
   for(const name of ['mat97','mat98','mat101','mat102','mat105','mat106','mat109','mat110'])finish(root,name,[.012,.014,.016],.79,0);
   for(let n=43;n<=50;n++)finish(root,'mat'+n,[.27,.29,.32],.32,.68);
   break;
 }
}
