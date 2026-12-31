import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {detailFrame} from './catalog-details.mjs';
import {finish,softenPanels,splitFinish,lampCover,replaceSurface,removeAccessory,removeComponents} from './catalog-surfaces.mjs';

export const sportsRepairs = {
 CAR06: 'Removed the fixed upper wing and supports from the Huayra while retaining the original rear flaps. Separated the six taillight lenses and front lamp glass.',
 CAR08: 'Separated the Vantage lamp covers from the cabin and removed the separate high blade, stays and mounting hardware above the trunk.',
 CAR11: 'Straightened the R8 wheel, brake and tire assemblies, centered them under the arches and separated the lamp lenses from the glazing.',
 CAR29: 'Kept the lower Viper GTS lip and splitter, removed the second wing, canards and overlapping splitter, and separated the headlamp covers.',
 CAR30: 'Separated clear i8 lenses, dark reflector housings and blue projectors, refined the window seams and fitted two-tone turbine spokes.',
 CAR31: 'Built a recessed two-seat cabin, dashboard and steering wheel behind the Countach glazing. Darkened the seals and refined the popup lamps.',
 CAR39: 'Aligned both steered Centenario wheels, fitted brake calipers, levelled the axles, softened the hood normals and separated the lamp lenses.',
 CAR62: 'Separated the Utopia tail and headlamps, exposed the four exhaust tips and fitted recessed slats behind the lower bumper.',
 CAR194: 'Removed the bolt-on tall wing, separated amber indicators, red stop lights and clear headlamps, and matched the windshield to the side glazing.',
 CAR45: 'Removed the separate high wing from the 599 trunk, restored the red lamp clusters and differentiated the wheels from the carbon trim.',
};

// A rigid transformation per side is needed when left and right wheels
// share the same primitive. Wheel coordinates use X across the axle, Y up.
function alignAxle(doc,scene,match,expected,frame){
 const {center,unit}=detailFrame(doc,scene);
 const nodes=doc.getRoot().listNodes().filter(n=>n.getMesh() && match(n));
 if(nodes.length!==expected)throw Error('Unexpected axle layout');
 const sides=[frame(-1),frame(1)];
 for(const node of nodes){
  const world=new T.Matrix4().fromArray(node.getWorldMatrix()),local=world.clone().invert();
  const toWorld=new T.Matrix3().getNormalMatrix(world),toLocal=toWorld.clone().invert();
  for(const part of node.getMesh().listPrimitives()){
   const pos=part.getAttribute('POSITION'),normal=part.getAttribute('NORMAL'),tangent=part.getAttribute('TANGENT');
   const xyz=new Float32Array(pos.getCount()*3);
   for(let i=0;i<pos.getCount();i++){
    const p=new T.Vector3(...pos.getElement(i,[])).applyMatrix4(world).sub(center).divideScalar(unit);
    const {pivot,rotation,hub}=sides[p.x>0?1:0];
    p.sub(pivot).applyMatrix4(rotation).add(hub).multiplyScalar(unit).add(center).applyMatrix4(local);
    xyz.set(p.toArray(),3*i);
    const v=new T.Vector3(...normal.getElement(i,[])).applyMatrix3(toWorld);
    normal.setElement(i,v.transformDirection(rotation).applyMatrix3(toLocal).normalize().toArray());
    if(tangent){
     const [x,y,z,w]=tangent.getElement(i,[]);
     const t=new T.Vector3(x,y,z).transformDirection(world).transformDirection(rotation).transformDirection(local);
     tangent.setElement(i,[t.x,t.y,t.z,w]);
    }
   }
   // The straightened wheel can exceed the old quantized position range.
   pos.setArray(xyz).setNormalized(false);
  }
 }
}

function straightenR8(doc,scene){
 // Undo the 33 degree steering angle and opposite cambers, centering
 // tires, rims and brakes on the body line at X=4.
 alignAxle(doc,scene,n=>/^(Circle\.003_rim|Cylinder\.003_tire|rear wheels\.00[78]_)/.test(n.getName()),4,side=>({
  pivot:new T.Vector3(4+side*203.05,-58.88,-332.6),
  rotation:new T.Matrix4().makeRotationZ(-side*.061),
  hub:new T.Vector3(4+side*202,-60,-332.6),
 }));
 alignAxle(doc,scene,n=>/^(Circle\.004_rim|Cylinder\.006_tire|rear wheels\.(009|010)_)/.test(n.getName()),4,side=>({
  pivot:new T.Vector3(side*193.59,-61.71,247.43+side*3.34),
  rotation:new T.Matrix4().makeRotationZ(-side*.061).multiply(new T.Matrix4().makeRotationY(.5786)),
  hub:new T.Vector3(4+side*190,-62.65,247.43),
 }));
}

