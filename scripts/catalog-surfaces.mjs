import {compactPrimitive} from '@gltf-transform/functions';
import {getBounds} from '@gltf-transform/core';
import * as T from 'three';

export function finish(root,name,rgb,roughness,metalness,alpha=1){
 const material=root.listMaterials().find(m=>m.getName()===name);
 if(!material)throw Error('Missing inspected surface '+name);
 material.setBaseColorFactor([...rgb,alpha]).setRoughnessFactor(roughness).setMetallicFactor(metalness);
 if(alpha<1)material.setAlphaMode('BLEND').setDoubleSided(true);
 return material;
}

// Average adjacent, similarly facing normals without moving panel edges.
export function softenPanels(root,material,include){
 for(const mesh of root.listMeshes())for(const part of mesh.listPrimitives()){
  if(part.getMaterial()?.getName()!==material)continue;
  const pos=part.getAttribute('POSITION'),normal=part.getAttribute('NORMAL');
  const normals=Array.from({length:pos.getCount()},(_,i)=>new T.Vector3().fromArray(normal.getElement(i,[])).normalize());
  const links=normals.map(()=>new Set());
  const indices=part.getIndices().getArray();
  for(let i=0;i<indices.length;i+=3){
   for(let j=0;j<3;j++){
    const a=indices[i+j],b=indices[i+(j+1)%3];
    if(normals[a].dot(normals[b])>.87){links[a].add(b);links[b].add(a);}
   }
  }
  let pass=normals;
  for(let step=0;step<6;step++){
   pass=pass.map((v,i)=>{
    if(!links[i].size)return v;
    const sum=v.clone().multiplyScalar(links[i].size);
    for(const j of links[i])sum.add(pass[j]);
    return sum.normalize();
   });
  }
  for(let i=0;i<pass.length;i++){
   if(!include(normals[i],pos.getElement(i,[]),part))continue;
   normal.setElement(i,pass[i].toArray());
  }
 }
}

// Weight by triangle area so narrow bevels do not dominate broad panels.
export function weightNormals(root, material, include=()=>true){
 for(const mesh of root.listMeshes())for(const part of mesh.listPrimitives()){
  if(part.getMode()!==4 || part.getMaterial()?.getName()!==material)continue;
  const pos=part.getAttribute('POSITION'),normal=part.getAttribute('NORMAL');
  const geo=new T.BufferGeometry();
  const xyz=new Float32Array(pos.getCount()*3);
  for(let i=0;i<pos.getCount();i++)xyz.set(pos.getElement(i,[]),i*3);
  geo.setAttribute('position',new T.BufferAttribute(xyz,3));
  geo.setIndex(new T.BufferAttribute(part.getIndices().getArray(),1));
  geo.computeVertexNormals();
  for(let i=0;i<pos.getCount();i++){
   const v=new T.Vector3().fromBufferAttribute(geo.getAttribute('normal'),i);
   if(v.lengthSq() && include(v,part,i))normal.setElement(i,v.toArray());
  }
  geo.dispose();
 }
}

export function keepCompleteComponents(chosen,tri){
 // A selection box can cross unrelated trim. Exclude the entire
 // connected component if any of its vertices lie outside the box.
 const links=chosen.map(()=>[]);
 for(let i=0;i<tri.length;i+=3){
  const [a,b,c]=tri.subarray(i,i+3);
  links[a].push(b,c);links[b].push(a,c);links[c].push(a,b);
 }
 const pending=[];
 for(let i=0;i<chosen.length;i++)if(!chosen[i])pending.push(i);
 while(pending.length){
  for(const j of links[pending.pop()])if(chosen[j]){chosen[j]=false;pending.push(j);}
 }
 return links;
}

