import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {compactPrimitive} from '@gltf-transform/functions';
import {detailFrame} from './catalog-details.mjs';
import {panelSurface,sideProfile} from './catalog-panels.mjs';
import {finish,keepCompleteComponents,smoothIslands,softenPanels,splitFinish} from './catalog-surfaces.mjs';

// Work on the original studio shells. The four separately posed wheel
// nodes, paint selection and switchable Headlight material remain intact.
const studioModels={
 CAR279:[miniEV,'Changed the front apron to graphite and fitted rectangular lamps with ribbed optics.'],
 CAR280:[yep,'Removed the redundant pane dividers and fitted a slatted grille and side reflectors.'],
 CAR281:[seagull,'Blended the fenders, detailed the triangular lamp optics and fitted intake vanes.'],
 CAR282:[su7,'Shaped teardrop lamp pockets on the hood, fitted twin projectors and softened the roof reflections.'],
 CAR283:[mega,'Smoothed the roof and glass transitions and detailed the low-mounted lamps.'],
 CAR284:[u8,'Fitted paired grille elements at the edges of the upper light bars and reworked the corner lamps.'],
 CAR285:[tank,'Fitted three grille bars and concentric headlight trim.'],
 CAR286:[ora,'Recessed the projecting headlights, fitted inner optics and softened the curved fenders.'],
 CAR287:[h9,'Fitted the two-tone hood, grille surround and center stripe and added segmented rear lamps.'],
 CAR288:[et5,'Smoothed the roof and rear quarters, framed the lower lamps and detailed the rear light bar.'],
 CAR289:[p7,'Fitted paired lower projector lenses and divided the running lights from the main beams.'],
 CAR290:[zeekr,'Detailed the split lamps and vertical hood lights and refined the front shoulders.'],
 CAR291:[cyberster,'Outlined both directional rear lights and fitted a pair of cabin wind deflectors.'],
 CAR292:[fortwo,'Fitted curved roof rails and pillar caps and detailed both headlamps.'],
 CAR293:[cybertruck,'Detailed the stainless door reveals and lower light optics without rounding the angular body.'],
 CAR294:[buzz,'Restored the two-level headlamp optics and added side guides at the cargo doors.'],
 CAR295:[wrangler,'Fitted external hinge hardware and concentric headlamp trim and accented the grille slots.'],
 CAR296:[f150,'Added raised bed cleats, framed the stacked lamps and detailed the front grille.'],
 CAR297:[cruiser,'Reworked the spare wheel cover, headlamp optics and front grille.'],
 CAR298:[dmc,'Detailed the four lamps, grille and brushed door panels.'],
 CAR299:[mazda,'Fitted projector optics and concentric rear light rings, and softened the hatch shoulders.'],
 CAR300:[beetle,'Refined the curved fenders, headlight bezels and bumper guards.'],
 CAR301:[deuxChevaux,'Fitted hood ribs following the crown, detailed the free-standing lamps and softened the fenders.'],
 CAR302:[i3,'Fitted twin grille surrounds and angular running lights, and detailed the headlamp lenses.'],
 CAR303:[spectre,'Fitted vertical grille blades, divided the tail lamps and smoothed the door reflections.'],
 CAR304:[alphard,'Detailed the shield grille, corner lamps and sliding door guides.'],
};

export const studioRepairs=Object.fromEntries(Object.entries(studioModels).map(([id,[,note]])=>[id,note]));

const sides=[-1,1],graphite=[.015,.022,.033],satin=[.194,.243,.304],bright=[.389,.45,.518];
const clear=[.488,.593,.693],ruby=[.421,.005,.014],amber=[.827,.16,.009];
const box=(x,y,z,d,h,w,r=1)=>new RoundedBoxGeometry(d,h,w,1,r).translate(x,y,z);
const ring=(x,y,z,r,t)=>new T.TorusGeometry(r,t,7,32).rotateY(Math.PI/2).translate(x,y,z);