function fitCentenario(doc,scene){
 // The front tires have different baked steering angles. Match the
 // contact plane of the larger rear tires without rescaling the wheels.
 alignAxle(doc,scene,n=>n.getParentNode()?.getName()==='<Wheel.003_2',8,side=>({
  pivot:side>0?new T.Vector3(171.72,-43.2,248.97):new T.Vector3(-173.01,-43.19,243.69),
  rotation:new T.Matrix4().makeRotationY(side>0 ? -.402596 : -.353426),
  hub:new T.Vector3(side*171.8,-47.85,246.33),
 }));
 const {add}=detailFrame(doc,scene),calipers=[],hats=[];
 for(const side of [-1,1])for(const [x,y,z,offset] of [[166.15,-40.26,-294.21,37],[168.2,-47.85,246.33,-33]]){
  calipers.push(new RoundedBoxGeometry(9,33,14,1,3).translate(side*(x+4.7),y,z+offset));
  hats.push(new T.CylinderGeometry(17,17,9,28).rotateZ(Math.PI/2).translate(side*(x+4),y,z));
 }
 add('CarTown_Caliper',calipers,[.89,.42,.014],.39,.27);
 add('CarTown_Hub',hats,[.054,.066,.084],.64,.31);
}

// The Countach source is an empty shell behind opaque glass. Use a
// shallow dashboard, twin bolstered seats and a rear cabin partition.
function fitCountach(doc,scene){
 const {add}=detailFrame(doc,scene);
 const pad=(w,h,d,r,x,y,z,tilt=0)=>new RoundedBoxGeometry(w,h,d,1,r).rotateX(tilt).translate(x,y,z);
 const wall=new T.Shape();
 wall.moveTo(-183,-20);wall.lineTo(-183,64);wall.lineTo(-112,116);
 wall.lineTo(112,116);wall.lineTo(183,64);wall.lineTo(183,-20);wall.closePath();
 const trim=[new T.ExtrudeGeometry(wall,{depth:7,bevelEnabled:false}).translate(0,0,63),
  pad(349,24,90,6,0,40,-206),pad(344,14,230,6,0,-13,-60),
  pad(45,48,194,6,0,6,-57),pad(104,19,44,8,75,57,-171)];
 const seats=[],inserts=[];
 for(const side of [-1,1]){
  const x=side*81;
  trim.push(pad(23,74,252,6,side*177,23,-58),pad(17,12,106,4,side*161,31,-62));
  seats.push(pad(100,93,24,10,x,48,-5,.19),pad(53,29,19,8,x,95,5,.19),
   pad(98,23,105,10,x,5,-65));
  for(const edge of [-1,1])seats.push(pad(22,80,28,10,x+edge*40,49,-16,.19));
  inserts.push(pad(60,69,13,5,x,46,-17,.19),pad(58,14,78,6,x,14,-70));
 }
 const wheel=new T.TorusGeometry(33,3.6,8,32).toNonIndexed().rotateX(-.52).translate(76,51,-131);
 add('CarTown_Cockpit',[...trim,wheel,pad(16,61,6,3,76,51,-131,-.52),
  pad(61,8,6,3,76,51,-131),pad(19,18,35,6,76,45,-141,-.52)],[.026,.03,.038],.08,.53);
 add('CarTown_Seats',seats,[.082,.058,.044],.03,.59);
 add('CarTown_Upholstery',inserts,[.365,.184,.087],.03,.63);
}

// The open lower intakes expose the bright engine pipes. Tuck a set
// of slats behind the curved bumper and keep the brake lamp clear.
function fitUtopiaGrille(doc,scene){
 const {add}=detailFrame(doc,scene);
 const slats=[],backs=[];
 for(const side of [-1,1]){
  const x=4+side*75;
  const panel=(w,h,d,y,z)=>new T.BoxGeometry(w,h,d).rotateY(-side*.065).translate(x,y,z);
  backs.push(panel(104,34,2,-51,-457));
  for(let i=0;i<7;i++)slats.push(panel(104,1.65,4,-65+i*4.6,-464));
  for(let i=-2;i<=2;i++){
   const dx=i*19;
   slats.push(new T.BoxGeometry(1.75,33,2).translate(x+dx,-51,-462+side*.065*dx));
  }
 }
 add('CarTown_Grille',slats,[.083,.097,.112],.51,.4);
 add('CarTown_Duct',backs,[.007,.01,.015],.09,.72);
}

