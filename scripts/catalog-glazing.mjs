import * as T from 'three';
import {fitCabin} from './catalog-cabins.mjs';
import {detailFrame} from './catalog-details.mjs';
import {panelSurface,rectangularLights,sideProfile} from './catalog-panels.mjs';
import {finish,lampCover,separateWindows,smoothIslands,softenPanels,splitFinish} from './catalog-surfaces.mjs';

export const glazingRepairs={
 CAR210:'Reworked Sportage quarter-panel shading, separated the optical covers and fitted projector details.',
 CAR215:'Detailed the Carry cab doors, bed fasteners and headlamps and adjusted the window tint.',
 CAR220:'Smoothed the panel van flanks and roof, fitted ribbed headlights and delineated the load doors.',
 CAR230:'Fitted the Soul lower grille bars, adjusted the optics and softened the roof and door reflections.',
 CAR241:'Glazed the open Impala side windows, separated the four headlights and restored the windshield tint.',
 CAR246:'Fitted Fiat 147 door reveals, grille slats and headlight optics and softened the rear quarters.',
 CAR251:'Separated Creta cabin glazing and split headlamps from the dark trim, and smoothed both rear quarters.',
 CAR253:'Restored the Picanto lamp covers and projectors, blended roof highlights and smoothed the flanks.',
 CAR324:'Fitted a WR-V cabin and restored fog lamps, headlight lenses, gloss grille, glazing and side panel highlights.',
};

// Each mesh keeps its authored axes and the original rotation in the
// catalogue. Work in a temporary +X nose frame so panel measurements,
// normals and new fittings agree even on Z-forward source models.
export function repairGlazing(id,doc,scene){
 const builders={CAR210:sportage,CAR215:carry,CAR220:transporter,CAR230:soul,CAR241:impala,
  CAR246:fiat,CAR251:creta,CAR253:picanto,CAR324:wrv};
 const turns={CAR210:-2,CAR220:1,CAR241:1,CAR246:-1,CAR251:2,CAR253:1}[id];
 if(!turns)return builders[id](doc,scene);
 const a=turns*Math.PI/4,frame=doc.createNode().setRotation([0,Math.sin(a),0,Math.cos(a)]);
 const originals=scene.listChildren();
 for(const node of originals)frame.addChild(node);
 scene.addChild(frame);
 try{
  builders[id](doc,scene);
 }finally{
  // detailFrame emits root nodes with identity transforms in the work frame.
  for(const node of scene.listChildren())if(node!==frame)node.setRotation([0,-Math.sin(a),0,Math.cos(a)]);
  for(const node of originals)scene.addChild(node);
  frame.dispose();
 }
}

function paint(doc,scene,name,half,peak,belt,arch){
 const root=doc.getRoot();
 smoothIslands(root,name,.8);
 softenPanels(root,name,n=>Math.abs(n.y)>.79);
 sideProfile(doc,scene,name,{start:-446,end:421,bottom:-119,belt,half,peak,curve:.005,arch,flare:.0019});
}

function projectors(doc,scene,material,center,y,r,span,min){
 rectangularLights(doc,scene,{material,center,y,r,span,min});
}

function tint(root,name,opacity){
 return finish(root,name,[.022,.043,.067],.19,.12,opacity);
}

function doorLines(doc,scene,material,min,paths){
 const {add}=detailFrame(doc,scene),lines=[];
 for(const s of [-1,1]){
  const side=panelSurface(doc,scene,'z',s,[material],min);
  for(const path of paths)lines.push(side.line(path,2.12,1.24));
 }
 add('CarTown_DoorGap',lines,[.012,.017,.022],.21,.46);
}

function sportage(doc,scene){
 const root=doc.getRoot();
 paint(doc,scene,'material',201,2,54,296);
 tint(root,'kia_sportage_mat_36__1.002',.74);
 for(const name of ['kia_sportage_mat_36','kia_sportage_mat_22_001','kia_sportage_mat_51']){
  finish(root,name,[.27,.317,.38],.29,.67);
 }
 projectors(doc,scene,'GLASSSS',159,-13,9,14,367);
 splitFinish(doc,scene,'GLASSSS',p=>p.x>.32,lampCover(doc),true);
 splitFinish(doc,scene,'GLASSSS',p=>p.x<-.34,lampCover(doc,true),true);
}