export function repairStudio(id,doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 const trim=(name,parts,color=satin,metal=.54,rough=.31)=>add('CarTown_'+name,parts,color,metal,rough);
 const pair=fn=>sides.flatMap(s=>fn(s));
 const face=(materials,min=355)=>panelSurface(doc,scene,'x',1,materials,min);
 const back=(materials,min=380)=>panelSurface(doc,scene,'x',-1,materials,min);
 const side=(s,materials,min=135)=>panelSurface(doc,scene,'z',s,materials,min);
 function flank(half,peak,belt,arch){
  smoothIslands(root,'Paint',.81);
  sideProfile(doc,scene,'Paint',{start:-444,end:428,bottom:-122,belt,half,peak,curve:.005,arch,flare:.0018});
 }
 // Each emitter follows the depth and size of its own reflector recess.
 function lenses(centers){
  const rims=[],cores=[];
  for(const [x,y,z,r] of centers)for(const s of sides){
   rims.push(ring(x,y,s*z,r,Math.max(1,r*.16)));
   cores.push(new T.SphereGeometry(.72*r,14,8).scale(.41,1,1).translate(x,y,s*z));
  }
  trim('LensRing',rims,bright,.71,.22);
  trim('Projector',cores,clear,.4,.19);
 }
 studioModels[id][0]({root,doc,scene,trim,pair,face,back,side,flank,lenses});
}

// Never clip an imperfectly aligned panel at the boundary. Reject the
// edit if the measured set of complete source components changes.
function omit(doc,scene,test,expected){
 const shell=doc.getRoot().listNodes().find(n=>n.getName()==='shell');
 const world=new T.Matrix4().fromArray(shell.getWorldMatrix()),{center,unit}=detailFrame(doc,scene);
 let count=0;
 for(const part of shell.getMesh().listPrimitives()){
  const material=part.getMaterial().getName(),pos=part.getAttribute('POSITION'),index=part.getIndices(),tri=index.getArray();
  const chosen=Array.from({length:pos.getCount()},(_,i)=>{
   const p=new T.Vector3(...pos.getElement(i,[])).applyMatrix4(world).sub(center).divideScalar(unit);
   return test(material,p);
  });
  if(!chosen.some(Boolean))continue;
  keepCompleteComponents(chosen,tri);
  const remaining=tri.filter(i=>!chosen[i]);
  if(remaining.length===tri.length)continue;
  if(!remaining.length)throw Error('Would remove entire '+material);
  count+=(tri.length-remaining.length)/3;
  part.setIndices(index.clone().setArray(remaining));
  compactPrimitive(part);
  if(index.listParents().length===1)index.dispose();
 }
 if(count!==expected)throw Error('Unexpected studio detail count: '+count);
}

function miniEV({doc,scene,trim,pair}){
 splitFinish(doc,scene,'Ceramic',p=>p.x>.35 && p.y<.03,doc.createMaterial('CarTown_Fascia')
  .setBaseColorFactor([...graphite,1]).setRoughnessFactor(.36).setMetallicFactor(.31),true);
 omit(doc,scene,(m,p)=>['Light','Design','BlackChrome','Alloy'].includes(m) &&
  p.x>481 && Math.abs(p.z)>148 && Math.abs(p.z)<192 && p.y> -33 && p.y<2,4352);
 trim('LampPocket',pair(s=>box(488,-16,s*156,4,45,79,1.8)),graphite);
 trim('Lens',pair(s=>box(490,-16,s*156,3,35,69,1.4)),clear,.26,.19);
 trim('LensRibs',pair(s=>[-25,-18,-11,-4,3,10,17,24].map(z=>box(492,-16,s*(156+z),1.3,32,1.8))),satin);
}

function yep({doc,scene,trim,pair}){
 omit(doc,scene,(m,p)=>m==='Night' && p.x> -70 && p.x< -36 && p.y>50 && p.y<207 && Math.abs(p.z)>185,280);
 trim('Grille',pair(s=>[-22,-12,-2,8,18].map(y=>box(475,y,s*65,3,2.8,83))),[.069,.095,.123]);
 trim('Marker',pair(s=>box(475,-2,s*190,4,29,6)),amber,.16,.26);
}

function seagull({flank,trim,pair,lenses}){
 flank(216,-11,36,311);
 lenses([[492,-28,129,7.4],[481,-28,159,7.4]]);
 trim('Vane',pair(s=>[-94,-83,-72].map(y=>box(491,y,s*133,4,2.6,17))),satin);
}

