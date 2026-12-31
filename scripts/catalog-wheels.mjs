import {Accessor} from '@gltf-transform/core';
import * as T from 'three';

// Original game wheel designs, fitted to the installed tires. Each section
// gives distance from the hub, half-width, sweep angle and face depth.
// Radial dimensions are fractions of the rim radius, depth uses tire radius.
const graphite=[.095,.115,.145],silver=[.39,.44,.5],satin=[.24,.27,.31];
const designs={
 CAR30:{backplate:true,count:5,metal:[.036,.051,.076],machined:true,cap:[.012,.138,.31],lip:.06,
  blade:[[.2,.102,0,.243],[.44,.147,.106,.266],[.74,.166,.222,.308],[.953,.216,.286,.292]]},
 CAR60:{count:10,metal:satin,lip:.099,cap:[.4,.017,.014],
  blade:[[.205,.052,0,.24],[.47,.041,0,.277],[.915,.055,0,.288]]},
 CAR120:{backplate:true,count:5,metal:graphite,fork:.245,lip:.094,
  blade:[[.2,.061,0,.252],[.52,.071,0,.282],[.92,.072,0,.29]]},
 CAR149:{backplate:true,count:5,metal:[.038,.048,.062],machined:true,cap:[.32,.075,.019],lip:.062,
  blade:[[.2,.089,0,.255],[.47,.122,.08,.285],[.74,.21,.165,.302],[.938,.24,.19,.296]]},
 CAR160:{backplate:true,count:5,metal:graphite,machined:true,fork:.285,
  blade:[[.2,.055,0,.24],[.53,.057,-.095,.282],[.92,.085,-.16,.293]]},
 CAR165:{backplate:true,count:8,metal:satin,bolts:4,lip:.112,
  blade:[[.19,.071,0,.252],[.57,.051,.07,.29],[.914,.062,.17,.288]]},
 CAR222:{backplate:true,count:7,metal:silver,lip:.085,
  blade:[[.195,.078,0,.253],[.51,.074,0,.301],[.93,.128,0,.289]]},
 CAR267:{backplate:true,count:5,metal:[.05,.065,.09],machined:true,cap:[.012,.057,.13],
  blade:[[.2,.108,0,.255],[.45,.12,-.04,.284],[.78,.095,-.023,.295],[.935,.143,.012,.29]]},
 CAR305:{backplate:true,count:5,metal:satin,lip:.105,
  blade:[[.204,.11,0,.247],[.55,.155,0,.268],[.925,.17,0,.302]]},
 CAR306:{backplate:true,count:10,metal:graphite,machined:true,fork:.132,
  blade:[[.204,.027,0,.244],[.565,.024,0,.277],[.937,.044,0,.293]]},
 CAR333:{backplate:true,count:7,metal:[.18,.211,.26],fork:.19,cap:[.018,.08,.049],
  blade:[[.201,.04,0,.251],[.54,.036,.038,.292],[.94,.062,.095,.29]]},
 CAR85:{count:5,metal:satin,blade:[[.19,.12,0,.25],[.54,.105,.08,.29],[.95,.15,.12,.285]]},
 CAR98:{count:10,metal:[.76,.73,.63],paint:true,bolts:4,
  blade:[[.23,.064,0,.264],[.6,.048,0,.295],[.96,.056,0,.288]]},
 CAR99:{count:5,metal:silver,blade:[[.22,.154,0,.26],[.53,.122,0,.302],[.93,.082,0,.28]]},
 CAR65:{count:9,metal:graphite,bolts:0,cap:[.66,.32,.04],
  blade:[[.18,.075,0,.255],[.58,.041,.055,.287],[.96,.057,.16,.298]]},
 CAR26:{count:5,metal:satin,backplate:true,fork:.21,blade:[[.18,.071,0,.235],[.54,.042,.09,.277],[.96,.047,.12,.301]]},
 CAR140:{count:5,metal:silver,cap:[.93,.53,.018],lip:.15,
  blade:[[.19,.163,0,.24],[.48,.104,0,.267],[.91,.093,0,.249]]},
 CAR216:{count:5,metal:[.48,.53,.57],paint:true,
  blade:[[.2,.129,0,.281],[.62,.214,.12,.303],[.95,.277,.19,.295]]},
 CAR217:{count:10,metal:graphite,blade:[[.21,.051,0,.237],[.47,.039,0,.271],[.97,.065,0,.294]]},
 CAR219:{count:6,metal:[.19,.23,.29],fork:.127,cap:[.02,.077,.15],
  blade:[[.19,.095,0,.247],[.56,.069,-.07,.284],[.95,.05,-.11,.293]]},
};

export const catalogWheelIds=Object.keys(designs);

// In these exports all four wheels share one mesh. Measure each tire
// separately, including staggered front/rear diameters and widths.
function tireSeats(rubber){
 const pos=rubber.getAttribute('POSITION');
 const corners=Array.from({length:4},()=>[]);
 for(let i=0;i<pos.getCount();i++){
  const v=new T.Vector3().fromArray(pos.getElement(i,[]));
  corners[(v.x>0?2:0)+(v.z>0?1:0)].push(v);
 }
 return corners.map(points=>{
  const box=new T.Box3().setFromPoints(points),center=box.getCenter(new T.Vector3());
  const size=box.getSize(new T.Vector3()),radius=size.y/2;
  const opening=Math.min(...points.map(p=>Math.hypot(p.x-center.x,p.y-center.y)));
  if(!radius || Math.abs(size.x-size.y)>.01*radius || opening<.6*radius || opening>.75*radius)
   throw Error('Unexpected catalog tire profile');
  return {center,rim:opening+.045*radius,depth:size.z/.608};
 });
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
 // Close the gap between the disc and barrel on cars with an open wheel well.
 if(design.backplate)ring(barrel,[[.68,-.035],[inner+.01,-.035]]);
 ring(trim,[[inner-.014,.22],[inner-.014,.28],[inner,.304],[.974,.314],[1,.306],[1,.268]]);
 ring(spokes,[[.09,.296],[.222,.296],[.26,.269],[.26,.178],[.09,.178]],28);
 ring(cap,[[0,.32],[.096,.32],[.114,.307],[.114,.28]],24);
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
 const surfaces={spokes:surface(),barrel:surface(),trim:surface(),cap:surface()};
 for(const seat of tireSeats(rubber))buildFace(seat,design,surfaces);
 // Keep the rubber, sidewalls, disc, caliper and liner in their source positions.
 for(const p of mesh.listPrimitives()){
  const material=p.getMaterial();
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
