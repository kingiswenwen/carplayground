import {Accessor} from '@gltf-transform/core';
import {compactPrimitive} from '@gltf-transform/functions';
import {keepCompleteComponents} from './catalog-surfaces.mjs';
import * as T from 'three';
import {designs,graphite,silver,satin} from './catalog-wheel-designs.mjs';

export const catalogWheelIds=Object.keys(designs);

// In these exports all four wheels share one mesh. Measure each tire
// separately, including staggered front/rear diameters and widths.
function corner(v){return (v.x>0?2:0)+(v.z>0?1:0);}

function tireSeats(rubber,{tread,tall}){
 const pos=rubber.getAttribute('POSITION');
 const corners=Array.from({length:4},()=>[]);
 for(let i=0;i<pos.getCount();i++){
  const v=new T.Vector3().fromArray(pos.getElement(i,[]));
  corners[corner(v)].push(v);
 }
 return corners.map(points=>{
  const box=new T.Box3().setFromPoints(points),center=box.getCenter(new T.Vector3());
  const size=box.getSize(new T.Vector3()),radius=size.y/2;
  const opening=Math.min(...points.map(p=>Math.hypot(p.x-center.x,p.y-center.y)));
  const tolerance=tread ? .08 : .01,bead=tread ? .54 : tall ? .56 : .6;
  if(!radius || Math.abs(size.x-size.y)>tolerance*radius || opening<bead*radius || opening>.75*radius)
   throw Error('Unexpected catalog tire profile');
  return {center,rim:opening+.045*radius,depth:size.z/.608};
 });
}

// On these exports the old face, caliper and rotor share one primitive.
// Keep complete components behind the hub, removing only the rim shell.
function retainBrakes(part,seats){
 const pos=part.getAttribute('POSITION'),index=part.getIndices(),tri=index.getArray();
 const keep=Array.from({length:pos.getCount()},(_,i)=>{
  const v=new T.Vector3(...pos.getElement(i,[])),{center,depth}=seats[corner(v)];
  return (v.z-center.z)*Math.sign(center.z)<.175*depth;
 });
 keepCompleteComponents(keep,tri);
 const brakes=tri.filter(i=>keep[i]);
 if(!brakes.length || brakes.length===tri.length)throw Error('Unexpected brake and rim layout');
 part.setIndices(index.clone().setArray(brakes));
 compactPrimitive(part);
 if(index.listParents().length===1)index.dispose();
}

// The Ram's flared bed was exported with the track of a single rear tire.
// Local +X is the rear axle. Move the whole assembly, including the caliper,
// once per distinct buffer, then fit the inner tires to the same tread radius.
function fitDualTires(mesh,rubber){
 const positions=new Set(mesh.listPrimitives().map(p=>p.getAttribute('POSITION')));
 for(const pos of positions)for(let i=0;i<pos.getCount();i++){
  const [x,y,z]=pos.getElement(i,[]);
  if(x>0)pos.setElement(i,[x,y,z+Math.sign(z)*.027]);
 }
 const source=rubber.getAttribute('POSITION'),tri=rubber.getIndices();
 const rear=tri.getArray().filter(i=>source.getElement(i,[])[0]>0);
 if(!rear.length || rear.length%3)throw Error('Unexpected rear tread layout');
 const inner=rubber.clone().setIndices(tri.clone().setArray(rear))
  .setMaterial(rubber.getMaterial().clone().setName('CarTown_TwinTire'));
 compactPrimitive(inner);
 const pos=inner.getAttribute('POSITION');
 for(let i=0;i<pos.getCount();i++){
  const [x,y,z]=pos.getElement(i,[]);
  // Leave a gap of 0.006 between adjacent sidewalls.
  pos.setElement(i,[x,y,z-Math.sign(z)*.107]);
 }
 mesh.addPrimitive(inner);
}

function surface(){return {xyz:[],indices:[]};}