// A teardrop is drawn on the sloping top surface, not on a vertical
// billboard. Subdivide each cross-section so the lamps follow the hood.
function su7({root,doc,scene,trim,pair,flank}){
 flank(191,-8,24,305);
 softenPanels(root,'Glass',n=>n.y>.65);
 const deck=panelSurface(doc,scene,'y',1,['Paint','Steel','Night','Headlight','BlackChrome'],-50);
 const outline=[[413,160],[422,144],[441,119],[457,107],[468,112],[465,133],[446,153],[425,162],[413,160]];
 const lights=[],rims=[],cores=[];
 for(const s of sides){
  const path=outline.map(([x,z])=>[x,z*s]);
  rims.push(deck.line(path,3.1,2.1));
  const center=[443,135*s],xyz=[],idx=[];
  for(let i=0;i<path.length-1;i++){
   const a=path[i],b=path[i+1],base=xyz.length/3;
   for(let j=0;j<=4;j++)for(const p of [a,b]){
    xyz.push(...deck.point(center[0]+j*(p[0]-center[0])/4,center[1]+j*(p[1]-center[1])/4,1.35));
   }
   idx.push(base,base+2,base+3);
   for(let k=2;k<8;k+=2)idx.push(base+k,base+k+2,base+k+1,base+k+1,base+k+2,base+k+3);
  }
  lights.push(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(xyz,3)).setIndex(idx));
  for(const [x,z] of [[437,143],[451,126]]){
   const p=deck.point(x,s*z,2.3);
   cores.push(new T.SphereGeometry(6.7,16,9).scale(1,.58,1).translate(...p));
  }
 }
 trim('LampPocket',lights,graphite,.29,.22);
 trim('Daylight',rims,clear,.31,.2);
 trim('Projector',cores,bright,.46,.17);
}

function mega({root,flank,lenses,trim,pair}){
 flank(177,5,39,311);
 for(const m of ['Glass','Paint'])softenPanels(root,m,n=>n.y>.28);
 trim('LampPocket',pair(s=>box(491,-74,s*139,11,31,20,4)),graphite);
 lenses([[497,-68,139,7],[497,-81,139,5]]);
 trim('Marker',pair(s=>box(495,-73,s*151,4,23,2.4)),amber,.18,.27);
}

function u8({trim,pair}){
 trim('Grille',pair(s=>[16,26,36,46,56,66,76,86].map(z=>box(488,1,s*z,4,54,3.1))),satin);
 trim('LampPocket',pair(s=>box(482,-7,s*113,12,46,23,3)),graphite);
 trim('CornerLamp',pair(s=>[-24,-13,-2,9].map(y=>box(489,y,s*113,4,4,16))),clear,.32,.21);
}

function tank({trim,pair}){
 trim('Grille',pair(s=>[-34,-13,8].map(y=>box(490,y,s*52,7,7,67,2))),satin);
 trim('Bezel',pair(s=>ring(490,-13,s*127,32,1.7)),bright,.72,.28);
}

// Shorten the existing housings in place, keeping the lens and its
// concentric trim together and their back edges seated in the fenders.
function ora({root,doc,scene,flank,lenses}){
 const {center,unit}=detailFrame(doc,scene),shell=root.listNodes().find(n=>n.getName()==='shell');
 const world=new T.Matrix4().fromArray(shell.getWorldMatrix()),local=world.clone().invert();
 for(const part of shell.getMesh().listPrimitives()){
  if(!['Headlight','BlackChrome','Design','Glass','Alloy','Light'].includes(part.getMaterial().getName()))continue;
  const pos=part.getAttribute('POSITION');
  for(let i=0;i<pos.getCount();i++){
   const v=new T.Vector3(...pos.getElement(i,[])).applyMatrix4(world);
   const {x,y,z}=v.clone().sub(center).divideScalar(unit);
   if(x<441 || y< -47 || y>28 || Math.abs(z)<122)continue;
   v.x-=(x-441)*.36*unit;
   pos.setElement(i,v.applyMatrix4(local).toArray());
  }
 }
 flank(199,0,45,300);
 lenses([[456,-9,159,14]]);
}

function h9({doc,scene,trim,pair,flank}){
 // The old gold insert cut through the hood and its red spine floated
 // above the nose. Sample the painted crown for both layers.
 omit(doc,scene,(m,p)=>(m==='Gold' && p.x>140 && p.y>17 && p.y<42) ||
  (m==='Taillight' && p.x>210 && Math.abs(p.z)<5),500);
 const hood=panelSurface(doc,scene,'y',1,['Paint'],4);
 const xyz=[],idx=[];
 for(let i=0;i<=32;i++){
  const x=175+i*8.5,half=116+6*Math.sin(Math.PI*i/32);
  for(let j=0;j<=24;j++){
   const z=half*(j-12)/12,k=xyz.length/3;
   xyz.push(...hood.point(x,z,.92));
   if(i && j)idx.push(k-26,k-25,k,k-26,k,k-1);
  }
 }
 const insert=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(xyz,3)).setIndex(idx);
 insert.computeVertexNormals();
 trim('Bonnet',[insert],[.521,.394,.221],.54,.31);
 trim('Spine',[hood.line([[211,0],[466,0]],5.32,1.89)],ruby,.27,.24);
 flank(171,-12,26,286);
 trim('Surround',pair(s=>[box(493,-33,96*s,4,95,4),box(493,14,49*s,5,4,98)]),bright,.73,.23);
 trim('GrilleSpine',[box(495,-23,0,5,77,5)],ruby,.35,.23);
 trim('TailRibs',pair(s=>[-17,-7,3,13].map(y=>box(-489,y,140*s,4,2.5,26))),ruby,.31,.21);
}