// Smooth triangles within each curved panel, without welding across trim seams.
function smoothI8(root){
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

export function repairSports(id,doc,scene){
 const root=doc.getRoot();
 switch(id){
  case 'CAR06':
   removeComponents(root,'Object_10',p=>p.z< -340 && p.y>60,627);
   removeComponents(root,'Object_9',p=>p.z< -340 && p.y>60,15);
   removeComponents(root,'Object_18',p=>p.z< -340 && p.y>60,43);
   splitFinish(doc,scene,'pag_glass',p=>p.z>.32,lampCover(doc),true);
   splitFinish(doc,scene,'pag_lights',p=>p.z< -.41 && p.y>0,lampCover(doc,true),true);
   finish(root,'COMMON_PAGANI_CARBON',[.017,.02,.026],.35,.45);
   finish(root,'COMMON_PAGANI_CARBON.001',[.026,.032,.043],.31,.48);
   finish(root,'pag_runninglight',[.43,.56,.68],.21,.29);
   finish(root,'pag_wheels_b',[.27,.293,.328],.28,.71);
   break;
  case 'CAR08':
   removeComponents(root,'Object_32',p=>p.z< -350 && p.y>45,292);
   removeComponents(root,'Object_34',p=>p.z< -410 && p.y>54 && Math.abs(p.x)<105,168);
   splitFinish(doc,scene,'GlassMtl',p=>p.z< -.37 && p.y>0,lampCover(doc,true),true);
   splitFinish(doc,scene,'GlassMtl',p=>p.z>.33,lampCover(doc),true);
   finish(root,'GlassRed',[.38,.005,.011],.23,.22);
   finish(root,'Carbon1',[.027,.032,.041],.38,.49);
   break;
  case 'CAR11':
   straightenR8(doc,scene);
   replaceSurface(root,'glass',n=>n.getName().startsWith('back tail light.'),lampCover(doc,true),1);
   replaceSurface(root,'glass',n=>/^(Front Bumper|Cube)\./.test(n.getName()),lampCover(doc),2);
   finish(root,'material',[.122,.146,.177],.27,.73);
   finish(root,'calipers',[.57,.015,.009],.28,.35);
   finish(root,'red_lights',[.61,.004,.006],.2,.19);
   break;
  case 'CAR29':
   removeAccessory(root,n=>/^srtviper_(spoiler|splitter|canards)$/.test(n.getParentNode()?.getName()),6);
   replaceSurface(root,'pickup_glass',n=>n.getName().includes('headlightglass'),lampCover(doc),1);
   finish(root,'CSR2_Wheel1A_Rim',[.072,.089,.112],.26,.7);
   finish(root,'amdb11_brake.002',[.17,.196,.214],.45,.58);
   finish(root,'RRViper_turbo_black',[.022,.029,.038],.33,.45);
   finish(root,'RRViper_turbo_matblack',[.016,.018,.023],.56,.13);
   break;
  case 'CAR30': {
   smoothI8(root);
   const lens=lampCover(doc);
   splitFinish(doc,scene,'Material.008',p=>p.x>.36,lens,true);
   replaceSurface(root,'Material.001',()=>true,lens,1);
   finish(root,'Material.003',[.022,.036,.058],.31,.56);
   finish(root,'Material.017',[.105,.32,.58],.17,.52);
   finish(root,'Material.012',[.69,.84,.96],.21,.22);
   finish(root,'Material.016',[.007,.016,.029],.2,.35);
   finish(root,'Material.011',[.018,.042,.073],.16,.15);
   finish(root,'Material.014',[.015,.021,.034],.23,.31);
   break;
  }
  case 'CAR31':
   fitCountach(doc,scene);
   finish(root,'GLASS',[.021,.043,.069],.18,.1,.61);
   finish(root,'CHROME',[.11,.128,.151],.27,.51);
   finish(root,'Material.006',[.38,.49,.57],.18,.14,.25).setExtension('KHR_materials_transmission',null);
   finish(root,'Material.007',[.042,.049,.062],.29,.34);
   finish(root,'Material.008',[.42,.48,.55],.2,.65);
   finish(root,'Material.013',[.42,.443,.48],.31,.72);
   finish(root,'Material.016',[.015,.018,.023],.77,.02);
   break;
  case 'CAR39': {
   fitCentenario(doc,scene);
   splitFinish(doc,scene,'Glass',p=>p.z>.3,lampCover(doc),true);
   finish(root,'Glass',[.49,.006,.013],.17,.12,.67);
   finish(root,'Material.002',[.21,.23,.255],.44,.63);
   finish(root,'MIROR',[.25,.32,.42],.2,.68);
   finish(root,'DTL_FER',[.026,.04,.065],.28,.49);
   const hood=root.listNodes().find(n=>n.getName()==='Object_92').getMesh().listPrimitives()[0];
   softenPanels(root,'Carbon_R',(n,p,part)=>part===hood && n.y>.8 && p[2]>.44 && Math.abs(p[0])<.26);
   break;
  }
  case 'CAR62': {
   fitUtopiaGrille(doc,scene);
   splitFinish(doc,scene,'GlassClear',p=>p.z< -.43,lampCover(doc,true),true);
   finish(root,'GlassClear',[.36,.5,.64],.18,.14,.28);
   finish(root,'CSR2_Light',[.51,.019,.013],.2,.19);
   const tips=doc.createMaterial('CarTown_Exhaust').setBaseColorFactor([.41,.36,.295,1])
    .setRoughnessFactor(.25).setMetallicFactor(.77);
   replaceSurface(root,'CSR2_Coloured',n=>n.getName()==='Object_17',tips,1);
   finish(root,'CSR2_Grille5',[.19,.204,.223],.51,.37);
   break;
  }
  case 'CAR194': {
   removeAccessory(root,n=>n.getName().includes('_winga_'),3);
   const amber=doc.createMaterial('CarTown_Indicator').setBaseColorFactor([.81,.157,.007,.83])
    .setMetallicFactor(.16).setRoughnessFactor(.21).setDoubleSided(true).setAlphaMode('BLEND');
   const indicator=n=>n.getName().includes('_glass_amber');
   replaceSurface(root,'Car_backlight_glass_red',indicator,amber,2);
   replaceSurface(root,'Car_backlight_glass',indicator,amber,2);
   replaceSurface(root,'Car_Windows_All',n=>/glass[LR]HL_/.test(n.getName()),lampCover(doc),2);
   // Here the exporter put the windshield on a lamp material.
   replaceSurface(root,'Car_headlight_glass',()=>true,root.listMaterials().find(m=>m.getName()==='Car_Windows_All'),1);
   finish(root,'Car_backlight_glass_red',[.52,.004,.008],.22,.12,.84)
    .setExtension('KHR_materials_transmission',null);
   finish(root,'Car_backlight_glass',[.57,.66,.76],.22,.18,.5)
    .setExtension('KHR_materials_transmission',null);
   finish(root,'head_light',[.39,.44,.5],.31,.63);
   finish(root,'intlighty',[.45,.5,.55],.22,.67);
   finish(root,'material_43',[.236,.265,.32],.31,.68);
   finish(root,'caliper',[.4,.013,.01],.31,.3);
   break;
  }
  case 'CAR45': {
   removeAccessory(root,n=>n.getParentNode()?.getName()==='spoiler_70',2);
   const graphite=doc.createMaterial('CarTown_Graphite')
    .setBaseColorFactor([.103,.119,.145,1]).setMetallicFactor(.7).setRoughnessFactor(.27);
   replaceSurface(root,'Carbon_forged.002',n=>n.getParentNode()?.getName().includes('Wheel.'),graphite,4);
   finish(root,'Rearlight_red.004',[.46,.003,.006],.23,.17);
   finish(root,'Glass_rearlight.002',[.49,.006,.012],.17,.12,.51);
   finish(root,'Headlights_lights.002',[.48,.62,.74],.18,.24);
   finish(root,'Headlights_white.002',[.43,.48,.54],.22,.6);
   finish(root,'Tires.002',[.82,.84,.87],.79,.02);
   finish(root,'Tires_protect.002',[.85,.86,.88],.78,.03);
   break;
  }
 }
}