function buildFace({center,rim,depth},design,{spokes,barrel,trim,cap}){
 const side=Math.sign(center.z);
 // A strip runs from hub to edge. Mirror the winding on the far side.
 function strip(target,rows,closed=false,skipEdge=-1){
  const base=target.xyz.length/3,width=rows[0].length;
  for(const row of rows)for(const [x,y,z] of row)
   target.xyz.push(center.x+x*rim,center.y+y*rim,center.z+side*z*depth);
  for(let j=1;j<rows.length;j++)for(let k=0;k<(closed?width:width-1);k++){
   if(k===skipEdge)continue;
   const a=base+(j-1)*width+k,b=base+(j-1)*width+(k+1)%width;
   if(side>0)target.indices.push(a,a+width,b,b,a+width,b+width);
   else target.indices.push(a,b,a+width,b,b+width,a+width);
  }
 }
 function ring(target,profile,segments=40,x=0,y=0){
  // A solid center needs a triangle fan, not a ring of coincident vertices.
  if(profile[0][0]===0){
   const base=target.xyz.length/3;
   target.xyz.push(center.x+x*rim,center.y+y*rim,center.z+side*profile[0][1]*depth);
   for(let i=0;i<segments;i++){
    const a=base+1+i,b=base+1+(i+1)%segments;
    if(side>0)target.indices.push(base,a,b);
    else target.indices.push(base,b,a);
   }
   profile=profile.slice(1);
  }
  strip(target,profile.map(([r,z])=>Array.from({length:segments},(_,i)=>{
   const a=2*Math.PI*i/segments;
   return [x+r*Math.cos(a),y+r*Math.sin(a),z];
  })),true);
 }
 const inner=1-(design.lip??.075);
 ring(barrel,[[inner,-.235],[inner,.22],[inner,.285],[1,.285],[1,-.235]]);
 if(design.dually && center.x>0){
  // Inner barrel and hub span the two rims without a second outward face.
  ring(barrel,[[0,-.862],[.63,-.862],[.84,-.905],[1,-.905],[1,-.22]]);
 }
 // Close the gap between the disc and barrel on cars with an open wheel well.
 if(design.backplate)ring(barrel,[[.68,-.035],[inner+.01,-.035]]);
 ring(trim,[[inner-.014,.22],[inner-.014,.28],[inner,.304],[.974,.314],[1,.306],[1,.268]]);
 ring(spokes,[[.09,.296],[.222,.296],[.26,.269],[.26,.178],[.09,.178]],28);
 ring(cap,[[0,.32],[.096,.32],[.114,.307],[.114,.28]],24);
 if(design.dish){
  ring(spokes,[[.217,.276],[.299,.291],[.414,.295],[.486,.271],[.515,.23],[.505,.189]]);
  ring(spokes,[[.735,.205],[.756,.244],[.823,.272],[inner,.278],[inner+.012,.244]]);
 }
 if(design.hubcap){
  // A shallow stamped dome hides the wheel studs. Keep a narrow recess
  // between the central medallion and the bright outer ring.
  ring(trim,[[.105,.325],[.22,.332],[.345,.315],[.402,.293],[.419,.273],[.425,.248]]);
  ring(barrel,[[.11,.326],[.126,.331],[.134,.317]]);
 }
 const bolts=design.bolts??5;
 for(let i=0;i<bolts;i++){
  const a=(i+.5)*2*Math.PI/bolts,x=.172*Math.cos(a),y=.172*Math.sin(a);
  ring(barrel,[[.021,.304],[.037,.304],[.041,.289]],10,x,y);
  ring(trim,[[0,.315],[.024,.315],[.026,.293]],6,x,y);
 }
 for(let i=0;i<design.count;i++)for(const fork of design.fork?[-1,1]:[0]){
  const phase=Math.PI/2+2*Math.PI*i/design.count;
  const rows=design.blade.map(([r,w,sweep,z])=>{
   const angle=phase+sweep;
   const offset=fork*(w+.005+(design.fork??0)*(r-.18)**2);
   const c=Math.cos(angle),s=Math.sin(angle);
   return [[-w,z-.069],[-w,z-.018],[-.78*w,z],[.78*w,z],[w,z-.018],[w,z-.069]]
    .map(([t,h])=>[r*c-(t+offset)*s,r*s+(t+offset)*c,h]);
  });
  // On two-tone rims the flat face belongs to the bright trim. Keep its
  // edges coincident with the bevel without doubling the face underneath.
  if(design.machined){
   strip(spokes,rows,true,2);
   strip(trim,rows.map(row=>row.slice(2,4)));
  }else strip(spokes,rows,true);
 }
}

export function fitCatalogWheels(id,doc){
 const design=designs[id],root=doc.getRoot();
 const mesh=root.listNodes().find(n=>n.getName()==='Rear_Right_wheel')?.getMesh();
 const rubber=mesh?.listPrimitives().find(p=>p.getMaterial()?.getName()==='CarTown_Rubber');
 if(!design || !rubber)throw Error('Missing inspected wheel set '+id);
 if(design.dually)fitDualTires(mesh,rubber);
 const surfaces={spokes:surface(),barrel:surface(),trim:surface(),cap:surface()};
 const seats=tireSeats(rubber,design);
 for(const seat of seats)buildFace(seat,design,surfaces);
 // Keep the rubber, sidewalls, disc, caliper and liner in their source positions.
 for(const p of mesh.listPrimitives()){
  const material=p.getMaterial();
  if(design.tread && material.getName()==='CarTown_Steel')retainBrakes(p,seats);
  if(!/^CarTown_(Alloy|BlackChrome|Chrome|Shadow|Night)$/.test(material.getName()))continue;
  const fields=[...p.listAttributes(),p.getIndices()];
  p.dispose();
  for(const field of [...fields,material])if(field.listParents().length===1)field.dispose();
 }
 const buffer=root.listBuffers()[0];
 function add(name,{xyz,indices},color,rough,metal){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setIndex(indices);g.computeVertexNormals();
  const part=doc.createPrimitive().setMaterial(doc.createMaterial(name)
   .setBaseColorFactor([...color,1]).setMetallicFactor(metal).setRoughnessFactor(rough).setDoubleSided(true));
  // Use the existing normalized wheel coordinates and quantization.
  for(const [key,Type] of [['position',Int16Array],['normal',Int8Array]]){
   const a=g.getAttribute(key).array;
   if(a.some(v=>!Number.isFinite(v)||Math.abs(v)>1.0001))throw Error('Wheel outside quantization range');
   const scale=Type===Int16Array?32767:127;
   part.setAttribute(key.toUpperCase(),doc.createAccessor().setType(Accessor.Type.VEC3).setNormalized(true)
    .setBuffer(buffer).setArray(Type.from(a,v=>Math.round(v*scale))));
  }
  part.setIndices(doc.createAccessor().setType(Accessor.Type.SCALAR).setBuffer(buffer).setArray(new Uint16Array(indices)));
  mesh.addPrimitive(part);
  g.dispose();
 }
 add('CarTown_Spokes',surfaces.spokes,design.metal,.29,design.paint ? .32 : .71);
 add('CarTown_Barrel',surfaces.barrel,[.044,.055,.073],.41,.57);
 add('CarTown_Rim',surfaces.trim,design.metal===graphite?satin:silver,.24,.77);
 add('CarTown_Cap',surfaces.cap,design.cap??[.022,.029,.04],.23,.29);
}