// Classify in scene coordinates relative to the car length. Only split
// along measured gaps, never through a triangle or across a shared edge.
export function splitFinish(doc,scene,name,select,material,wholeParts=false,minArea=0){
 const {min,max}=getBounds(scene);
 const center=new T.Vector3().fromArray(min).lerp(new T.Vector3().fromArray(max),.5);
 const length=Math.max(max[0]-min[0],max[2]-min[2]);
 let selectedCount=0,originalCount=0;
 for(const node of doc.getRoot().listNodes()){
  const mesh=node.getMesh();
  for(const part of mesh?.listPrimitives()??[]){
   if(part.getMaterial()?.getName()!==name)continue;
   const world=new T.Matrix4().fromArray(node.getWorldMatrix());
   const pos=part.getAttribute('POSITION');
   const point=i=>new T.Vector3().fromArray(pos.getElement(i,[])).applyMatrix4(world).sub(center).divideScalar(length);
   const chosen=Array.from({length:pos.getCount()},(_,i)=>select(point(i)));
   const index=part.getIndices(),tri=index.getArray(),selected=[],original=[];
   if(wholeParts || minArea){
    const links=keepCompleteComponents(chosen,tri);
    // Thin seals can share both a texture and a bounding box with a pane.
    // Accumulate each triangle once in units of squared car length.
    if(minArea){
     const area=new Float64Array(pos.getCount()),seen=new Set();
     for(let i=0;i<tri.length;i+=3){
      const a=tri[i];
      if(chosen[a])area[a]+=new T.Triangle(point(a),point(tri[i+1]),point(tri[i+2])).getArea();
     }
     for(const start of tri){
      if(!chosen[start] || seen.has(start))continue;
      const group=new Set([start]);
      let total=0;
      for(const i of group){
       seen.add(i);
       total+=area[i];
       for(const j of links[i])group.add(j);
      }
      if(total<minArea)for(const i of group)chosen[i]=false;
     }
    }
   }
   for(let i=0;i<tri.length;i+=3){
    const a=tri[i],b=tri[i+1],c=tri[i+2];
    if(chosen[a]!==chosen[b] || chosen[a]!==chosen[c])throw Error('Unexpected material boundary: '+name);
    (chosen[a]?selected:original).push(a,b,c);
   }
   selectedCount+=selected.length;
   originalCount+=original.length;
   if(!selected.length)continue;
   if(!original.length){part.setMaterial(material);continue;}
   const subset=values=>index.clone().setArray(new tri.constructor(values));
   mesh.addPrimitive(part.clone().setMaterial(material).setIndices(subset(selected)));
   part.setIndices(subset(original));
   if(index.listParents().length===1)index.dispose();
  }
 }
 if(!selectedCount || !originalCount)throw Error('Missing material region: '+name);
}

// The cabin and lamps share a material on these exports. Leave the
// original texture and transmission properties on the lamp covers.
export function separateWindows(doc,scene,name,isWindow,opacity,wholeParts=false,minArea=0){
 const glass=doc.createMaterial('CarTown_Window').setDoubleSided(true).setAlphaMode('BLEND')
  .setBaseColorFactor([.022,.047,.075,opacity]).setRoughnessFactor(.18).setMetallicFactor(.09);
 splitFinish(doc,scene,name,isWindow,glass,wholeParts,minArea);
 return glass;
}

export function lampCover(doc,red=false){
 return doc.createMaterial(red?'CarTown_RedLens':'CarTown_ClearLens')
  .setBaseColorFactor(red?[.49,.006,.013,.76]:[.42,.57,.72,.29])
  .setAlphaMode('BLEND').setDoubleSided(true).setMetallicFactor(.12).setRoughnessFactor(.17);
}

// A source may put several unrelated surfaces on one shared material.
// Match whole mesh instances by name without recolouring the rest.
export function replaceSurface(root,name,match,material,expected){
 let count=0;
 for(const node of root.listNodes())for(const p of node.getMesh()?.listPrimitives()??[]){
  if(p.getMaterial()?.getName()!==name || !match(node))continue;
  p.setMaterial(material);
  count++;
 }
 if(count!==expected)throw Error(`Expected ${expected} instances of ${name}, got ${count}`);
}

// Remove only independent accessory meshes. Never discard their parent's
// other children or buffers referenced by a surviving mesh instance.
export function removeAccessory(root,match,expected){
 const nodes=root.listNodes().filter(n=>n.getMesh() && match(n));
 if(nodes.length!==expected || nodes.some(n=>n.listChildren().length))throw Error('Unexpected accessory layout');
 for(const node of nodes){
  const mesh=node.getMesh();
  node.dispose();
  if(mesh.listParents().length>1)continue;
  for(const part of mesh.listPrimitives()){
   const fields=[...part.listAttributes(),part.getIndices()];
   part.dispose();
   for(const field of fields)if(field?.listParents().length===1)field.dispose();
  }
  mesh.dispose();
 }
}