function et5({root,trim,pair,flank,lenses}){
 flank(190,-9,26,311);
 softenPanels(root,'Glass',n=>n.y>.5);
 lenses([[473,-48,162,6.6]]);
 trim('TailRibs',pair(s=>[108,115,122,129].map(z=>box(-496,17,z*s,3,6,2))),ruby,.25,.22);
}

function p7({flank,trim,pair,lenses}){
 flank(183,-15,23,302);
 trim('LampPocket',pair(s=>[box(480,-63,s*139,10,17,23,4),box(467,-63,s*155,10,17,21,4)]),graphite,.23,.26);
 lenses([[486,-63,139,6],[473,-63,155,6]]);
}

function zeekr({flank,trim,pair,lenses,doc,scene}){
 flank(196,-2,36,311);
 lenses([[491,-45,137,6],[481,-45,153,6]]);
 const hood=panelSurface(doc,scene,'y',1,['Night','Light','Paint'],-25);
 const ribs=pair(s=>[0,10].map(d=>hood.line([[379,s*(145+d)],[412,s*(151+d)],[440,s*(158+d)]],3.8,1.95)));
 trim('Daylight',ribs,clear,.25,.2);
}

function tube(path,radius){
 const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
 return new T.TubeGeometry(curve,24,radius,8,false);
}

function cyberster({trim,pair,flank}){
 flank(203,-6,32,329);
 const arrows=pair(s=>sides.map(d=>tube([[-495,5+d*14,s*130],[-489,5+d*8,s*151],[-481,5,s*171]],2.7)));
 trim('Arrow',arrows,[.737,.012,.008],.21,.18);
 trim('Deflector',pair(s=>tube([[-150,43,43*s],[-157,84,57*s],[-159,94,98*s],
  [-157,88,128*s],[-151,46,143*s]],5.3)),satin,.63,.26);
}

function fortwo({root,trim,pair,lenses}){
 smoothIslands(root,'Pearl',.77);
 const rails=pair(s=>tube([[-234,157,268*s],[-214,214,259*s],[-170,245,248*s],
  [-98,252,244*s],[24,252,244*s],[81,243,247*s],[126,202,256*s]],6.4));
 trim('RoofRail',rails,[.659,.651,.585],.33,.29);
 lenses([[475,-16,186,10.7]]);
}

function cybertruck({root,side,trim,pair}){
 finish(root,'Paint',[.379,.414,.443],.38,.71);
 const gaps=pair(s=>{
  const panel=side(s,['Paint'],160);
  return [panel.line([[-173,32],[-173,-86],[183,-86],[192,-76],[192,26]],2.17,1.12),
   panel.line([[22,31],[22,-86]],2.17,1.12)];
 });
 trim('DoorGap',gaps,graphite,.27,.4);
 trim('LampPocket',pair(s=>box(497,-51,133*s,3,14,72,1.42)),graphite);
 trim('Lens',pair(s=>[116,148].map(z=>box(499,-51,z*s,2,5.5,28))),clear,.27,.24);
}

function buzz({flank,trim,pair,lenses,side}){
 flank(201,-12,40,322);
 lenses([[490,-4,120,6],[482,-4,142,6]]);
 trim('Guide',pair(s=>side(s,['Paint'],172).line([[-342,20],[-59,20]],5,1.7)),graphite);
 trim('GuideRail',pair(s=>side(s,['Paint'],172).line([[-340,20],[-61,20]],1.7,2.63)),bright);
}

function wrangler({trim,pair,lenses}){
 lenses([[490,14,131,16]]);
 const bolts=pair(s=>[-82,23].flatMap(y=>[116,139].map(x=>
  new T.CylinderGeometry(3,3,5.4,8).rotateX(Math.PI/2).translate(x,y,209*s))));
 trim('HingeBolt',bolts,bright,.71,.26);
 trim('Grille',Array.from({length:7},(_,i)=>box(481,12,(i-3)*24,3,69,3.4)),[.087,.105,.136]);
}