function carry(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 tint(root,'Glass',.5);
 finish(root,'Light',[.339,.443,.532],.23,.36);
 finish(root,'Pearl',[.614,.637,.615],.36,.21);
 doorLines(doc,scene,'Paint',179,[[[147,13],[147,-106],[155,-106],[171,-76],[181,-67],
  [320,-67],[335,-77],[357,-119],[399,-119],[411,-110],[411,13]]]);
 const plates=[],pins=[],optics=[];
 for(const s of [-1,1]){
  const side=panelSurface(doc,scene,'z',s,['Paint'],183);
  for(const u of [-393,-271,-149,-27,77]){
   plates.push(side.block(u,-48,31,13,4,1));
   pins.push(new T.CylinderGeometry(3,26,12).rotateZ(Math.PI/2).translate(...side.point(u,-53,3)));
  }
  optics.push(new T.TorusGeometry(15,1.63,8,36).rotateY(Math.PI/2).translate(497,-45,s*145));
 }
 add('CarTown_Hinge',plates,[.046,.083,.092],.33,.45);
 add('CarTown_HingePin',pins,[.278,.308,.352],.65,.31);
 add('CarTown_Bezel',optics,[.192,.231,.278],.71,.26);
}

function transporter(doc,scene){
 const root=doc.getRoot();
 // The lower load panels are nearly vertical. Above the belt, the
 // van narrows towards the roof by about 25 units on each side.
 smoothIslands(root,'Blue_Car_Paint',.79);
 const {center,unit}=detailFrame(doc,scene);
 for(const node of root.listNodes())for(const part of node.getMesh()?.listPrimitives()??[]){
  if(part.getMaterial()?.getName()!=='Blue_Car_Paint')continue;
  const world=new T.Matrix4().fromArray(node.getWorldMatrix());
  const out=new T.Matrix3().getNormalMatrix(world),back=out.clone().invert();
  const positions=part.getAttribute('POSITION'),normals=part.getAttribute('NORMAL');
  for(let i=0;i<positions.getCount();i++){
   const p=new T.Vector3(...positions.getElement(i,[])).applyMatrix4(world).sub(center).divideScalar(unit);
   const n=new T.Vector3(...normals.getElement(i,[])).applyNormalMatrix(out);
   if(p.y< -118 || p.y>174 || p.x< -405 || p.x>323 || Math.abs(p.z)<156 || Math.abs(n.z)<.6)continue;
   const slope=.001*(p.y+17)+.086*T.MathUtils.smoothstep(p.y,41,67);
   const target=new T.Vector3(.000044*p.x,slope,Math.sign(p.z)).normalize();
   if(target.dot(n)<0)target.negate();
   normals.setElement(i,n.lerp(target,T.MathUtils.smoothstep(Math.abs(n.z),.6,.81)).applyNormalMatrix(back).toArray());
  }
 }
 finish(root,'Chrome',[.316,.363,.429],.26,.7);
 finish(root,'Clear',[.287,.384,.474],.22,.19,.48);
 tint(root,'Glass',.79);
 projectors(doc,scene,'Clear',123,-40,12,13,406);
 // The panel van has a pair of load doors on its side with the cargo handle only.
 const {add}=detailFrame(doc,scene),lines=[];
 for(const s of [-1,1]){
  const side=panelSurface(doc,scene,'z',s,['Blue_Car_Paint'],151);
  lines.push(side.line([[174,149],[174,-69],[181,-77],[202,-77]],2,1.46));
  if(s===1)lines.push(side.line([[-99,149],[-99,-92],[-93,-99],[161,-99]],2.14,1.36),
   side.line([[30,149],[30,-99]],2.12,1.38));
 }
 add('CarTown_DoorGap',lines,[.014,.04,.043],.22,.42);
}

function soul(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 paint(doc,scene,'Paint',211,-13,19,305);
 softenPanels(root,'Night',n=>n.y>.79);
 tint(root,'Glass',.55);
 finish(root,'Headlight',[.398,.518,.641],.19,.26);
 const face=panelSurface(doc,scene,'x',1,['Shadow'],462),bars=[],edges=[];
 for(const y of [-55,-64,-73,-82,-91,-100]){
  const width=100+(-y-55)*.28;
  bars.push(face.line([[-width,y],[width,y]],3.4,1.85));
 }
 for(const s of [-1,1])edges.push(face.line([[s*105,-58],[s*117,-92],[s*118,-102]],2.8,2));
 add('CarTown_Intake',bars,[.053,.071,.092],.42,.34);
 add('CarTown_IntakeRim',edges,[.248,.301,.364],.61,.29);
}