// When the exporter batches parts, find complete connected components
// within a measured region. Never cut through a triangle or a panel.
export function removeComponents(root,nodeName,within,expectedVertices,{anyVertex=false}={}){
 const node=root.listNodes().find(n=>n.getName()===nodeName);
 const parts=node?.getMesh()?.listPrimitives();
 if(parts?.length!==1)throw Error('Unexpected accessory mesh '+nodeName);
 const part=parts[0],pos=part.getAttribute('POSITION'),idx=part.getIndices(),tri=idx.getArray();
 const world=new T.Matrix4().fromArray(node.getWorldMatrix());
 const {min,max}=getBounds(root.listScenes()[0]);
 const unit=Math.max(max[0]-min[0],max[2]-min[2])/1000;
 const center=new T.Vector3(...min).lerp(new T.Vector3(...max),.5);
 const selected=Array.from({length:pos.getCount()},(_,i)=>
  within(new T.Vector3(...pos.getElement(i,[])).applyMatrix4(world).sub(center).divideScalar(unit)));
 if(anyVertex){
  // Keep the components lying entirely outside the region.
  const outside=selected.map(value=>!value);
  keepCompleteComponents(outside,tri);
  outside.forEach((value,i)=>{selected[i]=!value;});
 }else keepCompleteComponents(selected,tri);
 const remaining=tri.filter(i=>!selected[i]);
 const removed=new Set(tri.filter(i=>selected[i])).size;
 if(!remaining.length || removed!==expectedVertices)throw Error('Unexpected components on '+nodeName+': '+removed);
 part.setIndices(idx.clone().setArray(remaining));
 compactPrimitive(part);
 if(idx.listParents().length===1)idx.dispose();
}

// These exports contain back-to-back copies with opposite normals. Simplifying
// both copies independently makes one break through the other. Keep one
// triangle per matched pair and let the renderer shade its reverse side.
export function collapseBackfaces(part) {
 const position = part.getAttribute('POSITION');
 const indices = part.getIndices();
 if (!indices || part.getMode() !== 4) return;
 const points = new Map();
 const ids = Array.from({length: position.getCount()}, (_, i) => {
  const key = position.getElement(i, []).join(',');
  if (!points.has(key)) points.set(key, points.size);
  return points.get(key);
 });
 const pairs = new Map(), keep = [];
 const source = indices.getArray();
 for (let i = 0; i < source.length; i += 3) {
  const a = ids[source[i]], b = ids[source[i+1]], c = ids[source[i+2]];
  const key = [a,b,c].sort((x,y) => x-y).join(',');
  const sign = Math.sign((a-b)*(b-c)*(c-a));
  const other = pairs.get(key);
  if (other && sign && sign === -other.sign) {
   // Consistently choose the earlier authored vertex set, even after index reordering.
   const sum = j => source[j] + source[j+1] + source[j+2];
   if (sum(i) < sum(keep[other.slot])) keep[other.slot] = i;
   pairs.delete(key);
  } else {
   pairs.set(key, {slot: keep.length, sign});
   keep.push(i);
  }
 }
 if (keep.length * 3 === source.length) return;
 const out = new source.constructor(keep.length * 3);
 keep.forEach((i,j) => out.set(source.subarray(i,i+3), j*3));
 part.setIndices(indices.clone().setArray(out));
 if (indices.listParents().length === 1) indices.dispose();
 part.getMaterial().setDoubleSided(true);
}

// Some low-poly exports split every quad into an isolated island. Average
// the authored directions only at coincident positions and on the same side
// of a crease. This preserves UV splits and leaves the actual profile alone.
export function smoothIslands(root,name,limit=.82){
 for(const mesh of root.listMeshes())for(const part of mesh.listPrimitives()){
  if(part.getMode()!==4 || part.getMaterial()?.getName()!==name)continue;
  const pos=part.getAttribute('POSITION'),normal=part.getAttribute('NORMAL');
  const groups=new Map();
  for(let i=0;i<pos.getCount();i++){
   const key=pos.getElement(i,[]).join(',');
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push([i,new T.Vector3(...normal.getElement(i,[])).normalize()]);
  }
  for(const group of groups.values()){
   if(group.length<2)continue;
   for(const [i,n] of group){
    const sum=new T.Vector3();
    for(const [,other] of group)if(n.dot(other)>limit)sum.add(other);
    if(sum.lengthSq())normal.setElement(i,sum.normalize().toArray());
   }
  }
 }
}
