import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {detailFrame} from './catalog-details.mjs';

// Project panel gaps and fittings onto the actual coachwork. Coordinates
// are thousandths of car length. On the tail, u is Z. On a side it is X.
// For a horizontal deck, the two drawing coordinates are X and Z.
// Only use the inspected surface(s) so a badge cannot pull a seam outwards.
export function panelSurface(doc,scene,axis,sign,materials,minDepth){
 const {center,unit}=detailFrame(doc,scene),lateral=axis==='x'?'z':'x',up=axis==='y'?'z':'y';
 const triangles=[];
 for(const node of doc.getRoot().listNodes())for(const part of node.getMesh()?.listPrimitives()??[]){
  if(!materials.includes(part.getMaterial()?.getName()))continue;
  const world=new T.Matrix4().fromArray(node.getWorldMatrix());
  const pos=part.getAttribute('POSITION'),indices=part.getIndices().getArray();
  const points=Array.from({length:pos.getCount()},(_,i)=>{
   const p=new T.Vector3(...pos.getElement(i,[])).applyMatrix4(world).sub(center).divideScalar(unit);
   return new T.Vector3(p[lateral],p[up],p[axis]*sign);
  });
  for(let j=0;j<indices.length;j+=3){
   const a=points[indices[j]],b=points[indices[j+1]],c=points[indices[j+2]];
   if(Math.max(a.z,b.z,c.z)<minDepth)continue;
   const det=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
   if(Math.abs(det)<1e-8)continue;
   triangles.push({a,b,c,det,left:Math.min(a.x,b.x,c.x),right:Math.max(a.x,b.x,c.x),
    bottom:Math.min(a.y,b.y,c.y),top:Math.max(a.y,b.y,c.y)});
  }
 }
 function point(u,y,offset=0){
  let depth=-Infinity;
  for(const t of triangles){
   if(u<t.left || u>t.right || y<t.bottom || y>t.top)continue;
   const {a,b,c,det}=t;
   const s=((b.y-c.y)*(u-c.x)+(c.x-b.x)*(y-c.y))/det;
   const w=((c.y-a.y)*(u-c.x)+(a.x-c.x)*(y-c.y))/det;
   if(s< -1e-6 || w< -1e-6 || s+w>1.000001)continue;
   depth=Math.max(depth,s*a.z+w*b.z+(1-s-w)*c.z);
  }
  if(depth<minDepth)throw Error(`Missing panel at ${axis} ${u},${y} on ${materials.join(',')}`);
  const p=new T.Vector3();
  p[axis]=sign*(depth+offset);
  p[lateral]=u;
  p[up]=y;
  return p;
 }
 // Narrow jambs need to follow the curve around both corners. Sample
 // both edges of a strip rather than placing a flat decal over the panel.
 function line(path,width=2.3,offset=.77){
  const xyz=[],idx=[];
  for(let j=1;j<path.length;j++){
   const [u,y]=path[j-1],du=path[j][0]-u,dy=path[j][1]-y;
   const len=Math.hypot(du,dy),steps=Math.ceil(len/7),scale=width/(2*len);
   for(let k=0;k<=steps;k++){
    const x=u+du*k/steps,h=y+dy*k/steps,i=xyz.length/3;
    xyz.push(...point(x-dy*scale,h+du*scale,offset),...point(x+dy*scale,h-du*scale,offset));
    if(k)idx.push(i-2,i-1,i,i,i-1,i+1);
   }
  }
  return new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(xyz,3)).setIndex(idx);
 }
 function block(u,y,w,h,d,offset=d*.18,radius=1.2){
  const p=point(u,y,offset);
  const box=new RoundedBoxGeometry(w,h,d,1,radius);
  if(axis==='x')box.rotateY(Math.PI/2);
  if(axis==='y')box.rotateX(Math.PI/2);
  return box.translate(...p);
 }
 return {point,line,block};
}