function impala(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 separateWindows(doc,scene,'Window_M',p=>p.x<.3,.39,true);
 finish(root,'Window_M',[.394,.501,.602],.2,.16,.42).setBaseColorTexture(null);
 const windows=[],posts=[],bezels=[];
 for(const s of [-1,1]){
  // Follow the chrome belt moulding and top rail up to the original vent glass.
  const glass=new T.BufferGeometry();
  const path=[[-160,22,169],[-146,44,159],[-128,59,152],[-110,70,148],[-92,77,145],
   [-25,77,145],[32,77,142],[85,76,136],[84,3,159],[-25,9,165]];
  glass.setAttribute('position',new T.Float32BufferAttribute(path.flatMap(([x,y,z])=>[x,y,z*s]),3));
  glass.setIndex([0,1,9,1,2,9,2,3,9,3,4,9,4,5,9,5,6,9,6,7,9,7,8,9]);
  windows.push(glass);
  posts.push(new T.BoxGeometry(3.3,70,3.1).rotateX(-s*.286).translate(-25,43,156*s));
  for(const z of [110.5,140.5])bezels.push(new T.TorusGeometry(11.9,1.3,8,34).rotateY(Math.PI/2).translate(480,-64,s*z));
 }
 add('CarTown_SideGlass',windows,[.019,.041,.067],.13,.19);
 tint(root,'CarTown_SideGlass',.48);
 add('CarTown_Pillar',posts,[.19,.242,.295],.69,.29);
 add('CarTown_Bezel',bezels,[.293,.357,.417],.68,.27);
}

function fiat(doc,scene){
 const root=doc.getRoot();
 paint(doc,scene,'Body',211,-2,38,312);
 tint(root,'Glass',.51);
 finish(root,'white',[.298,.394,.481],.24,.38);
 finish(root,'Silver',[.309,.353,.418],.31,.67);
 projectors(doc,scene,'white',134,-9,10,18,462);
 doorLines(doc,scene,'Body',171,[[[-78,51],[-81,-68],[-74,-84],[184,-84],[192,-71],[192,46]]]);
 const {add}=detailFrame(doc,scene),face=panelSurface(doc,scene,'x',1,['Masck'],445),bars=[];
 for(const y of [-15,-9,-3,3,9])bars.push(face.line([[-96,y],[96,y]],2.43,1.68));
 add('CarTown_Grille',bars,[.093,.112,.136],.42,.32);
}

function creta(doc,scene){
 const root=doc.getRoot();
 paint(doc,scene,'carpaint',201,-11,53,293);
 projectors(doc,scene,'Windows',165,-40,10,12,392);
 splitFinish(doc,scene,'Windows',p=>p.x>.388 && p.y<.042,lampCover(doc),true);
 separateWindows(doc,scene,'Windows',p=>p.y>.055 && p.y<.18 && Math.abs(p.z)<.19,.33,true);
 finish(root,'GrilleChrome',[.251,.307,.367],.31,.69);
 finish(root,'Redglass',[.46,.007,.012],.21,.16,.72);
}

function picanto(doc,scene){
 const root=doc.getRoot(),p='2021_Kia_Picanto_GT-Line_';
 paint(doc,scene,p+'Titanium_Grey',222,-9,42,322);
 tint(root,p+'Windows',.51);
 smoothIslands(root,p+'WindowsTrims',.76);
 softenPanels(root,p+'WindowsTrims',n=>Math.abs(n.x)>.71);
 finish(root,p+'HeadLightsGlass',[.357,.438,.534],.18,.16,.28);
 finish(root,p+'BrakeLightsGlass',[.478,.006,.015],.22,.14,.53);
 finish(root,p+'WindowsTrims',[.014,.019,.026],.38,.27);
 projectors(doc,scene,p+'HeadLightsGlass',158,-5,11,16,364);
}

function wrv(doc,scene){
 const root=doc.getRoot(),p='M_2023_Honda_WR_V_RS_';
 paint(doc,scene,p+'Red_paint',209,5,52,304);
 tint(root,p+'Windows',.53);
 fitCabin(doc,scene,{dash:253,front:-36,rear:-245,shelf:-448,w:166,y:64,h:99,parcel:18,
  cloth:[.143,.152,.162],seat:[.051,.059,.072]});
 finish(root,p+'GlassLamp',[.306,.39,.488],.18,.16,.31);
 finish(root,p+'Black1',[.012,.017,.024],.35,.33);
 finish(root,p+'PlasticBlack',[.021,.027,.034],.41,.23);
 finish(root,p+'Rims1',[.32,.388,.464],.28,.72);
 projectors(doc,scene,p+'GlassLamp',143,-3,5.2,10,376);
 const {add}=detailFrame(doc,scene),fogs=[];
 for(const s of [-1,1])fogs.push(new T.TorusGeometry(4.8,1.2,8,24).rotateY(Math.PI/2).translate(446,-62,s*175));
 add('CarTown_FogRim',fogs,[.359,.418,.49],.64,.28);
}