function f150({trim,pair,lenses}){
 const cleats=pair(s=>[-437,-285,-147].map(x=>tube([[x-10,50,166*s],[x-9,60,166*s],
  [x+9,60,166*s],[x+10,50,166*s]],2.35)));
 trim('BedCleat',cleats,graphite);
 trim('Grille',pair(s=>[-35,-13,10].map(y=>box(489,y,59*s,5,3.4,81))),satin);
 trim('LampPocket',pair(s=>box(486,-6,s*144,13,52,23,4)),graphite);
 lenses([[493,-20,144,8.4],[493,7,144,8.4]]);
}

function cruiser({trim,pair,lenses}){
 trim('SpareRim',[ring(-498,12,0,66,1.8),ring(-498,12,0,59,1.15)],satin);
 trim('Grille',pair(s=>[-24,-15,-6,3,12].map(y=>box(484,y,s*67,6,2,36))),[.119,.148,.181]);
 lenses([[496,-6,125,13]]);
}

function dmc({root,trim,pair,side}){
 finish(root,'Paint',[.398,.436,.481],.38,.66);
 trim('Grille',[-6,1,8].map(y=>box(492,y,0,3,1.7,146)),[.053,.065,.084]);
 trim('LensRibs',pair(s=>[113,156].flatMap(z=>[-12,-6,0,6,12].map(d=>box(500,2,(z+d)*s,1.2,14,1.4,.51)))),satin);
 trim('DoorGap',pair(s=>side(s,['Paint'],158).line([[-146,45],[-149,-38],[-140,-47],
  [151,-47],[158,-38],[157,41]],2,1.18)),graphite);
}

function mazda({trim,pair,flank,lenses}){
 flank(197,-9,20,310);
 lenses([[478,-19,129,9.4]]);
 trim('TailRing',pair(s=>[ring(-499,8,106*s,12.4,1.56),ring(-491,8,140*s,12.4,1.56)]),ruby,.37,.18);
 trim('TailCore',pair(s=>box(-491,8,140*s,3,4,15)),[.681,.13,.013],.28,.2);
}

function beetle({root,trim,pair,lenses}){
 smoothIslands(root,'Paint',.74);
 softenPanels(root,'Paint',n=>n.y>.37);
 trim('Bezel',pair(s=>ring(459,-29,152*s,26,2.23)),bright,.71,.22);
 lenses([[466,-29,152,11]]);
 trim('BumperGuard',pair(s=>box(473,-83,130*s,10,33,5,2.3)),graphite);
}

function deuxChevaux({root,doc,scene,trim,lenses}){
 smoothIslands(root,'Paint',.81);
 softenPanels(root,'Paint',n=>n.y>.63);
 const hood=panelSurface(doc,scene,'y',1,['Paint'],-56);
 const ribs=[];
 for(let z=-56;z<=56;z+=14)ribs.push(hood.line([[234,z],[383,z*.83]],2.8,1.98));
 trim('HoodRib',ribs,[.27,.025,.013],.31,.4);
 lenses([[351,35,146,9]]);
}

function i3({trim,pair,lenses}){
 // Twin rounded rectangles share a central painted bridge.
 const rims=pair(s=>tube([[500,-47,s*22],[500,-48,s*69],[500,-42,s*85],[500,-25,s*85],
  [500,-20,s*69],[500,-19,s*23],[500,-24,s*11],[500,-40,s*10],[500,-47,s*22]],1.65));
 trim('GrilleRim',rims,[.064,.311,.529],.56,.26);
 const lights=pair(s=>tube([[490,-22,s*114],[495,-41,s*122],[489,-46,s*148],
  [475,-39,s*170],[464,-28,s*180]],2.16));
 trim('Daylight',lights,clear,.27,.2);
 lenses([[492,-27,141,8]]);
}

function spectre({flank,trim,pair}){
 flank(175,-13,21,296);
 const blades=[];
 for(let z=-90;z<=90;z+=6)blades.push(box(493,-21,z,5,76,2.22));
 trim('Grille',blades,bright,.74,.25);
 trim('TailRibs',pair(s=>[-28,-20,-12,-4,4,12].map(y=>box(-495,y,s*141,2.2,2,18))),ruby,.27,.24);
}

function alphard({trim,pair,side,lenses}){
 const frame=pair(s=>tube([[487,-7,s*115],[490,-33,s*108],[494,-75,s*98],
  [496,-117,s*80],[496,-124,s*62]],3.3));
 trim('GrilleRim',frame,bright,.7,.25);
 lenses([[486,-14,108,5.6],[478,-12,129,5.6],[474,-10,149,5.6]]);
 trim('Guide',pair(s=>side(s,['Paint'],158).line([[-384,19],[-154,19],[-139,25]],3.4,1.43)),satin);
}