// Panel lines and hinges are separate from the paintable body, including
// the small plate and pin on each side of a split cargo door.
export function cargoDoors(doc,scene,{paint,half,bottom,top,hinges,divider=0,glass=[]}){
 const {add}=detailFrame(doc,scene);
 const door=panelSurface(doc,scene,'x',-1,[paint,...glass],410);
 const gap=[door.line([[divider,bottom],[divider,top]],2.65)];
 const radius=12;
 const path=[[-half,bottom],[-half,top-radius],[-half+4,top-4],[-half+radius,top],
  [half-radius,top],[half-4,top-4],[half,top-radius],[half,bottom],[-half,bottom]];
 gap.push(door.line(path,1.95));
 const plates=[],pins=[];
 for(const y of hinges)for(const side of [-1,1]){
  const x=side*half;
  plates.push(door.block(x-side*6,y,15,9,4),door.block(x+side*6,y,9,10,5));
  const p=door.point(x,y,3);
  pins.push(new T.CylinderGeometry(2.8,2.8,13,10).translate(...p));
 }
 add('CarTown_DoorGap',gap,[.019,.024,.03],.07,.62);
 add('CarTown_Hinge',plates,[.097,.114,.134],.54,.37);
 add('CarTown_HingePin',pins,[.31,.345,.386],.71,.35);
}

// Follow a slanted rectangular lens. Each reflector has a central bulb
// and a ring set behind the prismatic stripes of the clear cover.
export function rectangularLights(doc,scene,{material,center,y,r,span,min}){
 const {add}=detailFrame(doc,scene);
 const face=panelSurface(doc,scene,'x',1,[material],min);
 const lines=[],rings=[],bulbs=[];
 for(const side of [-1,1]){
  const z=side*center;
  const loop=Array.from({length:27},(_,i)=>{
   const a=Math.PI*i/13;
   return [z+1.18*r*Math.cos(a),y+r*Math.sin(a)];
  });
  rings.push(face.line(loop,2.7,1.06));
  for(let i=-4;i<=4;i++){
   const u=z+i*span/4;
   lines.push(face.line([[u,y-r-1],[u,y+r+1]],.92,1.98));
  }
  bulbs.push(new T.SphereGeometry(r*.43,16,8).scale(.67,1,1).translate(...face.point(z,y,1.38)));
 }
 add('CarTown_LensRibs',lines,[.379,.477,.567],.4,.22);
 add('CarTown_Reflector',rings,[.111,.146,.197],.6,.26);
 add('CarTown_Bulb',bulbs,[.567,.648,.732],.54,.21);
}

// Some doors are a fan of long triangles from a small handle recess
// to a distant sill. Use the slope of the measured side profile rather
// than propagating the handle normals across the entire door. A point
// on the shoulder gradually transitions to the original roof shading.
export function sideProfile(doc,scene,paint,{start,end,bottom,belt,half,peak,curve,arch=0,flare=0}){
 const {center,unit}=detailFrame(doc,scene),{smoothstep}=T.MathUtils;
 for(const node of doc.getRoot().listNodes())for(const p of node.getMesh()?.listPrimitives()??[]){
  if(p.getMaterial()?.getName()!==paint)continue;
  const world=new T.Matrix4().fromArray(node.getWorldMatrix());
  const out=new T.Matrix3().getNormalMatrix(world),back=out.clone().invert();
  const pos=p.getAttribute('POSITION'),normal=p.getAttribute('NORMAL');
  for(let i=0;i<pos.getCount();i++){
   const {x,y,z}=new T.Vector3(...pos.getElement(i,[])).applyMatrix4(world).sub(center).divideScalar(unit);
   const side=Math.sign(z),n=new T.Vector3(...normal.getElement(i,[])).applyNormalMatrix(out);
   // Reverse-wound triangles need the same shading after the renderer
   // flips the normal when looking at their back face.
   const sign=Math.sign(n.z*side);
   const weight=smoothstep(x,start,start+55)*(1-smoothstep(x,end-55,end))
    *smoothstep(y,bottom,bottom+20)*(1-smoothstep(y,belt,belt+16))
    *smoothstep(Math.abs(z),half-25,half-10)*smoothstep(Math.abs(n.z),.53,.87);
   if(!weight)continue;
   const dx=Math.abs(x)-arch;
   const u=flare*dx*Math.exp(-((dx/84)**2));
   const v=(y-peak)*curve*(y<peak ? .47 : 1);
   const target=new T.Vector3(Math.sign(x)*u+.000088*x,v,side).normalize();
   n.lerp(target.multiplyScalar(sign),weight).applyNormalMatrix(back);
   normal.setElement(i,n.toArray());
  }
 }
}
